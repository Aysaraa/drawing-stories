export const dynamic = 'force-dynamic'

import { getDailyCostTrend, getTopUsersByUsage } from '@/lib/admin/queries'

export const metadata = { title: 'Usage & Cost' }

export default async function UsagePage() {
  const [trend, topUsers] = await Promise.all([
    getDailyCostTrend(30),
    getTopUsersByUsage(20),
  ])

  const totalCost = trend.reduce((s, r) => s + r.costUsd, 0)
  const totalCalls = trend.reduce((s, r) => s + r.calls, 0)
  const maxCost = Math.max(...trend.map((r) => r.costUsd), 0.01)

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold text-gray-900">Usage &amp; Cost</h1>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">30-day cost</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">${totalCost.toFixed(4)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">30-day AI calls</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{totalCalls}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">Avg cost / call</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            ${totalCalls > 0 ? (totalCost / totalCalls).toFixed(5) : '0.00000'}
          </p>
        </div>
      </div>

      {/* Daily cost bar chart (pure CSS) */}
      <section aria-labelledby="trend-heading">
        <h2 id="trend-heading" className="mb-3 text-sm font-semibold text-gray-500">
          Daily cost — last 30 days
        </h2>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          {trend.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">No data yet.</p>
          ) : (
            <div className="flex items-end gap-1" style={{ height: 100 }} role="img" aria-label="Daily cost bar chart">
              {trend.map((r) => {
                const heightPct = maxCost > 0 ? (r.costUsd / maxCost) * 100 : 0
                return (
                  <div
                    key={r.day}
                    className="group relative flex-1"
                    style={{ height: '100%', display: 'flex', alignItems: 'flex-end' }}
                  >
                    <div
                      className="w-full rounded-t bg-blue-500 opacity-80 transition-opacity group-hover:opacity-100"
                      style={{ height: `${Math.max(heightPct, 1)}%` }}
                      title={`${r.day}: $${r.costUsd.toFixed(4)} (${r.calls} calls)`}
                    />
                  </div>
                )
              })}
            </div>
          )}
          <div className="mt-2 flex justify-between text-xs text-gray-400">
            <span>{trend[0]?.day ?? ''}</span>
            <span>{trend[trend.length - 1]?.day ?? ''}</span>
          </div>
        </div>
      </section>

      {/* Top users by cost */}
      <section aria-labelledby="top-users-heading">
        <h2 id="top-users-heading" className="mb-3 text-sm font-semibold text-gray-500">
          Top 20 users by cost
        </h2>
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm" aria-label="Top users by cost">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Total cost</th>
                <th className="px-4 py-3">Total calls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {topUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-400">No usage yet.</td>
                </tr>
              ) : (
                topUsers.map((u, i) => (
                  <tr key={u.userId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{u.email}</td>
                    <td className="px-4 py-3 tabular-nums text-gray-700">
                      ${parseFloat(u.totalCost ?? '0').toFixed(5)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-gray-700">{u.totalCalls}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}