import 'server-only'
import { NextResponse } from 'next/server'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { checkQuota, getDailyUsageHistory } from '@/lib/rate-limit/quota'
import { db } from '@/lib/db/client'
import { analyses } from '@/lib/db/schema'
import { eq, and, gte, desc } from 'drizzle-orm'
import { logger } from '@/lib/logger'

// GET /api/user/usage
// Returns the authenticated user's quota status and usage history.
// No costs are exposed to the user — only counts and timestamps.
export async function GET(): Promise<NextResponse> {
  try {
    const user = await requireUser()
    const userId = user.id!

    // Parallel: quota status, 30-day history, recent analyses
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

    const [quotaStatus, dailyHistory, recentAnalyses] = await Promise.all([
      checkQuota(userId),
      getDailyUsageHistory(userId, 30),
      db
        .select({
          id: analyses.id,
          drawingId: analyses.drawingId,
          createdAt: analyses.createdAt,
          promptVersion: analyses.promptVersion,
          modelUsed: analyses.modelUsed,
        })
        .from(analyses)
        .where(
          and(
            eq(analyses.parentUserId, userId),
            gte(analyses.createdAt, thirtyDaysAgo),
          ),
        )
        .orderBy(desc(analyses.createdAt))
        .limit(50),
    ])

    return NextResponse.json({
      quota: {
        daily: {
          used: quotaStatus.dailyUsed,
          limit: quotaStatus.dailyLimit,
          remaining: Math.max(0, quotaStatus.dailyLimit - quotaStatus.dailyUsed),
          resetsAt: quotaStatus.dailyResetsAt ?? null,
        },
        monthly: {
          used: quotaStatus.monthlyUsed,
          limit: quotaStatus.monthlyLimit,
          remaining: Math.max(0, quotaStatus.monthlyLimit - quotaStatus.monthlyUsed),
          resetsAt: quotaStatus.monthlyResetsAt ?? null,
        },
      },
      history: dailyHistory,
      recentAnalyses: recentAnalyses.map((a) => ({
        id: a.id,
        drawingId: a.drawingId,
        createdAt: a.createdAt,
        // Do not expose promptVersion or modelUsed to non-admins
      })),
    })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    logger.error({ err }, 'GET /api/user/usage failed')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}