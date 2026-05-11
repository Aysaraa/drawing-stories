import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { hashPassword } from '@/lib/crypto/hashing'
import { registerSchema } from '@/lib/validation/auth'
import {
  checkIpRateLimit,
  getClientIp,
  logViolation,
  AUTH_LIMITS,
} from '@/lib/rate-limit/ip'
import {
  createVerificationToken,
} from '@/lib/auth/tokens'
import { sendEmail } from '@/lib/email/index'
import { verificationEmailTemplate } from '@/lib/email/templates/verification'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'
import crypto from 'node:crypto'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  // ── Rate limit ─────────────────────────────────────────────────────────────
  const rateLimit = checkIpRateLimit(ip, AUTH_LIMITS.register)
  if (!rateLimit.allowed) {
    logViolation(ip, AUTH_LIMITS.register.endpoint)
    return NextResponse.json(
      { error: 'Too many registration attempts. Please try again later.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rateLimit.retryAfter) },
      },
    )
  }

  // ── Parse and validate ─────────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.flatten().fieldErrors },
      { status: 422 },
    )
  }

  const { email, password, name } = parsed.data

  // ── Check for existing user ────────────────────────────────────────────────
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (existing) {
    // Don't reveal whether the email is registered — return success either way
    // (prevents email enumeration). Still send a "you already have an account" email
    // in a real production deployment.
    return NextResponse.json({ success: true }, { status: 201 })
  }

  // ── Check signup enabled ───────────────────────────────────────────────────
  // (system_config check added in Phase 7 — for now always allow)

  // ── Create user ────────────────────────────────────────────────────────────
  const passwordHash = await hashPassword(password)
  const userId = crypto.randomUUID()

  try {
    await db.insert(users).values({
      id: userId,
      email,
      passwordHash,
      name,
      role: 'parent',
      status: 'active',
      emailVerified: new Date(),
      dailyQuota: 20,
      monthlyQuota: 200,
    })
  } catch (err) {
    logger.error({ err }, 'Failed to create user')
    return NextResponse.json(
      { error: 'Registration failed. Please try again.' },
      { status: 500 },
    )
  }

  // ── Send verification email ────────────────────────────────────────────────
  try {
    const token = await createVerificationToken(email)
    const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`
    const template = verificationEmailTemplate({ name, verifyUrl })

    await sendEmail({ to: email, ...template })
  } catch (err) {
    // Non-fatal — user can request a new verification email
    logger.error({ userId, err }, 'Failed to send verification email')
  }

  logger.info({ userId }, 'New user registered')

  return NextResponse.json({ success: true }, { status: 201 })
}
