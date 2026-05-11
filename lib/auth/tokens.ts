import 'server-only'
import crypto from 'node:crypto'
import { db } from '@/lib/db/client'
import { verificationTokens } from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'

/**
 * Token types — stored as a prefix on the `identifier` column to avoid
 * collisions between different token purposes while reusing the same table.
 */
const PREFIX = {
  emailVerification: 'verify:',
  passwordReset: 'reset:',
} as const

const TOKEN_BYTES = 32

/** Generate a cryptographically random URL-safe token */
function generateToken(): string {
  return crypto.randomBytes(TOKEN_BYTES).toString('base64url')
}

/** SHA-256 hash of a token for safe DB storage */
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// ─── Email Verification ───────────────────────────────────────────────────────

/**
 * Create a new email verification token for the given email address.
 * Deletes any existing token first to prevent stale tokens.
 * Returns the raw token (for inclusion in the verification link).
 */
export async function createVerificationToken(email: string): Promise<string> {
  const token = generateToken()
  const identifier = PREFIX.emailVerification + email
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h

  // Delete any existing token for this email
  await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.identifier, identifier))

  await db.insert(verificationTokens).values({
    identifier,
    token: hashToken(token),
    expires,
  })

  return token
}

/**
 * Verify an email verification token.
 * Returns the email address if valid, null otherwise.
 * Always deletes the token after use (one-time use).
 */
export async function verifyEmailToken(
  email: string,
  token: string,
): Promise<boolean> {
  const identifier = PREFIX.emailVerification + email
  const hashed = hashToken(token)

  const [row] = await db
    .select()
    .from(verificationTokens)
    .where(
      and(
        eq(verificationTokens.identifier, identifier),
        eq(verificationTokens.token, hashed),
      ),
    )
    .limit(1)

  if (!row) return false

  // Always delete — one-time use
  await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.identifier, identifier))

  // Check expiry (expires is now a Date from Drizzle)
  if (row.expires < new Date()) return false

  return true
}

// ─── Password Reset ───────────────────────────────────────────────────────────

/**
 * Create a password reset token. Expires in 1 hour.
 * Returns the raw token (for inclusion in the reset link).
 */
export async function createPasswordResetToken(email: string): Promise<string> {
  const token = generateToken()
  const identifier = PREFIX.passwordReset + email
  const expires = new Date(Date.now() + 60 * 60 * 1000) // 1h

  await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.identifier, identifier))

  await db.insert(verificationTokens).values({
    identifier,
    token: hashToken(token),
    expires,
  })

  return token
}

/**
 * Verify a password reset token.
 * Returns true if valid and not expired. Deletes the token after use.
 */
export async function verifyPasswordResetToken(
  email: string,
  token: string,
): Promise<boolean> {
  const identifier = PREFIX.passwordReset + email
  const hashed = hashToken(token)

  const [row] = await db
    .select()
    .from(verificationTokens)
    .where(
      and(
        eq(verificationTokens.identifier, identifier),
        eq(verificationTokens.token, hashed),
      ),
    )
    .limit(1)

  if (!row) return false

  await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.identifier, identifier))

  if (row.expires < new Date()) return false

  return true
}
