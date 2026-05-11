import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const prefsSchema = z.object({
  preferredLanguage: z.enum(['en-US', 'en-GB', 'tr-TR']).optional(),
  preferredRate: z.number().min(0.5).max(1.5).optional(),
  preferredPitch: z.number().min(0.8).max(1.4).optional(),
  preferredVoiceName: z.string().max(200).nullable().optional(),
})

export async function PATCH(req: NextRequest) {
  return withCsrf(req, async () => {
    try {
      const user = await requireUser()
      const body = await req.json()
      const parsed = prefsSchema.safeParse(body)

      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.flatten().fieldErrors },
          { status: 400 },
        )
      }

      const { preferredLanguage, preferredRate, preferredPitch, preferredVoiceName } = parsed.data
      const patch: Record<string, unknown> = {}

      if (preferredLanguage !== undefined) patch.preferredLanguage = preferredLanguage
      if (preferredRate !== undefined) patch.preferredRate = preferredRate
      if (preferredPitch !== undefined) patch.preferredPitch = preferredPitch
      if (preferredVoiceName !== undefined) patch.preferredVoiceName = preferredVoiceName

      if (Object.keys(patch).length === 0) {
        return NextResponse.json({ error: 'No valid fields provided' }, { status: 400 })
      }

      await db.update(users).set(patch).where(eq(users.id, user.id!))
      return NextResponse.json({ ok: true })
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}