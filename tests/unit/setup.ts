// Global test setup for Vitest unit tests.
// Runs before each test file.
//
// Load .env.local so that server-only modules (lib/env.ts, lib/db/client.ts)
// can validate and read their required environment variables.

import { config } from 'dotenv'
import path from 'node:path'

config({
  path: path.resolve(process.cwd(), '.env.local'),
  override: false, // don't override vars already set in CI
})
