'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

interface UserDetail {
  id: string
  email: string
  role: 'parent' | 'admin'
  status: 'active' | 'suspended' | 'pending_deletion'
  dailyQuota: number
  monthlyQuota: number
  analyzeCredits: number
  storyCredits: number
  illustrationCredits: number
  createdAt: string
  lastLoginAt: string | null
  usedToday: number
  usedMonth: number
  totalAnalyses: number
}

interface UserDrawerProps {
  user: UserDetail
  isLastAdmin: boolean
  onClose: () => void
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  suspended: 'bg-red-100 text-red-800',
  pending_deletion: 'bg-amber-100 text-amber-800',
}

async function patchUser(userId: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json() as { error?: string }
  if (!res.ok) throw new Error(data.error ?? 'Request failed')
  return data
}

export function UserDrawer({ user, isLastAdmin, onClose }: UserDrawerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [dailyQuota, setDailyQuota] = useState(String(user.dailyQuota))
  const [monthlyQuota, setMonthlyQuota] = useState(String(user.monthlyQuota))
  const [reason, setReason] = useState('')

  function act(fn: () => Promise<unknown>) {
    startTransition(async () => {
      setError(null)
      setSuccess(null)
      try {
        await fn()
        setSuccess('Done.')
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      }
    })
  }

  const isSuspended = user.status === 'suspended'
  const isPendingDeletion = user.status === 'pending_deletion'

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-gray-200 bg-white shadow-xl"
      role="dialog"
      aria-modal="true"
      aria-label={`User detail: ${user.email}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
        <div>
          <p className="font-semibold text-gray-900">{user.email}</p>
          <div className="mt-0.5 flex items-center gap-2">
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                STATUS_BADGE[user.status] ?? 'bg-gray-100 text-gray-800'
              }`}
            >
              {user.status.replace('_', ' ')}
            </span>
            <span className="text-xs text-gray-400 capitalize">{user.role}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          aria-label="Close user detail"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-6 px-5 py-4">
        {/* Status messages */}
        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700" role="status">
            {success}
          </p>
        )}

        {/* Usage stats */}
        <section aria-labelledby="drawer-usage-heading">
          <h3 id="drawer-usage-heading" className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Usage
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">
              <p className="font-bold text-gray-900">{user.usedToday}</p>
              <p className="text-xs text-gray-400">Today</p>
            </div>
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">
              <p className="font-bold text-gray-900">{user.usedMonth}</p>
              <p className="text-xs text-gray-400">This month</p>
            </div>
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-2">
              <p className="font-bold text-gray-900">{user.totalAnalyses}</p>
              <p className="text-xs text-gray-400">Total</p>
            </div>
          </div>
        </section>

        <Separator />

        {/* Quota editor */}
        <section aria-labelledby="drawer-quota-heading">
          <h3 id="drawer-quota-heading" className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Quotas
          </h3>
          <div className="space-y-3">
            <div>
              <Label htmlFor="daily-quota" className="text-xs">Daily quota</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  id="daily-quota"
                  type="number"
                  min={0}
                  max={9999}
                  value={dailyQuota}
                  onChange={(e) => setDailyQuota(e.target.value)}
                  className="h-8 text-sm"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    act(() =>
                      patchUser(user.id, { action: 'update_quota', dailyQuota: parseInt(dailyQuota, 10) }),
                    )
                  }
                >
                  Save
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="monthly-quota" className="text-xs">Monthly quota</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  id="monthly-quota"
                  type="number"
                  min={0}
                  max={99999}
                  value={monthlyQuota}
                  onChange={(e) => setMonthlyQuota(e.target.value)}
                  className="h-8 text-sm"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    act(() =>
                      patchUser(user.id, { action: 'update_quota', monthlyQuota: parseInt(monthlyQuota, 10) }),
                    )
                  }
                >
                  Save
                </Button>
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* Reason field (shared) */}
        <div>
          <Label htmlFor="reason-field" className="text-xs text-gray-500">
            Reason (optional, recorded in audit log)
          </Label>
          <Input
            id="reason-field"
            placeholder="e.g. Policy violation"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1 h-8 text-sm"
          />
        </div>

        {/* Account actions */}
        <section aria-labelledby="drawer-actions-heading">
          <h3 id="drawer-actions-heading" className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Account actions
          </h3>
          <div className="flex flex-wrap gap-2">
            {isSuspended ? (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => act(() => patchUser(user.id, { action: 'reactivate', reason }))}
              >
                Reactivate
              </Button>
            ) : (
              <Button
                size="sm"
                variant="destructive"
                disabled={isPending}
                onClick={() => act(() => patchUser(user.id, { action: 'suspend', reason }))}
              >
                Suspend
              </Button>
            )}

            {isPendingDeletion ? (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => act(() => patchUser(user.id, { action: 'cancel_deletion' }))}
              >
                Cancel deletion
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                disabled={isPending}
                onClick={() =>
                  act(() => patchUser(user.id, { action: 'initiate_deletion', reason }))
                }
              >
                Initiate deletion
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => act(() => patchUser(user.id, { action: 'reset_email_verification' }))}
            >
              Force re-verify email
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => act(() => patchUser(user.id, { action: 'send_password_reset' }))}
            >
              Send password reset
            </Button>
          </div>
        </section>

        <Separator />

        {/* Role management */}
        <section aria-labelledby="drawer-role-heading">
          <h3 id="drawer-role-heading" className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Role
          </h3>
          {user.role === 'parent' ? (
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() =>
                act(() => patchUser(user.id, { action: 'promote_admin', reason }))
              }
            >
              Promote to admin
            </Button>
          ) : (
            <div className="space-y-2">
              {isLastAdmin ? (
                <p className="text-xs text-red-600">Cannot demote the last admin.</p>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50"
                  disabled={isPending}
                  onClick={() =>
                    act(() => patchUser(user.id, { action: 'demote_admin', reason }))
                  }
                >
                  Demote to parent
                </Button>
              )}
            </div>
          )}
        </section>

        <Separator />

        {/* Credit management */}
        <CreditGrantSection user={user} isPending={isPending} act={act} />

        {/* Audit log link */}
        <a
          href={`/admin/audit-logs?userId=${user.id}`}
          className="text-xs text-blue-600 underline hover:text-blue-800"
        >
          View audit log for this user →
        </a>
      </div>

      {isPending && (
        <div className="flex items-center justify-center border-t border-gray-100 bg-gray-50 px-5 py-3">
          <Loader2 className="h-4 w-4 animate-spin text-gray-400" aria-label="Processing…" />
        </div>
      )}
    </div>
  )
}

