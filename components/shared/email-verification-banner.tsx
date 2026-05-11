'use client'

import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export function EmailVerificationBanner() {
  const [sending, setSending] = useState(false)

  async function resendVerification() {
    setSending(true)
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
      })

      if (res.status === 429) {
        toast.error('Too many requests. Please try again later.')
        return
      }

      if (res.ok) {
        toast.success(
          'Verification email sent! Please check your inbox (and spam folder).',
        )
      } else {
        const data = (await res.json()) as { error?: string }
        toast.error(data.error ?? 'Failed to send email. Please try again.')
      }
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      className="flex items-center gap-3 border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-900"
      role="alert"
      aria-live="polite"
    >
      <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
      <p className="flex-1 text-sm font-medium">
        Please verify your email address to unlock all features.
      </p>
      <Button
        size="sm"
        variant="outline"
        className="shrink-0 border-amber-400 bg-amber-100 text-amber-900 hover:bg-amber-200"
        onClick={resendVerification}
        disabled={sending}
        aria-label="Resend verification email"
      >
        {sending ? 'Sending…' : 'Resend email'}
      </Button>
    </div>
  )
}
