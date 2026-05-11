'use client'

import Link from 'next/link'
import { formatDistanceToNow } from '@/lib/utils'
import { BarChart2, Zap, Calendar, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface QuotaWindow {
  used: number
  limit: number
  resetsAt: string | null
}

interface DayEntry {
  date: string
  count: number
}

interface RecentAnalysis {
  id: string
  drawingId: string
  createdAt: string
}

interface UsageDashboardClientProps {
  quota: {
    daily: QuotaWindow
    monthly: QuotaWindow
  }
  history: DayEntry[]
  recentAnalyses: RecentAnalysis[]
}

function QuotaBar({
  label,
  icon,
  used,
  limit,
  resetsAt,
}: {
  label: string
  icon: React.ReactNode
  used: number
  limit: number
  resetsAt: string | null
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  const remaining = Math.max(0, limit - used)
  const isNearLimit = pct >= 80
  const isAtLimit = pct >= 100

  const barColor = isAtLimit
    ? 'bg-red-500'
    : isNearLimit
      ? 'bg-amber-500'
      : 'bg-blue-500'

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium text-gray-800">
            {icon}
            <span>{label}</span>
          </div>
          <span className="text-sm text-gray-500">
            {used} / {limit}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${pct}%` }}
            role="progressbar"
            aria-valuenow={used}
            aria-valuemin={0}
            aria-valuemax={limit}
            aria-label={`${label}: ${used} of ${limit} used`}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
          <span>{remaining} remaining</span>
          {resetsAt && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Resets {formatDistanceToNow(resetsAt)}
            </span>
          )}
          {!resetsAt && <span>{pct}% used</span>}
        </div>
      </CardContent>
    </Card>
  )
}

function UsageChart({ history }: { history: DayEntry[] }) {
  const maxCount = Math.max(...history.map((d) => d.count), 1)
  const totalInPeriod = history.reduce((s, d) => s + d.count, 0)

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium text-gray-800">
            <BarChart2 className="h-4 w-4" aria-hidden="true" />
            <span>Last 30 days</span>
          </div>
          <span className="text-sm text-gray-500">{totalInPeriod} total analyses</span>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="flex h-24 items-end gap-0.5"
          role="img"
          aria-label="30-day usage bar chart"
        >
          {history.map((day) => {
            const heightPct = maxCount > 0 ? (day.count / maxCount) * 100 : 0
            const isToday = day.date === new Date().toISOString().slice(0, 10)

            return (
              <div
                key={day.date}
                className="group relative flex flex-1 flex-col items-center justify-end"
                title={`${day.date}: ${day.count} ${day.count === 1 ? 'analysis' : 'analyses'}`}
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    day.count === 0
                      ? 'bg-gray-100'
                      : isToday
                        ? 'bg-blue-600'
                        : 'bg-blue-400 group-hover:bg-blue-500'
                  }`}
                  style={{ height: day.count === 0 ? '4px' : `${heightPct}%` }}
                />
                {/* Tooltip */}
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded bg-gray-900 px-1.5 py-0.5 text-xs text-white group-hover:block whitespace-nowrap">
                  {day.date}: {day.count}
                </div>
              </div>
            )
          })}
        </div>

        {/* X-axis labels — show first, middle, last */}
        <div className="mt-1 flex justify-between text-xs text-gray-400">
          <span>{history[0]?.date.slice(5)}</span>
          <span>{history[14]?.date.slice(5)}</span>
          <span>{history[29]?.date.slice(5)}</span>
        </div>
      </CardContent>
    </Card>
  )
}

export function UsageDashboardClient({
  quota,
  history,
  recentAnalyses,
}: UsageDashboardClientProps) {
  return (
    <div className="space-y-6">
      {/* Quota bars */}
      <div className="grid gap-4 sm:grid-cols-2">
        <QuotaBar
          label="Daily quota"
          icon={<Zap className="h-4 w-4 text-blue-500" aria-hidden="true" />}
          used={quota.daily.used}
          limit={quota.daily.limit}
          resetsAt={quota.daily.resetsAt}
        />
        <QuotaBar
          label="Monthly quota"
          icon={<Calendar className="h-4 w-4 text-purple-500" aria-hidden="true" />}
          used={quota.monthly.used}
          limit={quota.monthly.limit}
          resetsAt={quota.monthly.resetsAt}
        />
      </div>

      {/* 30-day bar chart */}
      <UsageChart history={history} />

      {/* Recent analyses */}
      <Card>
        <CardHeader className="pb-2">
          <h2 className="font-medium text-gray-800">Recent analyses</h2>
        </CardHeader>
        <CardContent>
          {recentAnalyses.length === 0 ? (
            <p className="py-4 text-center text-sm text-gray-400">
              No analyses yet. Upload a drawing to get started.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100" role="list">
              {recentAnalyses.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/parent/children/_/drawings/${a.drawingId}`}
                    className="flex items-center justify-between py-3 text-sm hover:bg-gray-50 -mx-2 px-2 rounded transition-colors"
                  >
                    <span className="font-mono text-xs text-gray-400 truncate">
                      {a.drawingId.slice(0, 8)}…
                    </span>
                    <span className="text-gray-500 tabular-nums">
                      {formatDistanceToNow(a.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}