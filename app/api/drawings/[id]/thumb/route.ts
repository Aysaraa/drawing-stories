import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs/promises'
import { db } from '@/lib/db/client'
import { drawings } from '@/lib/db/schema'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { resolveStoragePath } from '@/lib/storage/local'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'

type RouteContext = { params: Promise<{ id: string }> }

// GET /api/drawings/[id]/thumb
// Streams the thumbnail. Verifies ownership before serving.
export async function GET(
  _req: NextRequest,
  { params }: RouteContext,
): Promise<NextResponse | Response> {
  try {
    const { id } = await params
    const user = await requireUser()

    const drawing = await db.query.drawings.findFirst({
      where: eq(drawings.id, id),
    })

    if (!drawing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    if (user.role !== 'admin' && drawing.parentUserId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Derive the drawing ID from the thumbnail storage path
    // thumbnailPath format: userId/uuid.thumb.webp
    // We need to find the drawing by its DB id and get the thumbnail path
    const filePath = resolveStoragePath(drawing.thumbnailPath)

    let fileBuffer: Buffer
    try {
      fileBuffer = await fs.readFile(filePath)
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return NextResponse.json({ error: 'Thumbnail not found' }, { status: 404 })
      }
      throw err
    }

    return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/webp',
        'Content-Length': String(fileBuffer.length),
        'Cache-Control': 'private, max-age=300',
        'Content-Disposition': `inline; filename="${id}.thumb.webp"`,
      },
    })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    logger.error({ err }, 'GET /api/drawings/[id]/thumb failed')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}