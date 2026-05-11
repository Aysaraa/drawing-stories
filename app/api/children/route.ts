import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { children } from '@/lib/db/schema'
import { encrypt, decrypt } from '@/lib/crypto/encryption'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { createChildSchema } from '@/lib/validation/children'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

// GET /api/children — list all children for the authenticated parent
export async function GET(): Promise<NextResponse> {
  try {
    const user = await requireUser()

    const rows = await db
      .select()
      .from(children)
      .where(eq(children.parentUserId, user.id!))
      .orderBy(children.createdAt)

    const decrypted = rows.map((row) => ({
      id: row.id,
      displayName: decrypt(row.displayNameEncrypted),
      birthYear: parseInt(decrypt(row.birthYearEncrypted), 10),
      genderHint: row.genderHint,
      notes: row.notesEncrypted ? decrypt(row.notesEncrypted) : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }))

    return NextResponse.json({ children: decrypted })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    logger.error({ err }, 'GET /api/children failed')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/children — create a new child profile
export async function POST(req: NextRequest): Promise<NextResponse> {
  return withCsrf(req, async () => {
    try {
      const user = await requireUser()

      const body = await req.json()
      const parsed = createChildSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
          { status: 400 },
        )
      }

      const { displayName, birthYear, genderHint, notes } = parsed.data

      const id = randomUUID()
      await db.insert(children).values({
        id,
        parentUserId: user.id!,
        displayNameEncrypted: encrypt(displayName),
        birthYearEncrypted: encrypt(String(birthYear)),
        genderHint: genderHint ?? null,
        notesEncrypted: notes ? encrypt(notes) : null,
      })

      logger.info({ childId: id, userId: '[Redacted]' }, 'Child profile created')

      return NextResponse.json({ id, displayName, birthYear, genderHint }, { status: 201 })
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      logger.error({ err }, 'POST /api/children failed')
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}