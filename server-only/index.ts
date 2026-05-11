/**
 * This file is intentionally empty.
 *
 * Modules that must NEVER reach the client bundle should start with:
 *   import 'server-only'
 *
 * The `server-only` package (from Next.js) causes a build-time error
 * if the importing module is included in a client bundle.
 *
 * Required for: lib/ai/client.ts, lib/crypto/encryption.ts,
 * lib/crypto/hashing.ts, any file reading GEMINI_API_KEY,
 * ENCRYPTION_KEY, or other secrets.
 */

export {}
