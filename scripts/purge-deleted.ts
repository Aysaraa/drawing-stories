/**
 * Hard-delete purge script for accounts in pending_deletion state.
 *
 * Run daily via cron:
 *   pnpm tsx scripts/purge-deleted.ts
 *
 * Finds users with:
 *   status = 'pending_deletion' AND pendingDeletionAt < NOW() - 7 days
 *
 * For each user:
 * 1. Collect all storage file paths (drawings + thumbnails)
 * 2. Hard-delete: user record (cascades children, drawings, analyses,
 *    stories, sessions, accounts, usage_events via ON DELETE CASCADE)
 * 3. Anonymise audit_log rows — null out actorUserId
 * 4. Write a final user.purged audit entry
 * 5. Delete storage files from disk
 */

import { db } from '@/lib/db/client'
import {
  users,
  drawings,
  auditLogs,
} from '@/lib/db/schema'
import { and, eq, lt, isNotNull } from 'drizzle-orm'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const STORAGE_ROOT = path.resolve(process.cwd(), 'storage')
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

async function resolveFilePath(storagePath: string): Promise<string> {
  return path.join(STORAGE_ROOT, storagePath)
}

async function purgeUser(user: typeof users.$inferSelect): Promise<void> {
  const userId = user.id
  console.log(`[purge] Starting hard-delete for user ${userId}`)

  // 1. Collect storage paths before cascade delete wipes drawing records
  const drawingRows = await db
    .select({ storagePath: drawings.storagePath, thumbnailPath: drawings.thumbnailPath })
    .from(drawings)
    .where(eq(drawings.parentUserId, userId))

  const filePaths: string[] = []
  for (const d of drawingRows) {
    filePaths.push(await resolveFilePath(d.storagePath))
    filePaths.push(await resolveFilePath(d.thumbnailPath))
  }

  // 2. Hard-delete user — CASCADE removes all child records
  await db.delete(users).where(eq(users.id, userId))
  console.log(`[purge] DB records deleted for user ${userId}`)

  // 3. Anonymise audit log rows (null out actorUserId to preserve action records)
  await db
    .update(auditLogs)
    .set({ actorUserId: null })
    .where(eq(auditLogs.actorUserId, userId))
  console.log(`[purge] Audit logs anonymised for user ${userId}`)

  // 4. Write final purge audit entry (system-initiated, no actor)
  await db.insert(auditLogs).values({
    id: randomUUID(),
    actorUserId: null,
    action: 'user.purged',
    targetType: 'user',
    targetId: userId,
    metadata: { drawingsDeleted: drawingRows.length },
    ip: null,
    userAgent: null,
  })

  // 5. Delete storage files
  let filesDeleted = 0
  for (const filePath of filePaths) {
    try {
      await rm(filePath, { force: true })
      filesDeleted++
    } catch (err) {
      console.warn(`[purge] Could not delete file ${filePath}:`, err)
    }
  }
  console.log(`[purge] Deleted ${filesDeleted} storage files for user ${userId}`)
}

async function main(): Promise<void> {
  const cutoff = new Date(Date.now() - SEVEN_DAYS_MS).toISOString()
  console.log(`[purge] Looking for accounts pending deletion before ${cutoff}`)

  const candidates = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.status, 'pending_deletion'),
        isNotNull(users.pendingDeletionAt),
        lt(users.pendingDeletionAt, cutoff),
      ),
    )

  console.log(`[purge] Found ${candidates.length} user(s) to purge`)

  let succeeded = 0
  let failed = 0

  for (const user of candidates) {
    try {
      await purgeUser(user)
      succeeded++
    } catch (err) {
      console.error(`[purge] Failed to purge user ${user.id}:`, err)
      failed++
    }
  }

  console.log(`[purge] Done. ${succeeded} purged, ${failed} failed.`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error('[purge] Fatal error:', err)
  process.exit(1)
})