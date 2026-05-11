import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'
import crypto from 'node:crypto'
import { db } from '@/lib/db/client'
import { children, drawings } from '@/lib/db/schema'
import { requireUser, AuthError, authErrorToStatus } from '@/lib/auth/permissions'
import { checkIpRateLimit, getClientIp, logViolation, AUTH_LIMITS } from '@/lib/rate-limit/ip'
import { localDrawingStorage } from '@/lib/storage/local'
import { MAX_FILE_SIZE_BYTES, ALLOWED_MIME_TYPES, uploadSchema } from '@/lib/validation/children'
import { logger } from '@/lib/logger'
import { and, count, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

// Increase the default body size limit — Next.js defaults to 4 MB
export const maxDuration = 60 // seconds

/**
 * Magic-byte signatures for executables we must reject.
 * These are checked in addition to MIME type validation.
 */
const EXECUTABLE_SIGNATURES = [
  Buffer.from([0x4d, 0x5a]),             // MZ — Windows PE/EXE/DLL
  Buffer.from([0x7f, 0x45, 0x4c, 0x46]), // ELF — Linux/Unix executable
  Buffer.from([0xca, 0xfe, 0xba, 0xbe]), // Mach-O fat binary (macOS)
  Buffer.from([0xfe, 0xed, 0xfa, 0xce]), // Mach-O 32-bit
  Buffer.from([0xfe, 0xed, 0xfa, 0xcf]), // Mach-O 64-bit
  Buffer.from([0xce, 0xfa, 0xed, 0xfe]), // Mach-O 32-bit (reversed)
  Buffer.from([0xcf, 0xfa, 0xed, 0xfe]), // Mach-O 64-bit (reversed)
  Buffer.from([0x50, 0x4b, 0x03, 0x04]), // ZIP — could contain executables
]

function hasExecutableSignature(buf: Buffer): boolean {
  return EXECUTABLE_SIGNATURES.some(
    (sig) => buf.length >= sig.length && buf.subarray(0, sig.length).equals(sig),
  )
}

// POST /api/upload
export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await requireUser()

    // Rate limit check
    const ip = getClientIp(req)
    const rlResult = checkIpRateLimit(ip, AUTH_LIMITS.upload)
    if (!rlResult.allowed) {
      logViolation(ip, AUTH_LIMITS.upload.endpoint, user.id)
      return NextResponse.json(
        { error: 'Too many uploads. Please wait before trying again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(rlResult.retryAfter) },
        },
      )
    }

    // Parse multipart form
    let formData: FormData
    try {
      formData = await req.formData()
    } catch {
      return NextResponse.json({ error: 'Invalid multipart form data' }, { status: 400 })
    }

    const file = formData.get('file')
    const childIdRaw = formData.get('childId')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    // Validate childId
    const parsed = uploadSchema.safeParse({ childId: childIdRaw })
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      )
    }
    const { childId } = parsed.data

    // Drawing count limit — max 20 drawings per user (admins are exempt)
    if (user.role !== 'admin') {
      const MAX_DRAWINGS = 20
      const [{ total }] = await db
        .select({ total: count() })
        .from(drawings)
        .where(eq(drawings.parentUserId, user.id!))

      if (total >= MAX_DRAWINGS) {
        return NextResponse.json(
          { error: `You have reached the maximum of ${MAX_DRAWINGS} drawings. Please delete some drawings before uploading more.` },
          { status: 403 },
        )
      }
    }

    // File size check
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB.` },
        { status: 400 },
      )
    }

    // Claimed MIME type check
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a JPEG, PNG, WebP, or HEIC image.' },
        { status: 400 },
      )
    }

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer()
    const fileBuffer = Buffer.from(arrayBuffer)

    // Reject executable magic bytes (defense in depth)
    if (hasExecutableSignature(fileBuffer)) {
      logger.warn({ userId: '[Redacted]', childId }, 'Executable file upload attempt blocked')
      return NextResponse.json(
        { error: 'Invalid file format.' },
        { status: 400 },
      )
    }

    // Magic-byte MIME validation — file-type v22 is ESM-only, use dynamic import
    const { fileTypeFromBuffer } = await import('file-type')
    const detectedType = await fileTypeFromBuffer(fileBuffer)

    if (!detectedType || !ALLOWED_MIME_TYPES.has(detectedType.mime)) {
      logger.warn(
        { claimed: file.type, detected: detectedType?.mime, userId: '[Redacted]' },
        'MIME type mismatch or unknown type rejected',
      )
      return NextResponse.json(
        { error: 'File type could not be verified. Please upload a valid image.' },
        { status: 400 },
      )
    }

    // Ownership check — child must belong to the authenticated user
    const child = await db.query.children.findFirst({
      where: and(eq(children.id, childId), eq(children.parentUserId, user.id!)),
    })
    if (!child) {
      return NextResponse.json({ error: 'Child not found' }, { status: 404 })
    }

    // Process with sharp:
    // - Convert to WebP quality 85
    // - Max dimension 2048px
    // - Strip ALL metadata (EXIF, GPS, etc.)
    let mainBuffer: Buffer
    let thumbBuffer: Buffer
    let widthPx: number
    let heightPx: number

    try {
      const instance = sharp(fileBuffer).rotate() // auto-rotate based on EXIF before stripping

      const metadata = await instance.metadata()
      const originalWidth = metadata.width ?? 0
      const originalHeight = metadata.height ?? 0

      const resized = instance
        .resize({
          width: 2048,
          height: 2048,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .withMetadata({}) // empty call strips all metadata including GPS

      const [mainWebp, thumbWebp] = await Promise.all([
        resized.clone().webp({ quality: 85 }).toBuffer({ resolveWithObject: true }),
        resized.clone().resize({ width: 400, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true }),
      ])

      mainBuffer = mainWebp.data
      thumbBuffer = thumbWebp.data
      widthPx = mainWebp.info.width
      heightPx = mainWebp.info.height

      // Log if original was larger than max (for monitoring)
      if (originalWidth > 2048 || originalHeight > 2048) {
        logger.info({ originalWidth, originalHeight }, 'Image resized to fit 2048px')
      }
    } catch (err) {
      logger.error({ err }, 'Image processing failed')
      return NextResponse.json(
        { error: 'Image could not be processed. Please try a different file.' },
        { status: 400 },
      )
    }

    // SHA-256 content hash of the processed main file
    const contentHash = crypto.createHash('sha256').update(mainBuffer).digest('hex')

    // Persist to storage
    const { path: storagePath, thumbnailPath } = await localDrawingStorage.save(
      user.id!,
      mainBuffer,
      thumbBuffer,
    )

    // Insert drawings record
    const drawingId = randomUUID()
    await db.insert(drawings).values({
      id: drawingId,
      childId,
      parentUserId: user.id!,
      storagePath,
      thumbnailPath,
      fileSizeBytes: mainBuffer.length,
      widthPx,
      heightPx,
      contentHash,
    })

    logger.info({ drawingId, childId, userId: '[Redacted]' }, 'Drawing uploaded')

    const thumbnailUrl = localDrawingStorage.getUrl(thumbnailPath, 'thumb')

    return NextResponse.json({ drawingId, thumbnailUrl }, { status: 201 })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    logger.error({ err }, 'POST /api/upload failed')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}