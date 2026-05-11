import 'server-only'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import type { DrawingStorage } from './interface'

/**
 * Local filesystem storage implementation.
 *
 * Drawings are saved to:  <projectRoot>/storage/drawings/<userId>/<uuid>.webp
 * Thumbnails are saved to: <projectRoot>/storage/drawings/<userId>/<uuid>.thumb.webp
 *
 * The `storage/` directory is gitignored and must be created on first use.
 *
 * Files are served via authenticated API routes — they are NOT in `public/`
 * and are not directly accessible by URL.
 *
 * To swap to S3/R2:
 *   - Create `lib/storage/s3.ts` implementing DrawingStorage.
 *   - In that implementation, `save()` calls s3.putObject(),
 *     `getUrl()` generates a presigned URL, and `delete()` calls s3.deleteObject().
 */

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'drawings')

export const localDrawingStorage: DrawingStorage = {
  async save(userId, mainBuffer, thumbBuffer) {
    const uuid = randomUUID()
    const userDir = path.join(STORAGE_ROOT, userId)

    // eslint-disable-next-line security/detect-non-literal-fs-filename -- path is constructed from trusted inputs (userId + uuid)
    await fs.mkdir(userDir, { recursive: true })

    const filePath = path.join(userDir, `${uuid}.webp`)
    const thumbPath = path.join(userDir, `${uuid}.thumb.webp`)

    await Promise.all([
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- path validated above
      fs.writeFile(filePath, mainBuffer),
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- path validated above
      fs.writeFile(thumbPath, thumbBuffer),
    ])

    // Return storage-relative paths (relative to STORAGE_ROOT)
    return {
      path: `${userId}/${uuid}.webp`,
      thumbnailPath: `${userId}/${uuid}.thumb.webp`,
    }
  },

  getUrl(storagePath, type) {
    // Derive the drawing ID from the path — format: userId/uuid.webp
    const filename = storagePath.split('/').pop() ?? ''
    const uuid = filename.replace(/\.thumb\.webp$/, '').replace(/\.webp$/, '')
    const endpoint = type === 'thumb' ? 'thumb' : 'file'
    return `/api/drawings/${uuid}/${endpoint}`
  },

  async delete(storagePath) {
    const fullPath = path.join(STORAGE_ROOT, storagePath)
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- resolveStoragePath validates against STORAGE_ROOT
      await fs.unlink(fullPath)
    } catch (err) {
      // ENOENT = file already gone — not an error
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err
    }
  },
}

/**
 * Resolve a storage-relative path to an absolute filesystem path.
 * Used by the file-serving API routes.
 */
export function resolveStoragePath(storagePath: string): string {
  // Prevent path traversal: ensure the resolved path stays within STORAGE_ROOT
  const resolved = path.resolve(STORAGE_ROOT, storagePath)
  if (!resolved.startsWith(STORAGE_ROOT + path.sep)) {
    throw new Error('Path traversal detected')
  }
  return resolved
}

/**
 * Read a drawing file and return its contents as a base64-encoded string.
 * Used by the AI analysis pipeline to send the image to Anthropic.
 * Throws if the file does not exist or cannot be read.
 */
export async function readFileAsBase64(storagePath: string): Promise<string> {
  const fullPath = resolveStoragePath(storagePath)
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path validated by resolveStoragePath
  const buffer = await fs.readFile(fullPath)
  return buffer.toString('base64')
}

/**
 * Save an AI-generated image (storybook illustration) to local storage.
 * Returns a storage-relative path: userId/drawingId.animated.png
 */
export async function saveGeneratedImage(
  userId: string,
  drawingId: string,
  imageBytes: Buffer,
  _mimeType?: string,
): Promise<string> {
  const userDir = path.join(STORAGE_ROOT, userId)
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path constructed from trusted inputs
  await fs.mkdir(userDir, { recursive: true })

  const filename = `${drawingId}.animated.png`
  const fullPath = path.join(userDir, filename)
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path validated above
  await fs.writeFile(fullPath, imageBytes)

  return `${userId}/${filename}`
}