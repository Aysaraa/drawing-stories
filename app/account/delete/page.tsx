'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const CONFIRM_PHRASE = 'DELETE MY ACCOUNT'

export default function DeleteAccountPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmInput, setConfirmInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleDelete() {
    startTransition(async () => {
      setError(null)
      try {
        const res = await fetch('/api/account/delete', { method: 'POST' })
        const data = await res.json() as { error?: string }
        if (!res.ok) throw new Error(data.error ?? 'Deletion failed')
        // Redirect to login — session will have been cleared
        router.push('/login?message=account_deleted')
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      }
    })
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-16">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 flex-shrink-0 text-red-500" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">Delete your account</h1>
              <p className="mt-1 text-sm text-gray-600">
                This will begin a 7-day deletion process. You can cancel during this period by logging back in.
              </p>
            </div>
          </div>

          <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="font-medium">What will be deleted after 7 days:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-red-700">
              <li>Your account and profile</li>
              <li>All child profiles</li>
              <li>All drawings, analyses, and stories</li>
              <li>All usage history</li>
            </ul>
            <p className="mt-2 text-xs">
              Audit log entries are anonymised but not deleted (legal obligation).
            </p>
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="mb-6 space-y-2">
            <Label htmlFor="confirm-input" className="text-sm font-medium">
              Type <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">{CONFIRM_PHRASE}</code> to confirm
            </Label>
            <Input
              id="confirm-input"
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder={CONFIRM_PHRASE}
              aria-describedby="confirm-hint"
              disabled={isPending}
            />
            <p id="confirm-hint" className="text-xs text-gray-400">
              This action starts a 7-day countdown that cannot be stopped once the period ends.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              variant="destructive"
              disabled={confirmInput !== CONFIRM_PHRASE || isPending}
              onClick={handleDelete}
              className="w-full"
            >
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              Begin account deletion
            </Button>
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => router.back()}
              className="w-full"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}