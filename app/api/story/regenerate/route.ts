import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { stories, analyses, drawings, children, usageEvents } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { generateStory, estimateStoryCostUsd, StoryError } from '@/lib/ai/story'
import { randomGenreId, lengthPresetForAge, type StoryGenreId } from '@/lib/ai/story-genres'
import { decrypt } from '@/lib/crypto/encryption'
import { randomUUID } from 'node:crypto'
import type { AnalysisReport } from '@/lib/ai/prompts/analysis-v1'

/**
 * POST /api/story/regenerate
 * Body: { originalStoryId: string, requestedGenre?: StoryGenreId }
 *
 * Generates a new story variant for the same drawing.
 * Counts as one quota unit.
 * Sets regenerationOf on the new story.
 */
export async function POST(req: NextRequest) {
  return withCsrf(req, async () => {
    try {
      const user = await requireUser()
      const userId = user.id!

      const body = await req.json() as { originalStoryId?: string; requestedGenre?: string }
      const { originalStoryId, requestedGenre } = body

      if (!originalStoryId) {
        return NextResponse.json({ error: 'originalStoryId is required' }, { status: 400 })
      }

      // Load original story
      const original = await db.query.stories.findFirst({
        where: eq(stories.id, originalStoryId),
      })
      if (!original || original.parentUserId !== userId) {
        return NextResponse.json({ error: 'Story not found' }, { status: 404 })
      }

      // Load drawing
      const drawing = await db.query.drawings.findFirst({
        where: eq(drawings.id, original.drawingId),
      })
      if (!drawing || drawing.parentUserId !== userId) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }

      // Load child
      const child = await db.query.children.findFirst({
        where: eq(children.id, drawing.childId),
      })
      if (!child) {
        return NextResponse.json({ error: 'Child not found' }, { status: 404 })
      }

      // Load latest analysis for figures/themes
      const analysis = await db.query.analyses.findFirst({
        where: eq(analyses.drawingId, drawing.id),
        orderBy: [desc(analyses.createdAt)],
      })
      const report = analysis?.parentReport as AnalysisReport | null

      // Get last 5 genres for this drawing's child (via drawing table)
      const siblingDrawings = await db
        .select({ id: drawings.id })
        .from(drawings)
        .where(eq(drawings.childId, drawing.childId))

      const siblingIds = siblingDrawings.map((d) => d.id)

      // Fetch genres from recent stories for this child's drawings
      const recentGenreRows: { genre: string | null }[] = []
      for (const did of siblingIds.slice(0, 10)) {
        const rows = await db
          .select({ genre: stories.genre })
          .from(stories)
          .where(eq(stories.drawingId, did))
          .orderBy(desc(stories.createdAt))
          .limit(2)
        recentGenreRows.push(...rows)
        if (recentGenreRows.length >= 5) break
      }

      const recentGenres = recentGenreRows
        .map((s) => s.genre)
        .filter((g): g is string => Boolean(g)) as StoryGenreId[]

      // Pick genre
      const genre: StoryGenreId = (requestedGenre as StoryGenreId) ??
        randomGenreId(recentGenres)

      // Decrypt child birth year for age calculation
      let childAge = 7
      try {
        if (child.birthYearEncrypted) {
          const yearStr = decrypt(child.birthYearEncrypted)
          const year = parseInt(yearStr, 10)
          if (!isNaN(year)) childAge = new Date().getFullYear() - year
        }
      } catch { /* non-fatal */ }

      const lengthPreset = lengthPresetForAge(childAge)

      // Decrypt child name
      let childName = 'Your child'
      try {
        if (child.displayNameEncrypted) childName = decrypt(child.displayNameEncrypted)
      } catch { /* non-fatal */ }

      // Generate new story
      const result = await generateStory({
        childName,
        childAge,
        figures: report?.whatWeSee?.figures ?? [],
        themes: report?.whatWeSee?.themes ?? [],
        genderHint: (child.genderHint as 'boy' | 'girl' | 'prefer_not_to_say' | null) ?? null,
        genre,
        lengthPreset,
        recentGenres,
      })

      const costUsd = estimateStoryCostUsd(result.tokensIn, result.tokensOut)
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
      const newStoryId = randomUUID()

      await db.insert(stories).values({
        id: newStoryId,
        drawingId: drawing.id,
        parentUserId: userId,
        storyText: result.storyText,
        genre,
        lengthPreset,
        regenerationOf: originalStoryId,
        promptVersion: result.promptVersion,
        modelUsed: result.modelUsed,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        costUsd,
        createdAt: now,
        updatedAt: now,
      })

      await db.insert(usageEvents).values({
        id: randomUUID(),
        userId,
        eventType: 'regenerate',
        costUsd,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        succeeded: true,
        createdAt: now,
      })

      return NextResponse.json({ storyId: newStoryId, storyText: result.storyText, genre })
    } catch (err) {
      if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
      }
      if (err instanceof StoryError) {
        return NextResponse.json({ error: err.message }, { status: 503 })
      }
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  })
}