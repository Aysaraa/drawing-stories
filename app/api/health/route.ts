import { NextResponse } from 'next/server'
import { db } from '@/lib/db/client'
import { sql } from 'drizzle-orm'
import { env } from '@/lib/env'
import { statfs } from 'node:fs/promises'
import path from 'node:path'

/**
 * GET /api/health
 *
 * Checks:
 * - Database: runs a lightweight ping query
 * - Disk: warns if storage folder > 80% full
 * - Anthropic: cached HEAD probe (60s TTL)
 *
 * Returns 200 with { status: 'ok', checks: {...} } when healthy.
 * Returns 503 with { status: 'degraded', checks: {...} } if any check fails.
 */

// In-memory Anthropic health cache
let anthropicCacheAt = 0
let anthropicCacheOk = false

async function checkDb(): Promise<{ ok: boolean; latencyMs: number }> {
  const start = Date.now()
  try {
    await db.run(sql`SELECT 1`)
    return { ok: true, latencyMs: Date.now() - start }
  } catch {
    return { ok: false, latencyMs: Date.now() - start }
  }
}

async function checkDisk(): Promise<{ ok: boolean; usedPct: number | null }> {
  try {
    const storagePath = path.resolve(process.cwd(), 'storage')
    const stats = await statfs(storagePath)
    const total = stats.blocks * stats.bsize
    const free = stats.bfree * stats.bsize
    const usedPct = total > 0 ? Math.round(((total - free) / total) * 100) : 0
    return { ok: usedPct < 80, usedPct }
  } catch {
    // storage directory may not exist in dev — not a fatal failure
    return { ok: true, usedPct: null }
  }
}

async function checkAnthropic(): Promise<{ ok: boolean; cached: boolean }> {
  const now = Date.now()
  if (now - anthropicCacheAt < 60_000) {
    return { ok: anthropicCacheOk, cached: true }
  }
  try {
    const res = await fetch('https://api.anthropic.com', {
      method: 'HEAD',
      signal: AbortSignal.timeout(5000),
    })
    anthropicCacheOk = res.status < 500
    anthropicCacheAt = now
    return { ok: anthropicCacheOk, cached: false }
  } catch {
    anthropicCacheOk = false
    anthropicCacheAt = now
    return { ok: false, cached: false }
  }
}

export const dynamic = 'force-dynamic'

export async function GET() {
  const [dbResult, diskResult, anthropicResult] = await Promise.all([
    checkDb(),
    checkDisk(),
    checkAnthropic(),
  ])

  const healthy = dbResult.ok && diskResult.ok && anthropicResult.ok

  const body = {
    status: healthy ? 'ok' : 'degraded',
    env: env.APP_ENV,
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        ok: dbResult.ok,
        latencyMs: dbResult.latencyMs,
      },
      disk: {
        ok: diskResult.ok,
        usedPct: diskResult.usedPct,
        warning: !diskResult.ok ? 'Disk usage above 80%' : undefined,
      },
      anthropic: {
        ok: anthropicResult.ok,
        cached: anthropicResult.cached,
      },
    },
  }

  return NextResponse.json(body, { status: healthy ? 200 : 503 })
}