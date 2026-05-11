import 'server-only'
import { db } from '@/lib/db/client'
import { usageEvents, systemConfig, auditLogs } from '@/lib/db/schema'
import { eq, and, gte, sql } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

/**
 * Global cost-cap circuit breaker.
 *
 * Reads daily and monthly USD spend caps from `system_config`.
 * Sums successful costs from `usage_events` for the relevant window.
 * If either cap is exceeded:
 *   - All AI endpoints return 503 (the cap value is NEVER exposed to users)
 *   - An audit log entry is written (once per breach, best-effort)
 *
 * Admin users are always exempt so they can keep testing.
 *
 * Values are cached for 60 seconds to avoid hammering the DB on every request.
 */

interface CostCapConfig {
  dailyCapUsd: number
  monthlyCapUsd: number
}

interface CostCapCache {
  config: CostCapConfig
  expiresAt: number
}

let configCache: CostCapCache | null = null

async function getCostCapConfig(): Promise<CostCapConfig> {
  const now = Date.now()
  if (configCache && now < configCache.expiresAt) {
    return configCache.config
  }

  const rows = await db
    .select({ key: systemConfig.key, value: systemConfig.value })
    .from(systemConfig)
    .where(
      sql`${systemConfig.key} IN ('daily_global_cost_cap_usd', 'monthly_global_cost_cap_usd')`,
    )

  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))

  const config: CostCapConfig = {
    dailyCapUsd: parseFloat(map['daily_global_cost_cap_usd'] ?? '50'),
    monthlyCapUsd: parseFloat(map['monthly_global_cost_cap_usd'] ?? '500'),
  }

  configCache = { config, expiresAt: now + 60_000 }
  return config
}

/** Invalidate the cost-cap config cache (call after admin updates system_config). */
export function invalidateCostCapCache(): void {
  configCache = null
}

export interface CostCapResult {
  allowed: boolean
  /** reason is only set when allowed=false */
  reason?: 'daily_cap_exceeded' | 'monthly_cap_exceeded'
}

/**
 * Check whether global AI spend is within configured caps.
 * Returns allowed=true if under both caps.
 * Admin users bypass this check and always receive allowed=true.
 */
export async function checkGlobalCostCap(
  isAdmin: boolean = false,
): Promise<CostCapResult> {
  if (isAdmin) return { allowed: true }

  const [config, now] = [await getCostCapConfig(), new Date()]
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()

  // Sum costs for each window — CAST to REAL for SQLite arithmetic
  const [dailyRow] = await db
    .select({
      total: sql<number>`COALESCE(SUM(CAST(${usageEvents.costUsd} AS REAL)), 0)`,
    })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, oneDayAgo),
      ),
    )

  const dailyTotal = dailyRow?.total ?? 0

  if (dailyTotal >= config.dailyCapUsd) {
    logger.warn(
      { dailyTotal, cap: '[Redacted]' },
      'Global daily cost cap reached — AI calls suspended',
    )
    await writeCapAlert('daily_cap_exceeded', dailyTotal)
    return { allowed: false, reason: 'daily_cap_exceeded' }
  }

  const [monthlyRow] = await db
    .select({
      total: sql<number>`COALESCE(SUM(CAST(${usageEvents.costUsd} AS REAL)), 0)`,
    })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.succeeded, true),
        gte(usageEvents.createdAt, thirtyDaysAgo),
      ),
    )

  const monthlyTotal = monthlyRow?.total ?? 0

  if (monthlyTotal >= config.monthlyCapUsd) {
    logger.warn(
      { monthlyTotal, cap: '[Redacted]' },
      'Global monthly cost cap reached — AI calls suspended',
    )
    await writeCapAlert('monthly_cap_exceeded', monthlyTotal)
    return { allowed: false, reason: 'monthly_cap_exceeded' }
  }

  return { allowed: true }
}

/**
 * Write an audit log entry for a cost-cap breach.
 * Best-effort — errors are logged but never thrown.
 */
async function writeCapAlert(
  action: 'daily_cap_exceeded' | 'monthly_cap_exceeded',
  totalUsd: number,
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      id: randomUUID(),
      actorUserId: null,
      action: `cost_cap.${action}`,
      targetType: 'system',
      targetId: 'global',
      metadata: { totalUsd: totalUsd.toFixed(6) },
      ip: null,
      userAgent: null,
    })
  } catch (err) {
    logger.error({ err }, 'writeCapAlert: failed to write audit log')
  }
}