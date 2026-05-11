'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { registerSchema } from '@/lib/validation/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'

export default function RegisterPage() {
  const router = useRouter()

  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    adultConfirmation: false,
    privacyConsent: false,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setServerError(null)

    const parsed = registerSchema.safeParse(form)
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
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })

      if (res.status === 429) {
        setServerError('Too many registration attempts. Please try again later.')
        return
      }

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        setServerError(data.error ?? 'Registration failed. Please try again.')
        return
      }

      setSuccess(true)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-6">
        <div className="w-full max-w-sm rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-sm">
          <div className="mb-4 text-5xl">✉️</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Check your email</h1>
          <p className="mb-1 text-sm text-gray-600">
            We&apos;ve sent a verification link to <strong>{form.email}</strong>.
          </p>
          <p className="mb-7 text-xs text-gray-400">The link expires in 24 hours.</p>
          <Button
            className="h-11 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 font-bold text-white shadow-md shadow-amber-200/60 hover:brightness-110"
            onClick={() => router.push('/login')}
          >
            Go to sign in
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      {/* Left decorative panel — same as login */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gray-900 p-12 lg:flex lg:w-[480px]">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true"
          style={{ background: 'radial-gradient(circle at 20% 30%, rgba(251,191,36,0.18) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(244,114,182,0.14) 0%, transparent 50%)' }} />
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]" aria-hidden="true"
          style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

        <Link href="/" className="relative flex items-center gap-2.5" aria-label="Drawing Stories home">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lg backdrop-blur-sm">
            <span aria-hidden="true">🎨</span>
          </div>
          <span className="text-[15px] font-bold text-white" style={{ fontFamily: 'var(--font-sans)' }}>
            Drawing Stories
          </span>
        </Link>

        <div className="relative">
          <blockquote className="mb-6">
            <p className="text-2xl font-medium leading-snug text-white">
              &ldquo;Every drawing<br />tells a story.&rdquo;
            </p>
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {['🧒', '👦', '👧'].map((e, i) => (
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
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create an account</h1>
            <p className="mt-2 text-sm text-gray-500">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-amber-600 hover:text-amber-500">
                Sign in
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
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm font-medium text-gray-700">Your name</Label>
              <Input
                id="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className={`h-11 rounded-xl border-gray-200 bg-white px-4 shadow-sm transition-colors focus:border-amber-400 focus:ring-amber-400 ${errors.name ? 'border-red-300' : ''}`}
                aria-describedby={errors.name ? 'name-error' : undefined}
                aria-invalid={!!errors.name}
                placeholder="Jane Smith"
              />
              {errors.name && <p id="name-error" className="text-xs text-red-600" role="alert">{errors.name}</p>}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-gray-700">Email address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={`h-11 rounded-xl border-gray-200 bg-white px-4 shadow-sm transition-colors focus:border-amber-400 focus:ring-amber-400 ${errors.email ? 'border-red-300' : ''}`}
                aria-describedby={errors.email ? 'email-error' : undefined}
                aria-invalid={!!errors.email}
                placeholder="you@example.com"
              />
              {errors.email && <p id="email-error" className="text-xs text-red-600" role="alert">{errors.email}</p>}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                className={`h-11 rounded-xl border-gray-200 bg-white px-4 shadow-sm transition-colors focus:border-amber-400 focus:ring-amber-400 ${errors.password ? 'border-red-300' : ''}`}
                aria-describedby="password-help password-error"
                aria-invalid={!!errors.password}
                placeholder="Min. 10 characters"
              />
              <p id="password-help" className="text-xs text-gray-400">
                At least 10 characters with one uppercase letter, one digit, and one special character.
              </p>
              {errors.password && <p id="password-error" className="text-xs text-red-600" role="alert">{errors.password}</p>}
            </div>

            {/* Confirm password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => setField('confirmPassword', e.target.value)}
                className={`h-11 rounded-xl border-gray-200 bg-white px-4 shadow-sm transition-colors focus:border-amber-400 focus:ring-amber-400 ${errors.confirmPassword ? 'border-red-300' : ''}`}
                aria-describedby={errors.confirmPassword ? 'confirm-error' : undefined}
                aria-invalid={!!errors.confirmPassword}
                placeholder="••••••••••"
              />
              {errors.confirmPassword && <p id="confirm-error" className="text-xs text-red-600" role="alert">{errors.confirmPassword}</p>}
            </div>

            {/* Consent checkboxes */}
            <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="adultConfirmation"
                  checked={form.adultConfirmation}
                  onCheckedChange={(checked: boolean | 'indeterminate') =>
                    setField('adultConfirmation', checked === true)
                  }
                  aria-describedby={errors.adultConfirmation ? 'adult-error' : undefined}
                  className="mt-0.5"
                />
                <div>
                  <Label htmlFor="adultConfirmation" className="cursor-pointer text-sm leading-5 text-gray-700">
                    I confirm that I am the parent or legal guardian of the child whose drawings will be uploaded, and that I am at least 18 years old.
                  </Label>
                  {errors.adultConfirmation && (
                    <p id="adult-error" className="mt-1 text-xs text-red-600" role="alert">{errors.adultConfirmation}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="privacyConsent"
                  checked={form.privacyConsent}
                  onCheckedChange={(checked) => setField('privacyConsent', checked === true)}
                  aria-describedby={errors.privacyConsent ? 'privacy-error' : undefined}
                  className="mt-0.5"
                />
                <div>
                  <Label htmlFor="privacyConsent" className="cursor-pointer text-sm leading-5 text-gray-700">
                    I have read and agree to the{' '}
                    <Link href="/privacy" className="text-amber-600 hover:underline" target="_blank">Privacy Policy</Link>
                    {' '}and{' '}
                    <Link href="/terms" className="text-amber-600 hover:underline" target="_blank">Terms of Service</Link>.
                  </Label>
                  {errors.privacyConsent && (
                    <p id="privacy-error" className="mt-1 text-xs text-red-600" role="alert">{errors.privacyConsent}</p>
                  )}
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-sm font-bold text-white shadow-md shadow-amber-200/60 transition-all hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400">
            By signing up you agree to our{' '}
            <Link href="/terms" className="underline underline-offset-2 hover:text-gray-600">Terms</Link>
            {' '}and{' '}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-gray-600">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  )
}