import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { grantCredits, getCreditBalances, MAX_CREDITS_PER_GRANT } from '@/lib/credits/service'
import type { CreditService } from '@/lib/credits/service'
import { logger } from '@/lib/logger'

const bodySchema = z.object({
  service: z.enum(['analyze', 'story', 'illustration']),
  amount: z
    .number()
    .int()
    .min(1, 'Amount must be at least 1')
    .max(MAX_CREDITS_PER_GRANT, `Amount cannot exceed ${MAX_CREDITS_PER_GRANT} per grant`),
  note: z.string().max(200).optional(),
})

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId: targetUserId } = await params
  const admin = await requireAdmin()

  return withCsrf(req, async () => {
    let body: unknown
    try { body = await req.json() } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      )
    }

    const { service, amount, note } = parsed.data

    const result = await grantCredits(admin.id!, targetUserId, service as CreditService, amount, note)

    if (!result.success) {
      const msg =
        result.reason === 'exceeds_max_per_grant' ? `Amount exceeds the maximum of ${MAX_CREDITS_PER_GRANT} per grant` :
        result.reason === 'user_not_found'         ? 'User not found' :
        'Invalid amount'
      return NextResponse.json({ error: msg }, { status: 400 })
    }

    logger.info({ adminId: '[Redacted]', targetUserId: '[Redacted]', service, amount }, 'Admin granted credits')
    return NextResponse.json({ success: true, service, amount, newBalance: result.newBalance })
  })
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId: targetUserId } = await params
  await requireAdmin()

  const balances = await getCreditBalances(targetUserId)
  if (!balances) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  return NextResponse.json(balances)
}