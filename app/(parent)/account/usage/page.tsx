export const dynamic = 'force-dynamic'

import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { checkQuota, getDailyUsageHistory } from '@/lib/rate-limit/quota'
import { db } from '@/lib/db/client'
import { analyses } from '@/lib/db/schema'
import { eq, and, gte, desc } from 'drizzle-orm'
import { ParentNav } from '@/components/parent/parent-nav'
import { UsageDashboardClient } from '@/components/parent/usage-dashboard-client'

export const metadata = {
  title: 'Usage — Drawing Stories',
}

export default async function UsagePage() {
  const user = await requireAuthOrRedirect('/account/usage')
  const userId = user.id!

  // eslint-disable-next-line react-hooks/purity -- Server Component, runs once on the server, not in a browser render cycle
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [quotaStatus, dailyHistory, recentAnalyses] = await Promise.all([
    checkQuota(userId),
    getDailyUsageHistory(userId, 30),
    db
      .select({
        id: analyses.id,
        drawingId: analyses.drawingId,
        createdAt: analyses.createdAt,
      })
      .from(analyses)
      .where(
        and(eq(analyses.parentUserId, userId), gte(analyses.createdAt, thirtyDaysAgo)),
      )
      .orderBy(desc(analyses.createdAt))
      .limit(50),
  ])

  // Build a full 30-day calendar so gaps appear as 0
  const historyMap = new Map(dailyHistory.map((d) => [d.date, d.count]))
  const fullHistory = Array.from({ length: 30 }, (_, i) => {
    // eslint-disable-next-line react-hooks/purity -- Server Component
    const d = new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000)
    const date = d.toISOString().slice(0, 10)
    return { date, count: historyMap.get(date) ?? 0 }
  })

  return (
    <>
      <ParentNav />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Usage</h1>
          <p className="mt-1 text-gray-500">
            Your current quota and the last 30 days of activity.
          </p>
        </div>

        <UsageDashboardClient
          quota={{
            daily: {
              used: quotaStatus.dailyUsed,
              limit: quotaStatus.dailyLimit,
              resetsAt: quotaStatus.dailyResetsAt ?? null,
            },
            monthly: {
              used: quotaStatus.monthlyUsed,
              limit: quotaStatus.monthlyLimit,
              resetsAt: quotaStatus.monthlyResetsAt ?? null,
            },
          }}
          history={fullHistory}
          recentAnalyses={recentAnalyses}
        />
      </main>
    </>
  )
}