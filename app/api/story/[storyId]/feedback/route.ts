import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { stories } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'

type RouteContext = { params: Promise<{ storyId: string }> }

/**
 * PATCH /api/story/[storyId]/feedback
 * Body: { childLikedIt?: boolean, parentRating?: number }
 */
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  return withCsrf(req, async () => {
    try {
      const user = await requireUser()
      const { storyId } = await params
      const body = await req.json() as { childLikedIt?: boolean; parentRating?: number }

      const story = await db.query.stories.findFirst({
        where: and(eq(stories.id, storyId), eq(stories.parentUserId, user.id!)),
      })
      if (!story) {
        return NextResponse.json({ error: 'Story not found' }, { status: 404 })
      }

      const patch: Record<string, unknown> = {}

      if (typeof body.childLikedIt === 'boolean') {
        patch.childLikedIt = body.childLikedIt
      }
      if (typeof body.parentRating === 'number') {
        if (body.parentRating < 1 || body.parentRating > 5) {
          return NextResponse.json({ error: 'parentRating must be 1–5' }, { status: 400 })
        }
        patch.parentRating = body.parentRating
      }

      if (Object.keys(patch).length === 0) {
        return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
      }

      await db.update(stories).set(patch).where(eq(stories.id, storyId))
      return NextResponse.json({ ok: true })
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}