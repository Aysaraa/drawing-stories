'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

const ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: 'Incorrect email or password.',
  ACCOUNT_LOCKED:
    'Your account has been temporarily locked due to too many failed login attempts. Please try again in 1 hour, or reset your password.',
  ACCOUNT_SUSPENDED:
    'Your account has been suspended. Please contact support.',
  default: 'Something went wrong. Please try again.',
}

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // Admin users always land on /parent after login — they can navigate to /admin manually.
  const rawCallback = searchParams.get('callbackUrl') ?? '/parent'
  const callbackUrl = rawCallback.startsWith('/admin') ? '/parent' : rawCallback
  const urlError = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(
    // eslint-disable-next-line security/detect-object-injection
    urlError ? (ERROR_MESSAGES[urlError] ?? ERROR_MESSAGES.default) : null,
  )
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setServerError(null)

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {}
      for (const [key, msgs] of Object.entries(parsed.error.flatten().fieldErrors)) {
        // eslint-disable-next-line security/detect-object-injection
        if (msgs?.[0]) fieldErrors[key] = msgs[0]
      }
      setErrors(fieldErrors)
      return
    }

    setLoading(true)
    try {
      const result = await signIn('credentials', {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      })

      if (result?.error) {
        const msg = ERROR_MESSAGES[result.error] ?? ERROR_MESSAGES.CredentialsSignin
        setServerError(msg)
        return
      }

      router.push(callbackUrl)
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleSignIn() {
    await signIn('google', { callbackUrl })
  }

  return (
    <div className="flex min-h-screen">
      {/* Left decorative panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gray-900 p-12 lg:flex lg:w-[480px]">
        {/* Background blobs */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true"
          style={{ background: 'radial-gradient(circle at 20% 30%, rgba(251,191,36,0.18) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(244,114,182,0.14) 0%, transparent 50%)' }} />
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]" aria-hidden="true"
          style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

        {/* Logo */}
        <Link href="/" className="relative flex items-center gap-2.5" aria-label="Drawing Stories home">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lg backdrop-blur-sm">
            <span aria-hidden="true">🎨</span>
          </div>
          <span className="text-[15px] font-bold text-white" style={{ fontFamily: 'var(--font-sans)' }}>
            Drawing Stories
          </span>
        </Link>

        {/* Quote */}
        <div className="relative">
          <blockquote className="mb-6">
            <p className="text-2xl font-medium leading-snug text-white">
              &ldquo;Every drawing<br />tells a story.&rdquo;
            </p>
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {['🧒','👦','👧'].map((e, i) => (
                <div key={i} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-900 bg-amber-50 text-sm shadow-sm">
                  {e}
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-400">Trusted by families worldwide</p>
          </div>
        </div>
      </div>

      {/* Right: form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-[#FAFAF8] px-6 py-12">
        {/* Mobile logo */}
        <Link href="/" className="mb-10 flex items-center gap-2 lg:hidden" aria-label="Drawing Stories home">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-900 text-sm">
            <span aria-hidden="true">🎨</span>
          </div>
          <span className="text-[15px] font-bold text-gray-900">Drawing Stories</span>
        </Link>

        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Welcome back</h1>
            <p className="mt-2 text-sm text-gray-500">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="font-semibold text-amber-600 hover:text-amber-500">
                Sign up free
              </Link>
            </p>
          </div>

          {serverError && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
              <span className="mt-0.5 flex-shrink-0 text-base" aria-hidden="true">⚠️</span>
              <p className="text-sm text-red-700">{serverError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`h-11 rounded-xl border-gray-200 bg-white px-4 shadow-sm transition-colors focus:border-amber-400 focus:ring-amber-400 ${errors.email ? 'border-red-300' : ''}`}
                aria-describedby={errors.email ? 'email-error' : undefined}
                aria-invalid={!!errors.email}
                placeholder="you@example.com"
              />
              {errors.email && (
                <p id="email-error" className="text-xs text-red-600" role="alert">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">Password</Label>
                <Link href="/forgot-password" className="text-xs font-medium text-amber-600 hover:text-amber-500">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`h-11 rounded-xl border-gray-200 bg-white px-4 shadow-sm transition-colors focus:border-amber-400 focus:ring-amber-400 ${errors.password ? 'border-red-300' : ''}`}
                aria-describedby={errors.password ? 'password-error' : undefined}
                aria-invalid={!!errors.password}
                placeholder="••••••••••"
              />
              {errors.password && (
                <p id="password-error" className="text-xs text-red-600" role="alert">{errors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-sm font-bold text-white shadow-md shadow-amber-200/60 transition-all hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400">
            By signing in you agree to our{' '}
            <Link href="/terms" className="underline underline-offset-2 hover:text-gray-600">Terms</Link>
            {' '}and{' '}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-gray-600">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  )
}