import 'server-only'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { drawings } from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { resolveStoragePath } from '@/lib/storage/local'
import fs from 'node:fs/promises'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: drawingId } = await params
  const user = await requireAuthOrRedirect('/parent')
  const userId = user.id!

  const { searchParams } = new URL(req.url)
  const style = searchParams.get('style') ?? 'latest'

  const drawing = await db.query.drawings.findFirst({
    where: and(eq(drawings.id, drawingId), eq(drawings.parentUserId, userId)),
  })
  if (!drawing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Resolve which storage path to serve
  const storagePath =
    style === 'storybook' ? drawing.animatedPathStorybook :
    style === 'cartoon'   ? drawing.animatedPathCartoon :
    style === 'anime'     ? drawing.animatedPathAnime :
    drawing.animatedImagePath // 'latest' fallback

  if (!storagePath) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const fullPath = resolveStoragePath(storagePath)
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- resolveStoragePath validates against STORAGE_ROOT
    const buffer = await fs.readFile(fullPath)

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        // No long-term caching — image can be regenerated at any time
        'Cache-Control': 'private, no-cache',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Image not found' }, { status: 404 })
  }
}