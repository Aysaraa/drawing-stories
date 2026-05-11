import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/auth/permissions'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { createVerificationToken } from '@/lib/auth/tokens'
import { sendEmail } from '@/lib/email/index'
import { verificationEmailTemplate } from '@/lib/email/templates/verification'
import { checkIpRateLimit, getClientIp, logViolation } from '@/lib/rate-limit/ip'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { eq } from 'drizzle-orm'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  const rateLimit = checkIpRateLimit(ip, {
    limit: 3,
    windowMs: 60 * 60 * 1000,
    endpoint: 'auth.resend-verification',
  })
  if (!rateLimit.allowed) {
    logViolation(ip, 'auth.resend-verification')
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 },
    )
  }

  try {
    const sessionUser = await requireUser()

    // Fetch full user to check emailVerified
    const [user] = await db
      .select({ id: users.id, email: users.email, name: users.name, emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.id, sessionUser.id!))
      .limit(1)

    if (!user) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    if (user.emailVerified) {
      return NextResponse.json(
        { error: 'Your email is already verified' },
        { status: 400 },
      )
    }

    const token = await createVerificationToken(user.email)
    const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`
    const template = verificationEmailTemplate({
      name: user.name ?? 'there',
      verifyUrl,
    })

    await sendEmail({ to: user.email, ...template })
    logger.info({ userId: user.id }, 'Verification email resent')

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    logger.error({ err }, 'Failed to resend verification email')
    return NextResponse.json({ error: 'Failed to send email. Please try again.' }, { status: 500 })
  }
}
