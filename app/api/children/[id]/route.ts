import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { children, drawings } from '@/lib/db/schema'
import { encrypt, decrypt } from '@/lib/crypto/encryption'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { updateChildSchema } from '@/lib/validation/children'
import { logger } from '@/lib/logger'
import { and, eq } from 'drizzle-orm'

type RouteContext = { params: Promise<{ id: string }> }

// GET /api/children/[id]
export async function GET(
  _req: NextRequest,
  { params }: RouteContext,
): Promise<NextResponse> {
  try {
    const { id } = await params
    const user = await requireUser()

    const row = await db.query.children.findFirst({
      where: and(eq(children.id, id), eq(children.parentUserId, user.id!)),
    })

    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({
      id: row.id,
      displayName: decrypt(row.displayNameEncrypted),
      birthYear: parseInt(decrypt(row.birthYearEncrypted), 10),
      genderHint: row.genderHint,
      notes: row.notesEncrypted ? decrypt(row.notesEncrypted) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    logger.error({ err }, 'GET /api/children/[id] failed')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/children/[id]
export async function PATCH(
  req: NextRequest,
  { params }: RouteContext,
): Promise<NextResponse> {
  return withCsrf(req, async () => {
    try {
      const { id } = await params
      const user = await requireUser()

      // Confirm ownership
      const existing = await db.query.children.findFirst({
        where: and(eq(children.id, id), eq(children.parentUserId, user.id!)),
      })
      if (!existing) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }

      const body = await req.json()
      const parsed = updateChildSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
          { status: 400 },
        )
      }

      const updates: Record<string, string | null> = {
        updatedAt: new Date().toISOString(),
      }

      const { displayName, birthYear, genderHint, notes } = parsed.data
      if (displayName !== undefined) updates.displayNameEncrypted = encrypt(displayName)
      if (birthYear !== undefined) updates.birthYearEncrypted = encrypt(String(birthYear))
      if (genderHint !== undefined) updates.genderHint = genderHint ?? null
      if (notes !== undefined) updates.notesEncrypted = notes ? encrypt(notes) : null

      await db.update(children).set(updates).where(eq(children.id, id))

      logger.info({ childId: id }, 'Child profile updated')
      return NextResponse.json({ success: true })
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      logger.error({ err }, 'PATCH /api/children/[id] failed')
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}

// DELETE /api/children/[id]
export async function DELETE(
  req: NextRequest,
  { params }: RouteContext,
): Promise<NextResponse> {
  return withCsrf(req, async () => {
    try {
      const { id } = await params
      const user = await requireUser()

      // Confirm ownership before deleting (ON DELETE CASCADE handles drawings)
      const existing = await db.query.children.findFirst({
        where: and(eq(children.id, id), eq(children.parentUserId, user.id!)),
      })
      if (!existing) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }

      // Fetch drawing storage paths so we can clean up files after DB delete
      const drawingRows = await db
        .select({ storagePath: drawings.storagePath, thumbnailPath: drawings.thumbnailPath })
        .from(drawings)
        .where(eq(drawings.childId, id))

      await db.delete(children).where(eq(children.id, id))

      // Best-effort file cleanup — log failures but don't fail the response
      const { localDrawingStorage } = await import('@/lib/storage/local')
      await Promise.allSettled(
        drawingRows.flatMap((d) => [
          localDrawingStorage.delete(d.storagePath),
          localDrawingStorage.delete(d.thumbnailPath),
        ]),
      )

      logger.info({ childId: id }, 'Child profile deleted')
      return NextResponse.json({ success: true })
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      logger.error({ err }, 'DELETE /api/children/[id] failed')
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}