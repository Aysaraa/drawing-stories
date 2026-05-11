export const dynamic = 'force-dynamic'

import { getRecentViolations } from '@/lib/admin/queries'
import { db } from '@/lib/db/client'
import { systemConfig } from '@/lib/db/schema'
import { like } from 'drizzle-orm'
import { RateLimitsClient } from '@/components/admin/rate-limits-client'

export const metadata = { title: 'Rate Limits' }

export default async function RateLimitsPage() {
  const [violations, bannedRows] = await Promise.all([
    getRecentViolations(200),
    db
      .select()
      .from(systemConfig)
      .where(like(systemConfig.key, 'ip_ban_%')),
  ])

  const bannedIps = bannedRows.map((r) => ({
    ip: r.key.replace('ip_ban_', ''),
    expiresAt: r.value,
    description: r.description,
  }))

  // Aggregate violations by IP
  const ipCounts = new Map<string, number>()
  for (const v of violations) {
    ipCounts.set(v.ip, (ipCounts.get(v.ip) ?? 0) + 1)
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold text-gray-900">Rate Limits</h1>

      {/* Active bans */}
      <section aria-labelledby="bans-heading">
        <h2 id="bans-heading" className="mb-3 text-sm font-semibold text-gray-500">
          Active IP bans
        </h2>
        <RateLimitsClient bannedIps={bannedIps} />
      </section>

      {/* Recent violations */}
      <section aria-labelledby="violations-heading">
        <h2 id="violations-heading" className="mb-3 text-sm font-semibold text-gray-500">
          Recent violations (last 200)
        </h2>
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm" aria-label="Rate limit violations">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {violations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                    No violations recorded.
                  </td>
                </tr>
              ) : (
                violations.map((v) => (
                  <tr key={v.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-mono text-xs text-gray-800">{v.ip}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{v.endpoint}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">{v.userEmail ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-400">
                      {v.createdAt.slice(0, 19).replace('T', ' ')}
                    </td>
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