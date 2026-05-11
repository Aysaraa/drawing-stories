import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, authErrorToStatus, AuthError } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { analyses } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { writeAuditLog, extractRequestMeta } from '@/lib/admin/audit'

type RouteContext = { params: Promise<{ analysisId: string }> }

const ALLOWED_ACTIONS = new Set(['mark_reviewed', 'hide_report', 'escalate'])

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  return withCsrf(req, async () => {
  try {
    const admin = await requireAdmin()

    const { analysisId } = await params
    const body = await req.json() as { action?: string; reason?: string }
    const { action, reason } = body

    if (!action || !ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const analysis = await db.query.analyses.findFirst({
      where: eq(analyses.id, analysisId),
    })
    if (!analysis) {
      return NextResponse.json({ error: 'Analysis not found' }, { status: 404 })
    }

    const { ip, userAgent } = extractRequestMeta(req)
    const now = new Date().toISOString()

    if (action === 'mark_reviewed') {
      await db
        .update(analyses)
        .set({ reviewStatus: 'approved', reviewedBy: admin.id!, reviewedAt: now })
        .where(eq(analyses.id, analysisId))
      await writeAuditLog({
        actorUserId: admin.id!,
        action: 'content_review.marked_reviewed',
        targetType: 'analysis',
        targetId: analysisId,
        metadata: { reason },
        ip,
        userAgent,
      })
    }

    if (action === 'hide_report') {
      await db
        .update(analyses)
        .set({ reviewStatus: 'rejected', reviewedBy: admin.id!, reviewedAt: now })
        .where(eq(analyses.id, analysisId))
      await writeAuditLog({
        actorUserId: admin.id!,
        action: 'content_review.report_hidden',
        targetType: 'analysis',
        targetId: analysisId,
        metadata: { reason },
        ip,
        userAgent,
      })
    }

    if (action === 'escalate') {
      await writeAuditLog({
        actorUserId: admin.id!,
        action: 'content_review.escalated',
        targetType: 'analysis',
        targetId: analysisId,
        metadata: { reason },
        ip,
        userAgent,
      })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  })
}