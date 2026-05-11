import 'server-only'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { animatedIllustrations } from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { resolveStoragePath } from '@/lib/storage/local'
import fs from 'node:fs/promises'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ illustId: string }> },
) {
  const { illustId } = await params
  const user = await requireAuthOrRedirect('/parent')
  const userId = user.id!

  const illust = await db.query.animatedIllustrations.findFirst({
    where: and(
      eq(animatedIllustrations.id, illustId),
      eq(animatedIllustrations.parentUserId, userId),
    ),
  })
  if (!illust) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const fullPath = resolveStoragePath(illust.storagePath)
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- resolveStoragePath validates against STORAGE_ROOT
    const buffer = await fs.readFile(fullPath)
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'private, max-age=31536000, immutable',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Image not found' }, { status: 404 })
  }
}