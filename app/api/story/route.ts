import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { withProtection, AI_LIMITS } from '@/lib/rate-limit/protection'
import { db } from '@/lib/db/client'
import { drawings, children, analyses, stories } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { decrypt } from '@/lib/crypto/encryption'
import { generateStory, StoryError, estimateStoryCostUsd } from '@/lib/ai/story'
import { recordUsage } from '@/lib/rate-limit/quota'
import { checkCredits, deductCredit, refundCredit } from '@/lib/credits/service'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

const bodySchema = z.object({
  drawingId: z.string().uuid('drawingId must be a valid UUID'),
  /** Optional: pass an existing analysisId to reuse already-extracted figures/themes */
  analysisId: z.string().uuid().optional(),
})

export async function POST(req: NextRequest): Promise<NextResponse> {
  return withProtection(
    req,
    { rateLimit: AI_LIMITS.story, checkQuota: true, checkCostCap: true },
    async (user) => {
      const userId = user.id!

      // Parse + validate body
      let body: unknown
      try {
        body = await req.json()
      } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
      }

      const parsed = bodySchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid request', details: parsed.error.flatten().fieldErrors },
          { status: 400 },
        )
      }

      const { drawingId, analysisId } = parsed.data

      // Load drawing — verify ownership
      const drawing = await db.query.drawings.findFirst({
        where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
      })
      if (!drawing) {
        return NextResponse.json({ error: 'Drawing not found' }, { status: 404 })
      }

      // Load child — decrypt name and notes for story personalization
      const child = await db.query.children.findFirst({
        where: and(eq(children.id, drawing.childId), eq(children.parentUserId, userId)),
      })
      if (!child) {
        return NextResponse.json({ error: 'Child profile not found' }, { status: 404 })
      }

      const childName = decrypt(child.displayNameEncrypted)
      const birthYear = parseInt(decrypt(child.birthYearEncrypted), 10)
      const childAge = new Date().getFullYear() - birthYear

      // Resolve figures and themes from existing analysis or fall back to drawing metadata
      let figures: string[] = []
      let themes: string[] = []

      const analysis = await db.query.analyses.findFirst({
        where: analysisId
          ? and(eq(analyses.id, analysisId), eq(analyses.parentUserId, userId))
          : and(eq(analyses.drawingId, drawingId), eq(analyses.parentUserId, userId)),
        orderBy: (t, { desc }) => [desc(t.createdAt)],
      })

      if (analysis?.rawFeatures && typeof analysis.rawFeatures === 'object') {
        const raw = analysis.rawFeatures as Record<string, unknown>
        if (Array.isArray(raw.figures)) figures = raw.figures as string[]
        if (Array.isArray(raw.themes)) themes = raw.themes as string[]
      }

      // Credit check
      const creditCheck = await checkCredits(userId, 'story')
      if (!creditCheck.allowed) {
        return NextResponse.json(
          { error: 'You have no story credits remaining. Ask an admin to top you up.', code: 'insufficient_credits' },
          { status: 402 },
        )
      }
      const deduct = await deductCredit(userId, 'story')
      if (!deduct.success) {
        return NextResponse.json(
          { error: 'You have no story credits remaining. Ask an admin to top you up.', code: 'insufficient_credits' },
          { status: 402 },
        )
      }

      // Generate story — refund credit on failure
      let result: Awaited<ReturnType<typeof generateStory>>
      try {
        result = await generateStory({
          childName,
          childAge,
          figures,
          themes,
          genderHint: child.genderHint ?? null,
        })
      } catch (err) {
        const isTimeout = err instanceof StoryError && err.code === 'TIMEOUT'
        const status = isTimeout ? 504 : 503

        await refundCredit(userId, 'story')
        await recordUsage(userId, {
          type: 'story',
          costUsd: '0',
          tokensIn: 0,
          tokensOut: 0,
          succeeded: false,
        })

        logger.error({ err, drawingId }, 'story: AI call failed')
        return NextResponse.json(
          { error: isTimeout ? 'Story generation timed out. Please try again.' : 'AI service temporarily unavailable.' },
          { status },
        )
      }

      // Persist story
      const storyId = randomUUID()
      const costUsd = estimateStoryCostUsd(result.tokensIn, result.tokensOut)

      await db.insert(stories).values({
        id: storyId,
        drawingId,
        parentUserId: userId,
        storyText: result.storyText,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        costUsd,
      })

      // Record successful usage event
      await recordUsage(userId, {
        type: 'story',
        costUsd,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        succeeded: true,
      })

      // childName is discarded here — never returned to client
      logger.info(
        { storyId, drawingId, tokensIn: result.tokensIn, tokensOut: result.tokensOut },
        'story: completed successfully',
      )

      return NextResponse.json({
        storyId,
        storyText: result.storyText,
      })
    },
  )
}