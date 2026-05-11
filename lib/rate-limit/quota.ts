import 'server-only'
import { db } from '@/lib/db/client'
import { users, usageEvents } from '@/lib/db/schema'
import { eq, and, gte, count, sql } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

/**
 * DB-backed per-user quota system.
 *
 * Quota is consumed ONLY after a successful AI call — failed calls log a
 * failure event but do not decrement quota. This prevents quota exhaustion
 * from transient API errors.
 *
 * Two windows are enforced simultaneously:
 *   - Daily:   rolling 24-hour window
 *   - Monthly: rolling 30-day window
 *
 * Per-user limits are stored on the `users` row so admins can adjust them
 * individually without touching code.
 */

export interface QuotaResult {
  allowed: boolean
  reason?: 'daily_exceeded' | 'monthly_exceeded'
  dailyUsed: number
  dailyLimit: number
  monthlyUsed: number
  monthlyLimit: number
  /** ISO timestamp when the oldest event in the window ages out */
  dailyResetsAt?: string
  monthlyResetsAt?: string
}

export interface UsageEvent {
  type: 'analysis' | 'story' | 'regenerate'
  costUsd: string
  tokensIn: number
  tokensOut: number
  succeeded: boolean
}

/**
 * Check whether a user has remaining quota.
 * Does NOT mutate any state — safe to call before the AI request.
 */
export async function checkQuota(userId: string): Promise<QuotaResult> {
  // Fetch user quota limits
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { dailyQuota: true, monthlyQuota: true },
  })

  if (!user) {
    logger.warn({ userId: '[Redacted]' }, 'checkQuota: user not found')
    return {
      allowed: false,
      reason: 'daily_exceeded',
      dailyUsed: 0,
      dailyLimit: 0,
      monthlyUsed: 0,
      monthlyLimit: 0,
    }
  }

  const now = new Date()
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()

  // Count successful events in each window
  const [dailyRow] = await db
    .select({ cnt: count() })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, oneDayAgo),
      ),
    )

  const [monthlyRow] = await db
    .select({ cnt: count() })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, thirtyDaysAgo),
      ),
    )

  const dailyUsed = dailyRow?.cnt ?? 0
  const monthlyUsed = monthlyRow?.cnt ?? 0

  if (dailyUsed >= user.dailyQuota) {
    // Find when the oldest event in the daily window ages out
    const oldest = await db.query.usageEvents.findFirst({
      where: and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, oneDayAgo),
      ),
      columns: { createdAt: true },
      orderBy: (t, { asc }) => [asc(t.createdAt)],
    })
    const dailyResetsAt = oldest
      ? new Date(new Date(oldest.createdAt).getTime() + 24 * 60 * 60 * 1000).toISOString()
      : undefined

    return {
      allowed: false,
      reason: 'daily_exceeded',
      dailyUsed,
      dailyLimit: user.dailyQuota,
      monthlyUsed,
      monthlyLimit: user.monthlyQuota,
      dailyResetsAt,
    }
  }

  if (monthlyUsed >= user.monthlyQuota) {
    const oldest = await db.query.usageEvents.findFirst({
      where: and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, thirtyDaysAgo),
      ),
      columns: { createdAt: true },
      orderBy: (t, { asc }) => [asc(t.createdAt)],
    })
    const monthlyResetsAt = oldest
      ? new Date(new Date(oldest.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : undefined

    return {
      allowed: false,
      reason: 'monthly_exceeded',
      dailyUsed,
      dailyLimit: user.dailyQuota,
      monthlyUsed,
      monthlyLimit: user.monthlyQuota,
      monthlyResetsAt,
    }
  }

  return {
    allowed: true,
    dailyUsed,
    dailyLimit: user.dailyQuota,
    monthlyUsed,
    monthlyLimit: user.monthlyQuota,
  }
}

/**
 * Record a usage event after an AI call completes (success or failure).
 *
 * IMPORTANT: Call this AFTER the AI call resolves, not before.
 * If succeeded=false, quota counters are not affected (the event is logged
 * for monitoring only).
 */
export async function recordUsage(userId: string, event: UsageEvent): Promise<void> {
  try {
    await db.insert(usageEvents).values({
      id: randomUUID(),
      userId,
      eventType: event.type,
      costUsd: event.costUsd,
      tokensIn: event.tokensIn,
      tokensOut: event.tokensOut,
      succeeded: event.succeeded,
    })
  } catch (err) {
    // Non-critical: log the failure but don't break the request
    logger.error({ err, userId: '[Redacted]', event: event.type }, 'recordUsage: DB insert failed')
  }
}

/**
 * Fetch the last N days of daily usage counts for a user.
 * Returns an array of { date: 'YYYY-MM-DD', count: number } objects.
 */
export async function getDailyUsageHistory(
  userId: string,
  days: number = 30,
): Promise<Array<{ date: string; count: number }>> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

  const rows = await db
    .select({
      date: sql<string>`date(${usageEvents.createdAt})`,
      count: count(),
    })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, since),
      ),
    )
    .groupBy(sql`date(${usageEvents.createdAt})`)
    .orderBy(sql`date(${usageEvents.createdAt})`)

  return rows.map((r) => ({ date: r.date, count: r.count }))
}