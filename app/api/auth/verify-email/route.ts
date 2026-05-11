import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { verifyEmailToken } from '@/lib/auth/tokens'
import { checkIpRateLimit, getClientIp, logViolation } from '@/lib/rate-limit/ip'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const verifySchema = z.object({
  token: z.string().min(1),
  email: z.string().email().toLowerCase(),
})

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)

  const rateLimit = checkIpRateLimit(ip, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
    endpoint: 'auth.verify-email',
  })
  if (!rateLimit.allowed) {
    logViolation(ip, 'auth.verify-email')
    return NextResponse.json(
      { error: 'Too many attempts. Please try again later.' },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = verifySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid verification link' }, { status: 400 })
  }

  const { token, email } = parsed.data

  const valid = await verifyEmailToken(email, token)
  if (!valid) {
    return NextResponse.json(
      {
        error:
          'This verification link is invalid or has expired. Please request a new one.',
      },
      { status: 400 },
    )
  }

  // Mark email as verified
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (!user) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 })
  }

  await db
    .update(users)
    .set({
      emailVerified: new Date(),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, user.id))

  logger.info({ userId: user.id }, 'Email verified')

  return NextResponse.json({ success: true })
}
