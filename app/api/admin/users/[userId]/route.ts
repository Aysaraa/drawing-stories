import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, authErrorToStatus, AuthError } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { eq, count } from 'drizzle-orm'
import { writeAuditLog, extractRequestMeta } from '@/lib/admin/audit'

type RouteContext = { params: Promise<{ userId: string }> }

const ALLOWED_ACTIONS = new Set([
  'update_quota',
  'suspend',
  'reactivate',
  'initiate_deletion',
  'cancel_deletion',
  'reset_email_verification',
  'send_password_reset',
  'promote_admin',
  'demote_admin',
])

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  return withCsrf(req, async () => {
  try {
    const admin = await requireAdmin()

    const { userId } = await params
    const body = await req.json() as Record<string, unknown>
    const action = body.action as string | undefined
    const reason = typeof body.reason === 'string' ? body.reason : undefined

    if (!action || !ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const target = await db.query.users.findFirst({ where: eq(users.id, userId) })
    if (!target) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const { ip, userAgent } = extractRequestMeta(req)

    const baseAudit = {
      actorUserId: admin.id!,
      targetType: 'user',
      targetId: userId,
      ip,
      userAgent,
    }

    if (action === 'update_quota') {
      const dailyQuota = typeof body.dailyQuota === 'number' ? body.dailyQuota : undefined
      const monthlyQuota = typeof body.monthlyQuota === 'number' ? body.monthlyQuota : undefined

      if (dailyQuota !== undefined && (dailyQuota < 0 || dailyQuota > 9999)) {
        return NextResponse.json({ error: 'Daily quota must be 0–9999' }, { status: 400 })
      }
      if (monthlyQuota !== undefined && (monthlyQuota < 0 || monthlyQuota > 99999)) {
        return NextResponse.json({ error: 'Monthly quota must be 0–99999' }, { status: 400 })
      }

      const patch: Partial<typeof target> = {}
      if (dailyQuota !== undefined) patch.dailyQuota = dailyQuota
      if (monthlyQuota !== undefined) patch.monthlyQuota = monthlyQuota

      await db.update(users).set(patch).where(eq(users.id, userId))
      await writeAuditLog({
        ...baseAudit,
        action: 'user.quota_updated',
        metadata: { before: { dailyQuota: target.dailyQuota, monthlyQuota: target.monthlyQuota }, after: patch, reason },
      })
      return NextResponse.json({ ok: true })
    }

    if (action === 'suspend') {
      await db.update(users).set({ status: 'suspended' }).where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.suspended', metadata: { reason } })
      return NextResponse.json({ ok: true })
    }

    if (action === 'reactivate') {
      await db.update(users).set({ status: 'active' }).where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.reactivated', metadata: { reason } })
      return NextResponse.json({ ok: true })
    }

    if (action === 'initiate_deletion') {
      const deletionAt = new Date()
      deletionAt.setDate(deletionAt.getDate() + 7)
      await db
        .update(users)
        .set({ status: 'pending_deletion', pendingDeletionAt: deletionAt.toISOString() })
        .where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.deletion_initiated', metadata: { reason, scheduledFor: deletionAt.toISOString() } })
      return NextResponse.json({ ok: true })
    }

    if (action === 'cancel_deletion') {
      await db.update(users).set({ status: 'active', pendingDeletionAt: null }).where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.deletion_cancelled', metadata: { reason } })
      return NextResponse.json({ ok: true })
    }

    if (action === 'reset_email_verification') {
      await db.update(users).set({ emailVerified: null }).where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.email_verification_reset', metadata: {} })
      return NextResponse.json({ ok: true })
    }

    if (action === 'send_password_reset') {
      // Placeholder — real implementation would queue a reset email
      await writeAuditLog({ ...baseAudit, action: 'user.password_reset_sent', metadata: {} })
      return NextResponse.json({ ok: true })
    }

    if (action === 'promote_admin') {
      await db.update(users).set({ role: 'admin' }).where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.role_promoted', metadata: { reason } })
      return NextResponse.json({ ok: true })
    }

    if (action === 'demote_admin') {
      // Prevent demoting the last admin
      const adminCount = await db
        .select({ n: count() })
        .from(users)
        .where(eq(users.role, 'admin'))
        .then((r) => r[0]?.n ?? 0)

      if (adminCount <= 1) {
        return NextResponse.json({ error: 'Cannot demote the last admin' }, { status: 409 })
      }

      await db.update(users).set({ role: 'parent' }).where(eq(users.id, userId))
      await writeAuditLog({ ...baseAudit, action: 'user.role_demoted', metadata: { reason } })
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Unhandled action' }, { status: 400 })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  })
}