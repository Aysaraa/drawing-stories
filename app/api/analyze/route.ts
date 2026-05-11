import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { withProtection, AI_LIMITS } from '@/lib/rate-limit/protection'
import { db } from '@/lib/db/client'
import { drawings, children, analyses } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { readFileAsBase64 } from '@/lib/storage/local'
import { decrypt } from '@/lib/crypto/encryption'
import { analyzeDrawing, AnalysisError, estimateCostUsd } from '@/lib/ai/analyze'
import { recordUsage } from '@/lib/rate-limit/quota'
import { checkCredits, deductCredit, refundCredit } from '@/lib/credits/service'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

const bodySchema = z.object({
  drawingId: z.string().uuid('drawingId must be a valid UUID'),
})

export async function POST(req: NextRequest): Promise<NextResponse> {
  return withProtection(
    req,
    { rateLimit: AI_LIMITS.analyze, checkQuota: true, checkCostCap: true, checkRapidAnalysis: true },
    async (user) => {
      const userId = user.id!

      // Parse + validate request body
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

      const { drawingId } = parsed.data

      // Load drawing — verify ownership
      const drawing = await db.query.drawings.findFirst({
        where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
      })
      if (!drawing) {
        return NextResponse.json({ error: 'Drawing not found' }, { status: 404 })
      }

      // Load child context (age + gender only — never the name)
      const child = await db.query.children.findFirst({
        where: and(eq(children.id, drawing.childId), eq(children.parentUserId, userId)),
      })
      if (!child) {
        return NextResponse.json({ error: 'Child profile not found' }, { status: 404 })
      }

      const birthYear = parseInt(decrypt(child.birthYearEncrypted), 10)
      const childAge = new Date().getFullYear() - birthYear
      const parentNotes = child.notesEncrypted ? decrypt(child.notesEncrypted) : null

      // Credit check — 402 if insufficient
      const creditCheck = await checkCredits(userId, 'analyze')
      if (!creditCheck.allowed) {
        return NextResponse.json(
          { error: 'You have no analyse credits remaining. Ask an admin to top you up.', code: 'insufficient_credits' },
          { status: 402 },
        )
      }
      // Atomically deduct BEFORE the AI call to prevent concurrent double-spend
      const deduct = await deductCredit(userId, 'analyze')
      if (!deduct.success) {
        return NextResponse.json(
          { error: 'You have no analyse credits remaining. Ask an admin to top you up.', code: 'insufficient_credits' },
          { status: 402 },
        )
      }

      // Read drawing file → base64
      let imageBase64: string
      try {
        imageBase64 = await readFileAsBase64(drawing.storagePath)
      } catch (err) {
        await refundCredit(userId, 'analyze')
        logger.error({ err, drawingId }, 'analyze: failed to read drawing file')
        return NextResponse.json({ error: 'Could not read drawing file' }, { status: 500 })
      }

      // Call AI — refund credit and log failure if it fails
      let result: Awaited<ReturnType<typeof analyzeDrawing>>
      try {
        result = await analyzeDrawing(imageBase64, 'image/webp', childAge, child.genderHint, parentNotes)
      } catch (err) {
        const isTimeout = err instanceof AnalysisError && err.code === 'TIMEOUT'
        const status = isTimeout ? 504 : 503

        await refundCredit(userId, 'analyze')
        // Record failed usage event (does not consume quota)
        await recordUsage(userId, {
          type: 'analysis',
          costUsd: '0',
          tokensIn: 0,
          tokensOut: 0,
          succeeded: false,
        })

        logger.error({ err, drawingId }, 'analyze: AI call failed')
        return NextResponse.json(
          { error: isTimeout ? 'Analysis timed out. Please try again.' : 'AI service temporarily unavailable.' },
          { status },
        )
      }

      // Persist analysis
      const analysisId = randomUUID()
      const costUsd = estimateCostUsd(result.tokensIn, result.tokensOut)
      const flaggedForReview = result.report.contentWarning !== null

      await db.insert(analyses).values({
        id: analysisId,
        drawingId,
        parentUserId: userId,
        promptVersion: result.promptVersion,
        modelUsed: result.modelUsed,
        rawFeatures: {
          figures: result.report.whatWeSee.figures,
          themes: result.report.whatWeSee.themes,
          colorVariety: result.report.visualSnapshot.colorVariety,
          dominantColors: result.report.visualSnapshot.colorPalette,
          pageCoverage: result.report.visualSnapshot.pageCoverage,
          balance: result.report.visualSnapshot.compositionStyle,
        },
        parentReport: result.report,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        costUsd,
        flaggedForReview,
        reviewStatus: flaggedForReview ? 'pending' : 'not_required',
      })

      // Record successful usage event (quota consumed here, after success)
      await recordUsage(userId, {
        type: 'analysis',
        costUsd,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        succeeded: true,
      })

      logger.info(
        { analysisId, drawingId, tokensIn: result.tokensIn, tokensOut: result.tokensOut },
        'analyze: completed successfully',
      )

      return NextResponse.json({
        analysisId,
        report: result.report,
      })
    },
  )
}