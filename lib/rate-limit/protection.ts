import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { checkIpRateLimit, getClientIp, logViolation } from '@/lib/rate-limit/ip'
import { checkQuota } from '@/lib/rate-limit/quota'
import { checkGlobalCostCap } from '@/lib/rate-limit/cost-cap'
import { checkRapidAnalysis } from '@/lib/rate-limit/abuse'
import { withCsrf } from '@/lib/csrf'
import { logger } from '@/lib/logger'
import type { RateLimitConfig } from '@/lib/rate-limit/ip'

/**
 * Shared protection middleware for expensive AI endpoints.
 *
 * Layers applied in order:
 *   1. CSRF verification (double-submit cookie)
 *   2. Authentication (requireUser)
 *   3. IP rate limit
 *   4. Global cost cap (admin-exempt)
 *   5. Per-user quota check
 *   6. Abuse heuristic: rapid-fire analysis detection
 *
 * Usage:
 * ```ts
 * export async function POST(req: NextRequest) {
 *   return withProtection(req, { rateLimit: AI_LIMITS.analyze, checkQuota: true }, async (user) => {
 *     // handler logic here
 *   })
 * }
 * ```
 */

export interface ProtectionOptions {
  /** Rate limit configuration for this endpoint */
  rateLimit: RateLimitConfig
  /** Whether to enforce per-user quota (set false for non-AI endpoints) */
  checkQuota?: boolean
  /** Whether to check the global cost cap (set false for non-AI endpoints) */
  checkCostCap?: boolean
  /** Whether to run the rapid-analysis abuse heuristic */
  checkRapidAnalysis?: boolean
}

type ProtectedHandler = (
  user: Awaited<ReturnType<typeof requireUser>>,
) => Promise<NextResponse>

export async function withProtection(
  req: NextRequest,
  options: ProtectionOptions,
  handler: ProtectedHandler,
): Promise<NextResponse> {
  // 1. CSRF
  return withCsrf(req, async () => {
    try {
      // 2. Auth
      const user = await requireUser()
      const ip = getClientIp(req)

      // 3. IP rate limit
      const rlResult = checkIpRateLimit(ip, options.rateLimit)
      if (!rlResult.allowed) {
        logViolation(ip, options.rateLimit.endpoint, user.id)
        return NextResponse.json(
          { error: 'Too many requests. Please wait before trying again.' },
          {
            status: 429,
            headers: { 'Retry-After': String(rlResult.retryAfter) },
          },
        )
      }

      // 4. Global cost cap (admin-exempt)
      if (options.checkCostCap !== false) {
        const capResult = await checkGlobalCostCap(user.role === 'admin')
        if (!capResult.allowed) {
          logger.warn({ endpoint: options.rateLimit.endpoint }, 'Global cost cap in effect')
          return NextResponse.json(
            { error: 'Service temporarily unavailable. Please try again later.' },
            { status: 503 },
          )
        }
      }

      // 5. Per-user quota
      if (options.checkQuota !== false && user.role !== 'admin') {
        const quotaResult = await checkQuota(user.id!)
        if (!quotaResult.allowed) {
          const resetsAt =
            quotaResult.reason === 'daily_exceeded'
              ? quotaResult.dailyResetsAt
              : quotaResult.monthlyResetsAt

          return NextResponse.json(
            {
              error:
                quotaResult.reason === 'daily_exceeded'
                  ? 'Daily analysis limit reached. Your quota resets in 24 hours.'
                  : 'Monthly analysis limit reached. Your quota resets next month.',
              reason: quotaResult.reason,
              resetsAt,
            },
            { status: 429 },
          )
        }
      }

      // 6. Rapid-analysis abuse heuristic
      if (options.checkRapidAnalysis && user.id) {
        const abuseResult = checkRapidAnalysis(user.id)
        if (abuseResult.flagged) {
          // Flagged only — still allow the request (admin will review)
          logger.warn({ endpoint: options.rateLimit.endpoint }, 'Rapid analysis flagged')
        }
      }

      return handler(user)
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      logger.error({ err, endpoint: options.rateLimit.endpoint }, 'withProtection: unhandled error')
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}

/**
 * Pre-configured rate limit specs for AI endpoints.
 * Import these constants in route files.
 */
export const AI_LIMITS = {
  analyze: {
    endpoint: 'api.analyze',
    limit: 5,
    windowMs: 60_000,
  } satisfies RateLimitConfig,

  story: {
    endpoint: 'api.story',
    limit: 5,
    windowMs: 60_000,
  } satisfies RateLimitConfig,
} as const