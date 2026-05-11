import 'server-only'
import { NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { createElement } from 'react'
import { db } from '@/lib/db/client'
import { drawings, analyses, children } from '@/lib/db/schema'
import { and, eq, desc } from 'drizzle-orm'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { decrypt } from '@/lib/crypto/encryption'
import { readFileAsBase64 } from '@/lib/storage/local'
import { DrawingReportPDF } from '@/components/parent/drawing-report-pdf'
import type { AnalysisReport } from '@/lib/ai/prompts/analysis-v1'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: drawingId } = await params
  const user = await requireAuthOrRedirect(`/parent`)
  const userId = user.id!

  // Verify drawing ownership
  const drawing = await db.query.drawings.findFirst({
    where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
  })
  if (!drawing) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // Load latest analysis
  const latestAnalysis = await db.query.analyses.findFirst({
    where: and(eq(analyses.drawingId, drawingId), eq(analyses.parentUserId, userId)),
    orderBy: [desc(analyses.createdAt)],
  })
  if (!latestAnalysis?.parentReport) {
    return NextResponse.json({ error: 'No analysis available' }, { status: 404 })
  }

  // Decrypt child name (non-fatal)
  let childName: string | undefined
  try {
    const child = await db.query.children.findFirst({
      where: eq(children.id, drawing.childId),
    })
    if (child?.displayNameEncrypted) {
      childName = decrypt(child.displayNameEncrypted)
    }
  } catch { /* non-fatal */ }

  // Read drawing image as base64
  let imageBase64 = ''
  try {
    imageBase64 = await readFileAsBase64(drawing.storagePath)
  } catch { /* non-fatal — PDF will render without image */ }

  const uploadedAt = new Date(drawing.uploadedAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  // Render PDF — renderToBuffer expects a Document element; we assert via unknown
  const element = createElement(DrawingReportPDF, {
    report: latestAnalysis.parentReport as AnalysisReport,
    drawingImageBase64: imageBase64,
    drawingMimeType: 'image/webp',
    childName,
    uploadedAt,
  })
  // @react-pdf/renderer types don't align with React.createElement return type
  const buffer = await renderToBuffer(element as Parameters<typeof renderToBuffer>[0])

  const filename = `drawing-report-${drawingId.slice(0, 8)}.pdf`

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(buffer.byteLength),
      'Cache-Control': 'private, no-cache',
    },
  })
}