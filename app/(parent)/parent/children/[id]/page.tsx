export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import { db } from '@/lib/db/client'
import { children, drawings } from '@/lib/db/schema'
import { decrypt } from '@/lib/crypto/encryption'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { ParentNav } from '@/components/parent/parent-nav'
import { ChildDetailClient } from '@/components/parent/child-detail-client'
import { and, eq, desc } from 'drizzle-orm'

export const metadata = {
  title: 'Child Profile — Drawing Stories',
}

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }

const PAGE_SIZE = 20

export default async function ChildDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params
  const { page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam ?? '1', 10))

  const user = await requireAuthOrRedirect(`/parent/children/${id}`)

  // Verify ownership
  const child = await db.query.children.findFirst({
    where: and(eq(children.id, id), eq(children.parentUserId, user.id!)),
  })
  if (!child) notFound()

  const displayName = decrypt(child.displayNameEncrypted)
  const birthYear = parseInt(decrypt(child.birthYearEncrypted), 10)
  const notes = child.notesEncrypted ? decrypt(child.notesEncrypted) : null

  // Paginated drawings, newest first
  const allDrawings = await db
    .select()
    .from(drawings)
    .where(eq(drawings.childId, id))
    .orderBy(desc(drawings.uploadedAt))

  const totalDrawings = allDrawings.length
  const totalPages = Math.max(1, Math.ceil(totalDrawings / PAGE_SIZE))
  const offset = (page - 1) * PAGE_SIZE
  const pageDrawings = allDrawings.slice(offset, offset + PAGE_SIZE)

  const drawingList = pageDrawings.map((d) => ({
    id: d.id,
    // Use the drawing's DB id directly — getUrl() extracts the file uuid which
    // differs from the drawing's database id, causing a 404 on the thumb route.
    thumbnailUrl: `/api/drawings/${d.id}/thumb`,
    uploadedAt: d.uploadedAt,
    widthPx: d.widthPx,
    heightPx: d.heightPx,
  }))

  return (
    <>
      <ParentNav />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ChildDetailClient
          child={{
            id,
            displayName,
            birthYear,
            genderHint: child.genderHint,
            notes,
          }}
          drawings={drawingList}
          pagination={{ page, totalPages, totalDrawings }}
        />
      </main>
    </>
  )
}