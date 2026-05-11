import 'server-only'
import { db } from '@/lib/db/client'
import { users, creditGrants } from '@/lib/db/schema'
import { eq, sql } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

// ─── Types ────────────────────────────────────────────────────────────────────

export type CreditService = 'analyze' | 'story' | 'illustration'

const SERVICE_COLUMN: Record<CreditService, 'analyzeCredits' | 'storyCredits' | 'illustrationCredits'> = {
  analyze:      'analyzeCredits',
  story:        'storyCredits',
  illustration: 'illustrationCredits',
}

const SERVICE_DB_COLUMN: Record<CreditService, string> = {
  analyze:      'analyze_credits',
  story:        'story_credits',
  illustration: 'illustration_credits',
}

// Maximum credits an admin can grant per single action (enforced server-side)
export const MAX_CREDITS_PER_GRANT = 50

// ─── Check credits (read-only) ────────────────────────────────────────────────

export interface CreditCheckResult {
  allowed: boolean
  remaining: number
  /** Set when not allowed */
  reason?: 'insufficient_credits'
}

/**
 * Check if a user has credits for a given service.
 * Admin users are ALWAYS allowed regardless of credit balance.
 * Does NOT mutate state — safe to call before the AI request.
 */
export async function checkCredits(
  userId: string,
  service: CreditService,
): Promise<CreditCheckResult> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      role: true,
      analyzeCredits: true,
      storyCredits: true,
      illustrationCredits: true,
    },
  })

  if (!user) {
    return { allowed: false, remaining: 0, reason: 'insufficient_credits' }
  }

  // Admins bypass all credit checks
  if (user.role === 'admin') {
    return { allowed: true, remaining: Infinity }
  }

  const col = SERVICE_COLUMN[service]
  const remaining = user[col]

  if (remaining <= 0) {
    return { allowed: false, remaining: 0, reason: 'insufficient_credits' }
  }

  return { allowed: true, remaining }
}

// ─── Deduct (atomic) ──────────────────────────────────────────────────────────

export interface DeductResult {
  success: boolean
  /** false when credits were 0 at the moment of deduction (race condition guard) */
  reason?: 'insufficient_credits'
}

/**
 * Atomically deduct one credit for a given service.
 * Uses a conditional UPDATE that only succeeds when credits > 0,
 * preventing double-spend in concurrent requests.
 *
 * Admin users are never deducted — this is a no-op for them.
 */
export async function deductCredit(
  userId: string,
  service: CreditService,
): Promise<DeductResult> {
  // Fetch role to skip deduction for admins
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { role: true },
  })
  if (!user) return { success: false, reason: 'insufficient_credits' }
  if (user.role === 'admin') return { success: true }

  const col = SERVICE_DB_COLUMN[service]

  // Conditional update: only deduct if credits > 0
  const result = await db.run(
    sql`UPDATE users SET ${sql.raw(col)} = ${sql.raw(col)} - 1
        WHERE id = ${userId} AND ${sql.raw(col)} > 0`,
  )

  const changed = (result as unknown as { changes: number }).changes ?? 0

  if (changed === 0) {
    logger.warn({ userId: '[Redacted]', service }, 'deductCredit: insufficient credits at deduction time')
    return { success: false, reason: 'insufficient_credits' }
  }

  return { success: true }
}

// ─── Refund (on AI failure) ───────────────────────────────────────────────────

/**
 * Refund one credit when the AI call fails AFTER deduction.
 * No-op for admins.
 */
export async function refundCredit(userId: string, service: CreditService): Promise<void> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { role: true },
  })
  if (!user || user.role === 'admin') return

  const col = SERVICE_DB_COLUMN[service]
  try {
    await db.run(
      sql`UPDATE users SET ${sql.raw(col)} = ${sql.raw(col)} + 1 WHERE id = ${userId}`,
    )
  } catch (err) {
    logger.error({ err, userId: '[Redacted]', service }, 'refundCredit: failed')
  }
}

// ─── Grant (admin only) ───────────────────────────────────────────────────────

export interface GrantResult {
  success: boolean
  newBalance: number
  reason?: 'exceeds_max_per_grant' | 'invalid_amount' | 'user_not_found'
}

/**
 * Grant credits to a user. Only callable server-side after verifying the
 * caller is an admin. Enforces MAX_CREDITS_PER_GRANT per single grant action.
 */
export async function grantCredits(
  adminId: string,
  targetUserId: string,
  service: CreditService,
  amount: number,
  note?: string,
): Promise<GrantResult> {
  if (!Number.isInteger(amount) || amount <= 0) {
    return { success: false, newBalance: 0, reason: 'invalid_amount' }
  }
  if (amount > MAX_CREDITS_PER_GRANT) {
    return { success: false, newBalance: 0, reason: 'exceeds_max_per_grant' }
  }

  const target = await db.query.users.findFirst({
    where: eq(users.id, targetUserId),
    columns: {
      analyzeCredits: true,
      storyCredits: true,
      illustrationCredits: true,
    },
  })
  if (!target) return { success: false, newBalance: 0, reason: 'user_not_found' }

  const col = SERVICE_DB_COLUMN[service]

  await db.run(
    sql`UPDATE users SET ${sql.raw(col)} = ${sql.raw(col)} + ${amount} WHERE id = ${targetUserId}`,
  )

  // Re-fetch new balance
  const updated = await db.query.users.findFirst({
    where: eq(users.id, targetUserId),
    columns: { analyzeCredits: true, storyCredits: true, illustrationCredits: true },
  })

  const newBalance = updated?.[SERVICE_COLUMN[service]] ?? 0

  // Audit log
  await db.insert(creditGrants).values({
    id: randomUUID(),
    grantedTo: targetUserId,
    grantedBy: adminId,
    service,
    amount,
    note: note ?? null,
  })

  logger.info(
    { adminId: '[Redacted]', targetUserId: '[Redacted]', service, amount, newBalance },
    'Credits granted',
  )

  return { success: true, newBalance }
}

// ─── Get balances ─────────────────────────────────────────────────────────────

export interface CreditBalances {
  analyze: number
  story: number
  illustration: number
  isAdmin: boolean
}

export async function getCreditBalances(userId: string): Promise<CreditBalances | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      role: true,
      analyzeCredits: true,
      storyCredits: true,
      illustrationCredits: true,
    },
  })
  if (!user) return null

  return {
    analyze:      user.analyzeCredits,
    story:        user.storyCredits,
    illustration: user.illustrationCredits,
    isAdmin:      user.role === 'admin',
  }
}
