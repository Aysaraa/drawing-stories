export const dynamic = 'force-dynamic'

import { getFlaggedAnalyses } from '@/lib/admin/queries'
import { localDrawingStorage } from '@/lib/storage/local'
import { db } from '@/lib/db/client'
import { drawings } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { ContentReviewClient } from '@/components/admin/content-review-client'
import type { AnalysisReport } from '@/lib/ai/prompts/analysis-v1'

export const metadata = { title: 'Content Review' }

export default async function ContentReviewPage() {
  const flagged = await getFlaggedAnalyses()

  // Enrich with thumbnail URLs
  const enriched = await Promise.all(
    flagged.map(async (item) => {
      const drawing = await db.query.drawings.findFirst({
        where: eq(drawings.id, item.drawingId),
      })
      const thumbnailUrl = drawing
        ? localDrawingStorage.getUrl(drawing.thumbnailPath, 'thumb')
        : null

      const report = item.parentReport as AnalysisReport | null
      const warningCategory = report?.contentWarning?.category ?? null
      const warningGuidance = report?.contentWarning?.guidance ?? null

      return {
        id: item.id,
        drawingId: item.drawingId,
        parentUserId: item.parentUserId,
        parentEmail: item.parentEmail,
        thumbnailUrl,
        warningCategory,
        warningGuidance,
        createdAt: item.createdAt,
        reviewStatus: item.reviewStatus as string,
      }
    }),
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Content Review</h1>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
          {enriched.length} pending
        </span>
      </div>

      {enriched.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-16 text-center text-gray-400">
          <p className="font-medium">No content awaiting review</p>
          <p className="mt-1 text-sm">Flagged drawings will appear here.</p>
        </div>
      ) : (
        <ContentReviewClient items={enriched} />
      )}
    </div>
  )
}