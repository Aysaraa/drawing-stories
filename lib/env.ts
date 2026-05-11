import { z } from 'zod'

/**
 * All environment variable access MUST go through this module.
 * Never read process.env directly elsewhere in the codebase.
 *
 * This module fails fast at startup with a clear error message
 * if any required variable is missing or malformed.
 */

const envSchema = z.object({
  // Database
  DATABASE_URL: z
    .string()
    .min(1)
    .regex(/^file:/, 'DATABASE_URL must start with "file:"'),

  // Auth.js
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32, 'NEXTAUTH_SECRET must be at least 32 characters'),

  // Google Gemini — server-only, never use NEXT_PUBLIC_ prefix
  GEMINI_API_KEY: z.string().min(10, 'GEMINI_API_KEY is required'),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),

  // Email (Resend)
  RESEND_API_KEY: z.string().startsWith('re_', {
    message: 'RESEND_API_KEY must start with re_',
  }),
  RESEND_FROM_EMAIL: z.string().email(),

  // Encryption — must be 64 hex chars (32 bytes for AES-256)
  ENCRYPTION_KEY: z
    .string()
    .length(64, 'ENCRYPTION_KEY must be 64 hex characters (32 bytes)')
    .regex(/^[0-9a-fA-F]+$/, 'ENCRYPTION_KEY must be a hex string'),

  // Application
  APP_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  APP_URL: z.string().url(),

  // Optional
  BACKUP_KEY: z.string().optional(),
  SENTRY_DSN: z.string().url().optional(),
  // Trusted proxy count for x-forwarded-for parsing (default: 1)
  TRUSTED_PROXY_COUNT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .default(1),
})

function validateEnv() {
  const parsed = envSchema.safeParse(process.env)

  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors
    const messages = Object.entries(errors)
      .map(([key, msgs]) => `  ${key}: ${msgs?.join(', ')}`)
      .join('\n')

    throw new Error(
      `\n\n❌ Invalid environment variables:\n${messages}\n\nCheck your .env.local file against .env.example\n`,
    )
  }

  return parsed.data
}

export const env = validateEnv()
export type Env = typeof env
