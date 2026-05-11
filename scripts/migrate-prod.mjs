/**
 * Production database migration runner.
 * Uses drizzle-orm's built-in migrate() — no drizzle-kit needed at runtime.
 * Called by docker-entrypoint.sh on every container start (idempotent).
 */
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate }  from 'drizzle-orm/better-sqlite3/migrator'
import Database     from 'better-sqlite3'
import path         from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const dbUrl  = process.env.DATABASE_URL
if (!dbUrl) throw new Error('DATABASE_URL is not set')

const dbPath = dbUrl.replace(/^file:/, '')

const sqlite = new Database(dbPath)
sqlite.pragma('journal_mode = WAL')

const db = drizzle(sqlite)

const migrationsFolder = path.join(__dirname, '../lib/db/migrations')

migrate(db, { migrationsFolder })
console.log('✅ Migrations applied successfully')

sqlite.close()