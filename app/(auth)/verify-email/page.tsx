'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'

type Status = 'loading' | 'success' | 'error'

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const email = searchParams.get('email') ?? ''

  const hasParams = !!token && !!email
  const [status, setStatus] = useState<Status>(hasParams ? 'loading' : 'error')
  const [errorMsg, setErrorMsg] = useState<string | null>(
    hasParams ? null : 'This verification link is invalid. Please request a new one.',
  )

  useEffect(() => {
    if (!hasParams) return

    async function verify() {
      try {
        const res = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, email }),
        })

        const data = (await res.json()) as { error?: string }

        if (!res.ok) {
          setStatus('error')
          setErrorMsg(
            data.error ??
              'This link is invalid or has expired. Please request a new one.',
          )
          return
        }

        setStatus('success')
      } catch {
        setStatus('error')
        setErrorMsg('Something went wrong. Please try again.')
      }
    }

    verify()
  }, [token, email, hasParams])

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center space-y-4">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-gray-600">Verifying your email…</p>
        </div>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm ring-1 ring-gray-200 text-center space-y-4">
          <div className="text-5xl">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900">
            Email verified!
          </h1>
          <p className="text-gray-600">
            Your email address has been confirmed. You can now access all
            features.
          </p>
          <Link href="/parent">
            <Button className="w-full">Go to my dashboard</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-6">
        <Alert variant="destructive">
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
        <div className="flex gap-3">
          <Link href="/login" className="flex-1">
            <Button variant="outline" className="w-full">
              Sign in
            </Button>
          </Link>
          <Link href="/register" className="flex-1">
            <Button className="w-full">Create account</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
