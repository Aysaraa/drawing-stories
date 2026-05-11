import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { forgotPasswordSchema } from '@/lib/validation/auth'
import { checkIpRateLimit, getClientIp, logViolation } from '@/lib/rate-limit/ip'
import { createPasswordResetToken } from '@/lib/auth/tokens'
import { sendEmail } from '@/lib/email/index'
import { passwordResetEmailTemplate } from '@/lib/email/templates/verification'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'
import { LRUCache } from 'lru-cache'

// Per-email rate limit: 3 requests per hour
const emailRateLimitCache = new LRUCache<string, number[]>({
  max: 5000,
  ttl: 60 * 60 * 1000,
})

function checkEmailRateLimit(email: string): boolean {
  const now = Date.now()
  const windowMs = 60 * 60 * 1000
  const limit = 3
  const timestamps = emailRateLimitCache.get(email) ?? []
  const recent = timestamps.filter((t) => now - t < windowMs)
  if (recent.length >= limit) return false
  recent.push(now)
  emailRateLimitCache.set(email, recent)
  return true
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  // ── IP rate limit ──────────────────────────────────────────────────────────
  const ipLimit = checkIpRateLimit(ip, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
    endpoint: 'auth.forgot-password',
  })
  if (!ipLimit.allowed) {
    logViolation(ip, 'auth.forgot-password')
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfter) } },
    )
  }

  // ── Validate ───────────────────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = forgotPasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 422 })
  }

  const { email } = parsed.data

  // ── Per-email rate limit ───────────────────────────────────────────────────
  if (!checkEmailRateLimit(email)) {
    // Don't reveal the limit — same response as success
    return NextResponse.json({ success: true })
  }

  // ── Look up user (always return success to prevent email enumeration) ──────
  const [user] = await db
    .select({ id: users.id, name: users.name, status: users.status })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (!user || user.status === 'suspended') {
    // Do not reveal whether account exists
    return NextResponse.json({ success: true })
  }

  // ── Create token and send email ────────────────────────────────────────────
  try {
    const token = await createPasswordResetToken(email)
    const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`
    const template = passwordResetEmailTemplate({
      name: user.name ?? 'there',
      resetUrl,
    })

    await sendEmail({ to: email, ...template })
    logger.info({ userId: user.id }, 'Password reset email sent')
  } catch (err) {
    logger.error({ err }, 'Failed to send password reset email')
    // Still return success to avoid leaking information
  }

  return NextResponse.json({ success: true })
}
