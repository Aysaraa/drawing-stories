import 'server-only'
import crypto from 'node:crypto'
import { env } from '@/lib/env'

/**
 * Application-level envelope encryption using AES-256-GCM.
 *
 * Format of ciphertext string (base64-encoded):
 *   [12-byte IV][16-byte auth tag][N-byte encrypted data]
 *
 * Key rotation strategy (not yet implemented — design notes):
 *   - When rotating, add a `v:` prefix to the ciphertext (e.g. "v1:base64data")
 *   - Maintain old keys in ENCRYPTION_KEY_PREV env var
 *   - decrypt() tries current key first, falls back to previous key
 *   - Run a one-time migration script to re-encrypt all rows with the new key
 *   - Remove ENCRYPTION_KEY_PREV once migration is complete
 */

const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12 // 96-bit IV — recommended for GCM
const TAG_BYTES = 16 // 128-bit auth tag — GCM default

function getKey(): Buffer {
  return Buffer.from(env.ENCRYPTION_KEY, 'hex')
}

/**
 * Encrypt a plaintext string.
 * Returns a base64-encoded string containing IV + auth tag + ciphertext.
 */
export function encrypt(plaintext: string): string {
  const key = getKey()
  const iv = crypto.randomBytes(IV_BYTES)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  // Pack: IV (12) + authTag (16) + encrypted (N)
  const packed = Buffer.concat([iv, authTag, encrypted])
  return packed.toString('base64')
}

/**
 * Decrypt a ciphertext produced by encrypt().
 * Throws if the auth tag is invalid (data tampered or wrong key).
 */
export function decrypt(ciphertext: string): string {
  const key = getKey()
  const packed = Buffer.from(ciphertext, 'base64')

  if (packed.length < IV_BYTES + TAG_BYTES) {
    throw new Error('Ciphertext too short — possibly corrupted')
  }

  const iv = packed.subarray(0, IV_BYTES)
  const authTag = packed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES)
  const encrypted = packed.subarray(IV_BYTES + TAG_BYTES)

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)

  return decipher.update(encrypted) + decipher.final('utf8')
}
