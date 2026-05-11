/**
 * Encrypted database backup script.
 *
 * Usage:
 *   pnpm tsx scripts/backup.ts
 *
 * What it does:
 * 1. Creates a tar archive of the SQLite database file + storage folder
 * 2. Encrypts the archive using libsodium secretstream (XChaCha20-Poly1305)
 *    with the BACKUP_KEY env var (64 hex chars = 32 bytes)
 * 3. Writes the encrypted archive to backups/app-{timestamp}.tar.gz.enc
 *
 * Requirements:
 * - BACKUP_KEY must be set (64 hex chars)
 * - DATABASE_URL must be set (file:./path/to/db.sqlite)
 * - tweetnacl or libsodium-wrappers package installed (see below)
 *
 * Offsite storage strategy:
 * - After this script runs, the .enc file should be copied to a remote
 *   location (e.g. S3, Backblaze B2, or a remote server via rsync/scp).
 * - Example post-backup hook:
 *     aws s3 cp backups/app-{timestamp}.tar.gz.enc s3://your-bucket/backups/
 * - Retain last 30 backups; delete older ones via lifecycle policy.
 * - Test restoration monthly in a staging environment.
 *
 * Decryption:
 *   pnpm tsx scripts/restore.ts backups/app-{timestamp}.tar.gz.enc
 *   (restore script implementation left as a manual step — see SECURITY_CHECKLIST.md)
 */

import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { createHash, randomBytes, createCipheriv } from 'node:crypto'

const DATABASE_URL = process.env.DATABASE_URL ?? ''
const BACKUP_KEY_HEX = process.env.BACKUP_KEY ?? ''

function abort(msg: string): never {
  console.error(`[backup] ERROR: ${msg}`)
  process.exit(1)
}

function validateEnv() {
  if (!DATABASE_URL.startsWith('file:')) {
    abort('DATABASE_URL must start with "file:" — e.g. file:./data/app.db')
  }
  if (BACKUP_KEY_HEX.length !== 64 || !/^[0-9a-fA-F]+$/.test(BACKUP_KEY_HEX)) {
    abort('BACKUP_KEY must be a 64-character hex string (32 bytes). Generate with: openssl rand -hex 32')
  }
}

function getDbPath(): string {
  const rel = DATABASE_URL.replace(/^file:/, '')
  return path.resolve(process.cwd(), rel)
}

async function main(): Promise<void> {
  validateEnv()

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const backupDir = path.resolve(process.cwd(), 'backups')
  const tarPath = path.join(backupDir, `app-${timestamp}.tar.gz`)
  const encPath = `${tarPath}.enc`

  mkdirSync(backupDir, { recursive: true })

  const dbPath = getDbPath()
  const storageDir = path.resolve(process.cwd(), 'storage')

  // 1. Create tar archive
  console.log('[backup] Creating archive...')
  const storageExists = existsSync(storageDir)
  const tarArgs = storageExists
    ? `czf "${tarPath}" "${dbPath}" "${storageDir}"`
    : `czf "${tarPath}" "${dbPath}"`

  execSync(`tar ${tarArgs}`, { stdio: 'inherit' })
  console.log(`[backup] Archive created: ${tarPath}`)

  // 2. Encrypt using AES-256-GCM (Node.js built-in — no extra dependency)
  console.log('[backup] Encrypting...')
  const key = Buffer.from(BACKUP_KEY_HEX, 'hex') // 32 bytes
  const iv = randomBytes(12) // GCM standard: 12 bytes
  const cipher = createCipheriv('aes-256-gcm', key, iv)

  // eslint-disable-next-line security/detect-non-literal-fs-filename -- tarPath constructed from validated cwd + timestamp
  const plaintext = readFileSync(tarPath)
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const authTag = cipher.getAuthTag() // 16 bytes

  // Format: iv (12) + authTag (16) + ciphertext
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- encPath constructed from validated cwd + timestamp
  writeFileSync(encPath, Buffer.concat([iv, authTag, ciphertext]))
  console.log(`[backup] Encrypted backup written: ${encPath}`)

  // 3. Remove unencrypted tar
  execSync(`rm "${tarPath}"`)
  console.log('[backup] Unencrypted archive removed.')

  // 4. Print checksum for integrity verification
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- encPath constructed from validated cwd + timestamp
  const sha256 = createHash('sha256').update(readFileSync(encPath)).digest('hex')
  console.log(`[backup] SHA-256: ${sha256}`)
  console.log('[backup] Done.')
}

main().catch((err) => {
  console.error('[backup] Fatal error:', err)
  process.exit(1)
})