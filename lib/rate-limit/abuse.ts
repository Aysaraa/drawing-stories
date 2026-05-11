import 'server-only'
import { LRUCache } from 'lru-cache'
import { db } from '@/lib/db/client'
import { auditLogs } from '@/lib/db/schema'
import { eq, and, gte, count } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

/**
 * Abuse heuristics — log + flag, never auto-ban without admin review.
 *
 * Three heuristics are implemented:
 *
 * 1. IP registration burst — more than 3 registrations from the same IP in
 *    5 minutes. The IP is temporarily banned from registering for 1 hour.
 *
 * 2. Rapid analysis requests — more than 2 successful analysis events in
 *    the last second for the same user. The user account is flagged in the
 *    audit log for admin review.
 *
 * 3. Duplicate content upload — the same content hash uploaded 5+ times
 *    within 1 hour by the same user. Flagged in the audit log.
 *
 * All heuristics write to `audit_logs` (best-effort, fire-and-forget).
 * Auto-ban decisions are left to human admins.
 */

// ─── IP Registration Burst ────────────────────────────────────────────────────

/** Cache of IP → array of registration timestamps (ms) */
const registrationCache = new LRUCache<string, number[]>({
  max: 10_000,
  ttl: 60 * 60 * 1000, // 1 hour TTL
})

/** Cache of temporarily IP-banned IPs and when the ban expires */
const ipBanCache = new LRUCache<string, number>({
  max: 5_000,
  ttl: 60 * 60 * 1000, // 1 hour TTL
})

const REGISTRATION_BURST_LIMIT = 3
const REGISTRATION_BURST_WINDOW_MS = 5 * 60 * 1000 // 5 minutes
const IP_BAN_DURATION_MS = 60 * 60 * 1000 // 1 hour

/**
 * Record a registration attempt from an IP and check for burst abuse.
 * Returns { banned: true } if the IP is currently banned or just got banned.
 */
export function checkRegistrationBurst(ip: string): { banned: boolean } {
  const now = Date.now()

  // Already banned?
  const banExpiry = ipBanCache.get(ip)
  if (banExpiry && now < banExpiry) {
    return { banned: true }
  }

  const timestamps = registrationCache.get(ip) ?? []
  const windowStart = now - REGISTRATION_BURST_WINDOW_MS
  const recent = timestamps.filter((t) => t > windowStart)

  if (recent.length >= REGISTRATION_BURST_LIMIT) {
    // Ban the IP
    ipBanCache.set(ip, now + IP_BAN_DURATION_MS)
    logger.warn({ ip: '[Redacted]' }, 'IP registration burst — temporary ban applied')
    setImmediate(() =>
      writeAbuseLog('ip_registration_burst', 'system', 'ip', '[Redacted]', {
        count: recent.length + 1,
        windowMinutes: REGISTRATION_BURST_WINDOW_MS / 60_000,
      }),
    )
    return { banned: true }
  }

  recent.push(now)
  registrationCache.set(ip, recent)
  return { banned: false }
}

// ─── Rapid Analysis Heuristic ─────────────────────────────────────────────────

/** Cache of userId → last analysis timestamp (ms) and per-second count */
interface AnalysisEntry {
  lastSecondStart: number
  countInLastSecond: number
}
const analysisRateCache = new LRUCache<string, AnalysisEntry>({
  max: 10_000,
  ttl: 10_000, // 10-second TTL
})

const RAPID_ANALYSIS_LIMIT = 2 // requests per second

/**
 * Record an analysis request and check for rapid-fire abuse.
 * Call this when the analysis route receives a request (before AI call).
 * Returns { flagged: true } if the rate is suspicious.
 */
export function checkRapidAnalysis(userId: string): { flagged: boolean } {
  const now = Date.now()
  const entry = analysisRateCache.get(userId)

  if (!entry || now - entry.lastSecondStart >= 1000) {
    // New second — reset counter
    analysisRateCache.set(userId, { lastSecondStart: now, countInLastSecond: 1 })
    return { flagged: false }
  }

  entry.countInLastSecond += 1
  analysisRateCache.set(userId, entry)

  if (entry.countInLastSecond > RAPID_ANALYSIS_LIMIT) {
    logger.warn(
      { userId: '[Redacted]', count: entry.countInLastSecond },
      'Rapid analysis requests detected',
    )
    setImmediate(() =>
      writeAbuseLog('rapid_analysis_requests', userId, 'user', userId, {
        requestsInLastSecond: entry.countInLastSecond,
      }),
    )
    return { flagged: true }
  }

  return { flagged: false }
}

// ─── Duplicate Content Hash Heuristic ────────────────────────────────────────

const DUPLICATE_HASH_LIMIT = 5
const DUPLICATE_HASH_WINDOW_MS = 60 * 60 * 1000 // 1 hour

/**
 * Check whether a user has uploaded the same content hash too many times
 * recently. This is a DB query — call it after the upload but before inserting
 * the drawing record.
 * Returns { flagged: true } if the limit is exceeded.
 */
export async function checkDuplicateContentHash(
  userId: string,
  contentHash: string,
): Promise<{ flagged: boolean }> {
  const since = new Date(Date.now() - DUPLICATE_HASH_WINDOW_MS).toISOString()

  // We check the drawings table directly via raw sql to count matching hashes.
  // Imported here to avoid circular imports.
  const { drawings } = await import('@/lib/db/schema')

  const [row] = await db
    .select({ cnt: count() })
    .from(drawings)
    .where(
      and(
        eq(drawings.parentUserId, userId),
        eq(drawings.contentHash, contentHash),
        gte(drawings.uploadedAt, since),
      ),
    )

  const existingCount = row?.cnt ?? 0

  if (existingCount >= DUPLICATE_HASH_LIMIT) {
    logger.warn(
      { userId: '[Redacted]', hashPrefix: contentHash.slice(0, 8) },
      'Duplicate content hash upload detected',
    )
    setImmediate(() =>
      writeAbuseLog('duplicate_content_hash', userId, 'user', userId, {
        count: existingCount + 1,
        windowHours: DUPLICATE_HASH_WINDOW_MS / 3_600_000,
      }),
    )
    return { flagged: true }
  }

  return { flagged: false }
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

async function writeAbuseLog(
  action: string,
  actorUserId: string | null,
  targetType: string,
  targetId: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      id: randomUUID(),
      actorUserId: actorUserId === 'system' ? null : actorUserId,
      action: `abuse.${action}`,
      targetType,
      targetId: targetId === actorUserId ? '[Redacted]' : targetId,
      metadata,
      ip: null,
      userAgent: null,
    })
  } catch (err) {
    logger.error({ err }, 'writeAbuseLog: failed to write audit log')
  }
}