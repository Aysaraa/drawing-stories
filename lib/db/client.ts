import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import * as schema from './schema'
import { env } from '@/lib/env'

// Parse file path from DATABASE_URL (format: "file:./data/app.db")
const dbPath = env.DATABASE_URL.replace(/^file:/, '')

// Ensure the data directory exists before opening the database
fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true })

const sqlite = new Database(dbPath)

// Enable WAL mode for better concurrent read performance
sqlite.pragma('journal_mode = WAL')
// Enable foreign key enforcement — SQLite disables it by default
sqlite.pragma('foreign_keys = ON')

export const db = drizzle(sqlite, { schema })
