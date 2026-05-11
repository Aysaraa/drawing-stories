/**
 * Production database migration runner.
 * Uses only better-sqlite3 — no drizzle-orm needed at runtime.
 * Reads _journal.json and executes each SQL file directly.
 * Called by docker-entrypoint.sh on every container start (idempotent).
 */
import Database   from 'better-sqlite3'
import fs         from 'node:fs'
import path       from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const dbUrl = process.env.DATABASE_URL
if (!dbUrl) throw new Error('DATABASE_URL is not set')

const dbPath = dbUrl.replace(/^file:/, '')

// Ensure the database directory exists
fs.mkdirSync(path.dirname(dbPath), { recursive: true })

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// Create drizzle migrations tracking table (same schema drizzle uses)
db.exec(`
  CREATE TABLE IF NOT EXISTS __drizzle_migrations (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    hash      TEXT    NOT NULL UNIQUE,
    created_at INTEGER
  )
`)

const migrationsDir = path.join(__dirname, '../lib/db/migrations')
const journal       = JSON.parse(fs.readFileSync(path.join(migrationsDir, 'meta/_journal.json'), 'utf8'))

let applied = 0
for (const entry of journal.entries) {
  const alreadyRun = db.prepare('SELECT 1 FROM __drizzle_migrations WHERE hash = ?').get(entry.tag)
  if (alreadyRun) continue

  const sqlFile = path.join(migrationsDir, `${entry.tag}.sql`)
  const sql     = fs.readFileSync(sqlFile, 'utf8')

  db.transaction(() => {
    // drizzle uses "--> statement-breakpoint" as a separator
    const statements = sql.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean)
    for (const stmt of statements) db.exec(stmt)
    db.prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)').run(entry.tag, Date.now())
  })()

  console.log(`✅ Applied migration: ${entry.tag}`)
  applied++
}

if (applied === 0) console.log('✅ Database already up to date')
db.close()