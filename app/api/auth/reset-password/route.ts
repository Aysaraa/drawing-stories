import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { hashPassword } from '@/lib/crypto/hashing'
import { resetPasswordSchema } from '@/lib/validation/auth'
import { verifyPasswordResetToken } from '@/lib/auth/tokens'
import { checkIpRateLimit, getClientIp, logViolation } from '@/lib/rate-limit/ip'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  // ── Rate limit ─────────────────────────────────────────────────────────────
  const rateLimit = checkIpRateLimit(ip, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
    endpoint: 'auth.reset-password',
  })
  if (!rateLimit.allowed) {
    logViolation(ip, 'auth.reset-password')
    return NextResponse.json(
      { error: 'Too many attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } },
    )
  }

  // ── Validate ───────────────────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = resetPasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.flatten().fieldErrors },
      { status: 422 },
    )
  }

  const { token, password } = parsed.data

  // Email must be in query string (set by the reset link)
  const email = req.nextUrl.searchParams.get('email')
  if (!email) {
    return NextResponse.json({ error: 'Missing email parameter' }, { status: 400 })
  }

  // ── Verify token ───────────────────────────────────────────────────────────
  const valid = await verifyPasswordResetToken(email.toLowerCase(), token)
  if (!valid) {
    return NextResponse.json(
      { error: 'This reset link is invalid or has expired. Please request a new one.' },
      { status: 400 },
    )
  }

  // ── Update password ────────────────────────────────────────────────────────
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1)

  if (!user) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 })
  }

  const passwordHash = await hashPassword(password)

  await db
    .update(users)
    .set({
      passwordHash,
      failedLoginAttempts: 0,
      lockedUntil: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, user.id))

  logger.info({ userId: user.id }, 'Password reset successful')

  return NextResponse.json({ success: true })
}
