import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, authErrorToStatus, AuthError } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { systemConfig } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { writeAuditLog, extractRequestMeta } from '@/lib/admin/audit'

export async function PATCH(req: NextRequest) {
  return withCsrf(req, async () => {
  try {
    const admin = await requireAdmin()

    const body = await req.json() as { key?: string; value?: string }
    const { key, value } = body

    if (!key || typeof key !== 'string' || value === undefined || typeof value !== 'string') {
      return NextResponse.json({ error: 'key and value are required' }, { status: 400 })
    }

    const existing = await db.query.systemConfig.findFirst({
      where: eq(systemConfig.key, key),
    })

    if (!existing) {
      return NextResponse.json({ error: 'Config key not found' }, { status: 404 })
    }

    const { ip, userAgent } = extractRequestMeta(req)
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ')

    await db
      .update(systemConfig)
      .set({ value, updatedBy: admin.id!, updatedAt: now })
      .where(eq(systemConfig.key, key))

    await writeAuditLog({
      actorUserId: admin.id!,
      action: 'system_config.updated',
      targetType: 'system_config',
      targetId: key,
      metadata: { before: existing.value, after: value },
      ip,
      userAgent,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  })
}