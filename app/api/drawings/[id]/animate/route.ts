import 'server-only'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { drawings } from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import type { NextRequest } from 'next/server'
import { readFileAsBase64, saveGeneratedImage } from '@/lib/storage/local'
import { animateDrawing } from '@/lib/ai/animate'
import { animatedIllustrations } from '@/lib/db/schema'
import { checkCredits, deductCredit, refundCredit } from '@/lib/credits/service'
import { logger } from '@/lib/logger'
import { randomUUID } from 'node:crypto'

function friendlyAnimationError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  const lower = raw.toLowerCase()

  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded'))
    return 'The AI is currently very busy. Please wait a moment and try again.'

  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted'))
    return 'Too many requests right now. Please wait a minute and try again.'

  if (lower.includes('400') || lower.includes('invalid') || lower.includes('blocked') || lower.includes('safety'))
    return 'The drawing could not be processed — it may contain content that cannot be illustrated. Please try a different drawing.'

  if (lower.includes('did not return an image'))
    return 'The AI finished but did not produce an image. Please try again or choose a different style.'

  if (lower.includes('network') || lower.includes('fetch') || lower.includes('econnreset'))
    return 'A network error occurred. Please check your connection and try again.'

  return 'Something went wrong while generating the illustration. Please try again.'
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: drawingId } = await params
  const user = await requireAuthOrRedirect('/parent')
  const userId = user.id!

  return withCsrf(req, async () => {
    const body = await req.json().catch(() => ({})) as { style?: string }
    const style = (['storybook', 'cartoon', 'anime'].includes(body.style ?? ''))
      ? (body.style as 'storybook' | 'cartoon' | 'anime')
      : 'storybook'

    const drawing = await db.query.drawings.findFirst({
      where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
    })
    if (!drawing) {
      return NextResponse.json({ error: 'Drawing not found' }, { status: 404 })
    }

    const creditCheck = await checkCredits(userId, 'illustration')
    if (!creditCheck.allowed) {
      return NextResponse.json(
        { error: 'You have no illustration credits remaining. Ask an admin to top you up.', code: 'insufficient_credits' },
        { status: 402 },
      )
    }
    const deduct = await deductCredit(userId, 'illustration')
    if (!deduct.success) {
      return NextResponse.json(
        { error: 'You have no illustration credits remaining. Ask an admin to top you up.', code: 'insufficient_credits' },
        { status: 402 },
      )
    }

    try {
      const imageBase64 = await readFileAsBase64(drawing.storagePath)
      const { imageBytes, mimeType } = await animateDrawing(imageBase64, 'image/webp', style)
      const storagePath = await saveGeneratedImage(userId, drawingId, imageBytes, mimeType)

      const illustrationId = randomUUID()
      await db.insert(animatedIllustrations).values({
        id: illustrationId,
        drawingId,
        parentUserId: userId,
        style,
        storagePath,
      })

      // Keep legacy columns in sync for backwards compat
      const styleColumn = {
        storybook: { animatedPathStorybook: storagePath },
        cartoon:   { animatedPathCartoon:   storagePath },
        anime:     { animatedPathAnime:     storagePath },
      }[style]
      await db
        .update(drawings)
        .set({ animatedImagePath: storagePath, animatedStyle: style, ...styleColumn })
        .where(eq(drawings.id, drawingId))

      logger.info({ drawingId, userId, style, illustrationId }, 'Drawing animated successfully')
      return NextResponse.json({ success: true, illustrationId, style })
    } catch (err) {
      await refundCredit(userId, 'illustration')
      logger.error({ drawingId, userId, err }, 'Drawing animation failed')
      return NextResponse.json({ error: friendlyAnimationError(err) }, { status: 500 })
    }
  })
}