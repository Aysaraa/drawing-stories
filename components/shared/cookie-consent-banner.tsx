'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'

const CONSENT_KEY = 'drawing-stories:cookie-consent'

type ConsentState = 'accepted' | 'declined' | null

export function CookieConsentBanner() {
  // Lazy initializer reads localStorage once on first render (client only).
  // We check typeof window to guard against SSR.
  const [consent, setConsent] = useState<ConsentState | 'loading'>(() => {
    if (typeof window === 'undefined') return 'loading'
    try {
      return (localStorage.getItem(CONSENT_KEY) as ConsentState) ?? null
    } catch {
      return null
    }
  })

  function accept() {
    try {
      localStorage.setItem(CONSENT_KEY, 'accepted')
    } catch { /* ok */ }
    setConsent('accepted')
  }

  function decline() {
    try {
      localStorage.setItem(CONSENT_KEY, 'declined')
    } catch { /* ok */ }
    setConsent('declined')
  }

  // Don't flash on load, and don't show after decision
  if (consent !== null) return null

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-2xl border border-gray-200 bg-white p-5 shadow-xl sm:left-auto sm:right-6 sm:w-full"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900">We use essential cookies</p>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            We only use cookies required for login and security. No tracking, no advertising. See our{' '}
            <Link href="/cookies" className="underline">Cookie Policy</Link>.
          </p>
        </div>
        <button
          onClick={decline}
          aria-label="Dismiss cookie notice"
          className="rounded-full p-1 text-gray-400 hover:bg-gray-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <Button size="sm" onClick={accept} className="rounded-full">
          Accept
        </Button>
        <Button size="sm" variant="ghost" onClick={decline} className="rounded-full text-gray-500">
          Decline
        </Button>
      </div>
    </div>
  )
}