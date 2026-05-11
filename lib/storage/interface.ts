import 'server-only'

/**
 * Storage abstraction for drawing files.
 *
 * The local filesystem implementation (`local.ts`) is used for MVP.
 * To swap to S3/R2 later:
 *   1. Create `lib/storage/s3.ts` implementing this interface.
 *   2. Replace the import in API routes with the new implementation.
 *   3. `getSignedUrl` would generate a presigned URL with the SDK instead of
 *      returning an internal API route.
 * No other code needs to change.
 */
export interface DrawingStorage {
  /**
   * Persist a processed drawing and its thumbnail.
   * Returns storage-relative paths (not full URLs).
   */
  save(
    userId: string,
    mainBuffer: Buffer,
    thumbBuffer: Buffer,
  ): Promise<{ path: string; thumbnailPath: string }>

  /**
   * Return a URL that can be used to retrieve the file.
   * For local storage this is an internal API route.
   * For S3/R2 this would be a presigned URL.
   */
  getUrl(storagePath: string, type: 'file' | 'thumb'): string

  /**
   * Delete a file at the given storage-relative path.
   * Should not throw if the file does not exist.
   */
  delete(storagePath: string): Promise<void>
}