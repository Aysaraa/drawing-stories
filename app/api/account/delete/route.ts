import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { users, auditLogs } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { signOut } from '@/auth'

/**
 * POST /api/account/delete
 *
 * Soft-deletes the authenticated user's account:
 * 1. Sets status = 'pending_deletion', pendingDeletionAt = now + 7 days
 * 2. Writes an audit log entry
 * 3. Signs the user out (session destroyed)
 *
 * The actual hard-delete runs via scripts/purge-deleted.ts (daily cron).
 * Users can cancel by logging back in (they'll see a cancellation banner).
 */
export async function POST(req: NextRequest) {
  return withCsrf(req, async () => {
  try {
    const user = await requireUser()
    const userId = user.id!

    const deletionAt = new Date()
    deletionAt.setDate(deletionAt.getDate() + 7)

    await db
      .update(users)
      .set({
        status: 'pending_deletion',
        pendingDeletionAt: deletionAt.toISOString(),
      })
      .where(eq(users.id, userId))

    await db.insert(auditLogs).values({
      id: randomUUID(),
      actorUserId: userId,
      action: 'user.deletion_initiated',
      targetType: 'user',
      targetId: userId,
      metadata: { scheduledFor: deletionAt.toISOString(), selfInitiated: true },
      ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
      userAgent: req.headers.get('user-agent') ?? null,
    })

    // Sign out the user immediately
    await signOut({ redirect: false })

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  })
}