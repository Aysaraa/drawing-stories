'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Plus, Shield, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface BannedIp {
  ip: string
  expiresAt: string
  description: string
}

async function postBan(body: Record<string, unknown>) {
  const res = await fetch('/api/admin/rate-limits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json() as { error?: string }
  if (!res.ok) throw new Error(data.error ?? 'Request failed')
}

export function RateLimitsClient({ bannedIps }: { bannedIps: BannedIp[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [banIp, setBanIp] = useState('')
  const [banExpiry, setBanExpiry] = useState('')
  const [banReason, setBanReason] = useState('')

  function act(fn: () => Promise<void>) {
    startTransition(async () => {
      setError(null)
      try {
        await fn()
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      }
    })
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {/* Active bans list */}
      {bannedIps.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-gray-200 px-4 py-6 text-sm text-gray-400">
          <Shield className="h-4 w-4" aria-hidden="true" />
          No IPs currently banned.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm" aria-label="Banned IPs">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bannedIps.map((b) => (
                <tr key={b.ip}>
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-900">{b.ip}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{b.expiresAt}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{b.description}</td>
                  <td className="px-4 py-2.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      className="text-red-500 hover:bg-red-50"
                      onClick={() => act(() => postBan({ action: 'unban', ip: b.ip }))}
                      aria-label={`Unban ${b.ip}`}
                    >
                      {isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add ban form */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <p className="mb-3 text-sm font-medium text-gray-700 flex items-center gap-1.5">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Ban an IP
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="ban-ip" className="text-xs">IP address</Label>
            <Input
              id="ban-ip"
              className="mt-1 h-8 font-mono text-sm"
              placeholder="1.2.3.4"
              value={banIp}
              onChange={(e) => setBanIp(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ban-expiry" className="text-xs">Expires (ISO date)</Label>
            <Input
              id="ban-expiry"
              className="mt-1 h-8 text-sm"
              placeholder="2026-12-31"
              value={banExpiry}
              onChange={(e) => setBanExpiry(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ban-reason" className="text-xs">Reason</Label>
            <Input
              id="ban-reason"
              className="mt-1 h-8 text-sm"
              placeholder="Abuse"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
            />
          </div>
        </div>
        <Button
          size="sm"
          className="mt-3"
          disabled={!banIp.trim() || isPending}
          onClick={() =>
            act(() =>
              postBan({ action: 'ban', ip: banIp.trim(), expiresAt: banExpiry, reason: banReason }),
            )
          }
        >
          {isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
          Ban IP
        </Button>
      </div>
    </div>
  )
}