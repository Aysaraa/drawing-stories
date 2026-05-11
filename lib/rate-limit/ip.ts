import { LRUCache } from 'lru-cache'
import { db } from '@/lib/db/client'
import { rateLimitViolations } from '@/lib/db/schema'
import { logger } from '@/lib/logger'
import { NextRequest } from 'next/server'
import crypto from 'node:crypto'

/**
 * In-memory sliding-window rate limiter backed by an LRU cache.
 *
 * Each entry stores an array of timestamps (ms) for recent requests.
 * On each call, timestamps older than the window are pruned before checking.
 *
 * Not distributed — restarts reset the state. Use DB-backed quota for
 * persistent per-user limits. This layer protects against burst abuse.
 */

interface RateLimitEntry {
  timestamps: number[]
}

// One cache per endpoint to avoid cross-endpoint key collisions.
const caches: Map<string, LRUCache<string, RateLimitEntry>> = new Map()

function getCache(endpoint: string): LRUCache<string, RateLimitEntry> {
  if (!caches.has(endpoint)) {
    caches.set(
      endpoint,
      new LRUCache<string, RateLimitEntry>({
        max: 10_000,
        ttl: 60 * 60 * 1000, // 1 hour TTL for eviction
      }),
    )
  }
  return caches.get(endpoint)!
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfter: number // seconds
}

export interface RateLimitConfig {
  /** Maximum requests allowed in the window */
  limit: number
  /** Window size in milliseconds */
  windowMs: number
  /** Endpoint name for logging and per-cache isolation */
  endpoint: string
}

/**
 * Check whether a key (IP address) is within the allowed rate for an endpoint.
 * Call this before processing the request; it records the attempt atomically.
 */
export function checkIpRateLimit(
  key: string,
  config: RateLimitConfig,
): RateLimitResult {
  const cache = getCache(config.endpoint)
  const now = Date.now()
  const entry = cache.get(key) ?? { timestamps: [] }

  // Prune timestamps outside the current window
  const windowStart = now - config.windowMs
  const recent = entry.timestamps.filter((t) => t > windowStart)

  if (recent.length >= config.limit) {
    const oldestInWindow = recent[0]
    const retryAfter = Math.ceil((oldestInWindow + config.windowMs - now) / 1000)
    return { allowed: false, remaining: 0, retryAfter }
  }

  recent.push(now)
  cache.set(key, { timestamps: recent })

  return {
    allowed: true,
    remaining: config.limit - recent.length,
    retryAfter: 0,
  }
}

/**
 * Extract the real client IP from a Next.js request, respecting the configured
 * number of trusted proxy hops.
 *
 * IMPORTANT: Only trust x-forwarded-for up to TRUSTED_PROXY_COUNT hops.
 * Accepting the full header blindly allows IP spoofing.
 */
export function getClientIp(req: NextRequest): string {
  const trustedProxies = parseInt(
    process.env.TRUSTED_PROXY_COUNT ?? '1',
    10,
  )

  if (trustedProxies === 0) {
    // Direct connection — use the socket address if available
    return req.headers.get('x-real-ip') ?? '0.0.0.0'
  }

  const forwarded = req.headers.get('x-forwarded-for')
  if (!forwarded) {
    return req.headers.get('x-real-ip') ?? '0.0.0.0'
  }

  // x-forwarded-for: client, proxy1, proxy2
  // The rightmost N entries come from trusted proxies. The entry just before
  // them is the actual client.
  const ips = forwarded.split(',').map((s) => s.trim())
  const clientIndex = Math.max(0, ips.length - trustedProxies)
  // eslint-disable-next-line security/detect-object-injection -- clientIndex is computed, bounded by array length
  return ips[clientIndex] ?? '0.0.0.0'
}

/**
 * Log a rate limit violation to the database and structured log.
 * Fire-and-forget — does not block the response.
 */
export function logViolation(
  ip: string,
  endpoint: string,
  userId?: string,
): void {
  logger.warn({ ip: '[Redacted]', endpoint, userId }, 'Rate limit exceeded')

  // Async DB insert — ignore errors (best-effort logging)
  setImmediate(async () => {
    try {
      await db.insert(rateLimitViolations).values({
        id: crypto.randomUUID(),
        ip,
        endpoint,
        userId: userId ?? null,
      })
    } catch {
      // Non-critical — don't crash the request
    }
  })
}

// ─── Pre-configured limiters for each endpoint ────────────────────────────────

export const AUTH_LIMITS = {
  credentials: { limit: 5, windowMs: 60 * 1000, endpoint: 'auth.credentials' },
  register: { limit: 3, windowMs: 60 * 60 * 1000, endpoint: 'auth.register' },
  forgotPassword: { limit: 3, windowMs: 60 * 60 * 1000, endpoint: 'auth.forgot-password' },
  upload: { limit: 10, windowMs: 60 * 1000, endpoint: 'api.upload' },
  analyze: { limit: 5, windowMs: 60 * 1000, endpoint: 'api.analyze' },
  story: { limit: 5, windowMs: 60 * 1000, endpoint: 'api.story' },
} as const satisfies Record<string, RateLimitConfig>
