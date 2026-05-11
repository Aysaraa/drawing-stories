export const dynamic = 'force-dynamic'

import { db } from '@/lib/db/client'
import { auditLogs, users } from '@/lib/db/schema'
import { desc, eq, gte, and, like } from 'drizzle-orm'

export const metadata = { title: 'Audit Logs' }

type PageProps = {
  searchParams: Promise<{ userId?: string; action?: string; since?: string }>
}

export default async function AuditLogsPage({ searchParams }: PageProps) {
  const { userId, action, since } = await searchParams

  const since30 = new Date()
  since30.setDate(since30.getDate() - 30)
  const sinceStr = since ?? since30.toISOString().slice(0, 10)

  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      targetType: auditLogs.targetType,
      targetId: auditLogs.targetId,
      metadata: auditLogs.metadata,
      ip: auditLogs.ip,
      createdAt: auditLogs.createdAt,
      actorEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorUserId, users.id))
    .where(
      and(
        gte(auditLogs.createdAt, sinceStr),
        userId ? eq(auditLogs.actorUserId, userId) : undefined,
        action ? like(auditLogs.action, `%${action}%`) : undefined,
      ),
    )
    .orderBy(desc(auditLogs.createdAt))
    .limit(500)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Audit Logs</h1>
        <span className="text-xs text-gray-400">{rows.length} entries (last 30 days)</span>
      </div>

      {/* Filter hints */}
      {(userId || action) && (
        <div className="flex gap-2 text-xs text-gray-500">
          {userId && <span>Filtered by user: <code className="text-gray-800">{userId}</code></span>}
          {action && <span>Filtered by action: <code className="text-gray-800">{action}</code></span>}
          <a href="/admin/audit-logs" className="text-blue-600 underline">Clear filters</a>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full text-sm" aria-label="Audit log entries">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">Metadata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  No audit entries found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-gray-400">
                    {row.createdAt.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-700">
                    {row.actorEmail ?? <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                      {row.action}
                    </code>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">
                    <span className="font-medium">{row.targetType}</span>
                    <span className="ml-1 font-mono text-gray-400">{row.targetId.slice(0, 8)}…</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-400 font-mono">{row.ip ?? '—'}</td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-xs text-gray-400">
                    {row.metadata ? JSON.stringify(row.metadata).slice(0, 80) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}