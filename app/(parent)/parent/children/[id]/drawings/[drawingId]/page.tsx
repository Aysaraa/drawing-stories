export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { drawings, analyses, stories, animatedIllustrations } from '@/lib/db/schema'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { and, eq, desc } from 'drizzle-orm'
import { ParentNav } from '@/components/parent/parent-nav'
import { DrawingReportClient } from '@/components/parent/drawing-report-client'
import { buttonVariants } from '@/components/ui/button'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from '@/lib/utils'
import type { AnalysisReport } from '@/lib/ai/prompts/analysis-v1'

export const metadata = {
  title: 'Drawing Report — Drawing Stories',
}

type PageProps = {
  params: Promise<{ id: string; drawingId: string }>
}

export default async function DrawingDetailPage({ params }: PageProps) {
  const { id: childId, drawingId } = await params
  const user = await requireAuthOrRedirect(`/parent/children/${childId}/drawings/${drawingId}`)
  const userId = user.id!

  // Load drawing — verify ownership
  const drawing = await db.query.drawings.findFirst({
    where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
  })
  if (!drawing) notFound()

  // Load latest analysis (may be null if drawing hasn't been analyzed yet)
  const latestAnalysis = await db.query.analyses.findFirst({
    where: and(eq(analyses.drawingId, drawingId), eq(analyses.parentUserId, userId)),
    orderBy: [desc(analyses.createdAt)],
  })

  // Check if a story exists for this drawing
  const storyCount = await db
    .select({ id: stories.id })
    .from(stories)
    .where(and(eq(stories.drawingId, drawingId), eq(stories.parentUserId, userId)))
    .limit(1)
  const hasStory = storyCount.length > 0

  // Load all animated illustrations for this drawing, newest first
  const illustrationRows = await db.query.animatedIllustrations.findMany({
    where: and(
      eq(animatedIllustrations.drawingId, drawingId),
      eq(animatedIllustrations.parentUserId, userId),
    ),
    orderBy: [desc(animatedIllustrations.createdAt)],
  })

  const illustrationsByStyle: Record<string, { id: string; createdAt: string }[]> = {}
  for (const row of illustrationRows) {
    if (!illustrationsByStyle[row.style]) illustrationsByStyle[row.style] = []
    illustrationsByStyle[row.style].push({ id: row.id, createdAt: row.createdAt })
  }

  // Build URLs directly from the drawing's DB id — getUrl() extracts the file
  // uuid from the storage path which differs from the drawing's database id.
  const drawingUrl = `/api/drawings/${drawingId}/file`
  const drawingThumbnailUrl = `/api/drawings/${drawingId}/thumb`

  // Cast parentReport from JSON to typed AnalysisReport (may be null)
  const analysisReport =
    latestAnalysis?.parentReport != null
      ? (latestAnalysis.parentReport as AnalysisReport)
      : null

  return (
    <>
      <ParentNav />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Back link */}
        <div className="mb-6">
          <Link
            href={`/parent/children/${childId}`}
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 text-gray-500')}
          >
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            Back to drawings
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Drawing Report</h1>
          <p className="mt-1 text-sm text-gray-500">
            Uploaded {formatDistanceToNow(drawing.uploadedAt)}
          </p>
        </div>

        <DrawingReportClient
          childId={childId}
          drawingId={drawingId}
          drawingThumbnailUrl={drawingThumbnailUrl}
          drawingUrl={drawingUrl}
          uploadedAt={formatDistanceToNow(drawing.uploadedAt)}
          analysis={analysisReport}
          analysisId={latestAnalysis?.id ?? null}
          hasStory={hasStory}
          illustrationsByStyle={illustrationsByStyle}
        />
      </main>
    </>
  )
}