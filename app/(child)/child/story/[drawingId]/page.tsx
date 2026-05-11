export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { drawings, stories } from '@/lib/db/schema'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { and, eq, desc } from 'drizzle-orm'
import { StoryDisplay } from '@/components/child/story-display'

export const metadata = {
  title: 'Your Story — Drawing Stories',
}

type PageProps = { params: Promise<{ drawingId: string }> }

export default async function StoryPage({ params }: PageProps) {
  const { drawingId } = await params
  const user = await requireAuthOrRedirect(`/child/story/${drawingId}`)
  const userId = user.id!

  // Load drawing — verify ownership
  const drawing = await db.query.drawings.findFirst({
    where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
  })
  if (!drawing) notFound()

  // Load latest story for this drawing (may be null — user can generate one)
  const latestStory = await db.query.stories.findFirst({
    where: and(eq(stories.drawingId, drawingId), eq(stories.parentUserId, userId)),
    orderBy: [desc(stories.createdAt)],
  })

  return (
    <StoryDisplay
      drawingId={drawingId}
      childId={drawing.childId}
      storyText={latestStory?.storyText ?? null}
      storyId={latestStory?.id ?? null}
    />
  )
}