// ─── Credit grant section ─────────────────────────────────────────────────────

type CreditService = 'analyze' | 'story' | 'illustration'

const SERVICES: { id: CreditService; label: string; emoji: string; balanceKey: keyof UserDetail }[] = [
  { id: 'analyze',      label: 'Analyse',       emoji: '⚡', balanceKey: 'analyzeCredits' },
  { id: 'story',        label: 'Story',          emoji: '📖', balanceKey: 'storyCredits' },
  { id: 'illustration', label: 'Bring to Life',  emoji: '✨', balanceKey: 'illustrationCredits' },
]

async function postCreditGrant(
  userId: string,
  service: CreditService,
  amount: number,
  note: string,
) {
  const csrf = document.cookie.split(';').find((c) => c.trim().startsWith('__csrf='))?.split('=')[1] ?? ''
  const res = await fetch(`/api/admin/users/${userId}/credits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
    body: JSON.stringify({ service, amount, note: note || undefined }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(data.error ?? 'Failed to grant credits')
  }
  return res.json() as Promise<{ newBalance: number }>
}

function CreditGrantSection({
  user,
  isPending,
  act,
}: {
  user: UserDetail
  isPending: boolean
  act: (fn: () => Promise<unknown>) => void
}) {
  const [amounts, setAmounts] = useState<Record<CreditService, string>>({ analyze: '5', story: '5', illustration: '5' })
  const [note, setNote] = useState('')

  if (user.role === 'admin') {
    return (
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">AI Credits</h3>
        <p className="text-xs text-gray-500">Admin users have unlimited access — credits don&apos;t apply.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="drawer-credits-heading">
      <h3 id="drawer-credits-heading" className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        AI Credits
      </h3>
      <div className="space-y-3">
        {SERVICES.map((svc) => {
          const balance = user[svc.balanceKey] as number
          return (
            <div key={svc.id} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5">
              <span className="text-lg">{svc.emoji}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">{svc.label}</p>
                <p className="text-xs text-gray-500">
                  Balance: <span className={balance === 0 ? 'font-semibold text-red-600' : 'font-semibold text-emerald-700'}>{balance}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={amounts[svc.id]}
                  onChange={(e) => setAmounts((a) => ({ ...a, [svc.id]: e.target.value }))}
                  className="h-8 w-16 text-center text-sm"
                  disabled={isPending}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    act(() =>
                      postCreditGrant(user.id, svc.id, parseInt(amounts[svc.id], 10) || 1, note),
                    )
                  }
                >
                  Grant
                </Button>
              </div>
            </div>
          )
        })}
        <div>
          <Label htmlFor="credit-note" className="mb-1 block text-xs text-gray-500">Note (optional)</Label>
          <Input
            id="credit-note"
            placeholder="e.g. Welcome bonus"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-8 text-sm"
            disabled={isPending}
          />
        </div>
        <p className="text-[11px] text-gray-400">Max {50} credits per grant. Changes take effect immediately.</p>
      </div>
    </section>
  )
}