import 'server-only'
import argon2 from 'argon2'

/**
 * Hash a password using argon2id.
 * argon2id is the recommended variant — resists both side-channel and
 * GPU-based attacks.
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MiB
    timeCost: 3,
    parallelism: 4,
  })
}

/**
 * Verify a plaintext password against a stored argon2id hash.
 * Returns true if they match, false otherwise.
 * Safe against timing attacks — argon2 uses constant-time comparison.
 */
export async function verifyPassword(
  hash: string,
  password: string,
): Promise<boolean> {
  try {
    return await argon2.verify(hash, password)
  } catch {
    // argon2.verify throws on malformed hashes — treat as mismatch
    return false
  }
}
