export const dynamic = 'force-dynamic'

import { getDashboardStats } from '@/lib/admin/queries'
import { AlertTriangle, BarChart2, FileWarning, Sparkles, Users } from 'lucide-react'
import Link from 'next/link'

export const metadata = { title: 'Dashboard' }

function StatCard({
  label,
  value,
  sub,
}: {
  label: string
  value: string | number
  sub?: string
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wider text-gray-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  )
}

function CostBar({
  label,
  used,
  cap,
}: {
  label: string
  used: number
  cap: number
}) {
  const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0
  const color = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-500'
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="font-mono text-gray-600">
          ${used.toFixed(2)} / ${cap.toFixed(2)}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${pct.toFixed(0)}% of cap used`}
        />
      </div>
      <p className="mt-1 text-right text-xs text-gray-400">{pct.toFixed(0)}% used</p>
    </div>
  )
}

export default async function AdminDashboard() {
  const stats = await getDashboardStats()

  const alerts: { message: string; level: 'warn' | 'error' }[] = []
  if (stats.pendingFlagged > 0)
    alerts.push({ message: `${stats.pendingFlagged} drawing(s) flagged for review`, level: 'warn' })
  if (stats.suspendedUsers > 0)
    alerts.push({ message: `${stats.suspendedUsers} suspended account(s)`, level: 'warn' })
  if (stats.recentViolations > 10)
    alerts.push({ message: `${stats.recentViolations} rate-limit violations today`, level: 'warn' })
  if (stats.dailyCapUsd > 0 && stats.todayCostUsd / stats.dailyCapUsd >= 0.9)
    alerts.push({ message: `Daily AI cost is at ${((stats.todayCostUsd / stats.dailyCapUsd) * 100).toFixed(0)}% of cap`, level: 'error' })

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div
              key={i}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm ${
                a.level === 'error'
                  ? 'bg-red-50 text-red-800'
                  : 'bg-amber-50 text-amber-800'
              }`}
              role="alert"
            >
              <AlertTriangle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              {a.message}
            </div>
          ))}
        </div>
      )}

      {/* AI Cost progress bars */}
      <section aria-labelledby="cost-heading">
        <h2 id="cost-heading" className="mb-3 text-sm font-semibold text-gray-500">
          AI Cost
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <CostBar label="Today" used={stats.todayCostUsd} cap={stats.dailyCapUsd} />
          <CostBar label="This month" used={stats.monthCostUsd} cap={stats.monthlyCapUsd} />
        </div>
      </section>

      {/* Stat cards */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="mb-3 text-sm font-semibold text-gray-500">
          Activity
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Active users" value={stats.totalActiveUsers} />
          <StatCard label="New signups (7d)" value={stats.newSignupsLast7} />
          <StatCard
            label="Analyses"
            value={stats.todayAnalyses}
            sub={`${stats.monthAnalyses} this month`}
          />
          <StatCard
            label="Stories"
            value={stats.todayStories}
            sub={`${stats.monthStories} this month`}
          />
        </div>
      </section>

      {/* Quick links */}
      <section aria-labelledby="quick-links-heading">
        <h2 id="quick-links-heading" className="mb-3 text-sm font-semibold text-gray-500">
          Quick links
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.pendingFlagged > 0 && (
            <Link
              href="/admin/content-review"
              className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800 hover:bg-amber-100"
            >
              <FileWarning className="h-5 w-5" aria-hidden="true" />
              Review {stats.pendingFlagged} flagged drawing{stats.pendingFlagged !== 1 ? 's' : ''}
            </Link>
          )}
          <Link
            href="/admin/users"
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Users className="h-5 w-5 text-blue-500" aria-hidden="true" />
            Manage users
          </Link>
          <Link
            href="/admin/usage"
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <BarChart2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
            View usage trends
          </Link>
          <Link
            href="/admin/system"
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Sparkles className="h-5 w-5 text-purple-500" aria-hidden="true" />
            System config
          </Link>
        </div>
      </section>
    </div>
  )
}