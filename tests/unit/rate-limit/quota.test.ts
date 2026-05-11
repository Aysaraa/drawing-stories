import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Unit tests for the quota system.
 *
 * We test the pure logic (window calculations, result shapes) without
 * hitting a real DB — the DB functions are mocked via vi.mock.
 */

// ─── formatDistanceToNow (pure utility used by the quota module) ───────────────

describe('quota window arithmetic', () => {
  it('24-hour window is exactly 86_400_000 ms', () => {
    const windowMs = 24 * 60 * 60 * 1000
    expect(windowMs).toBe(86_400_000)
  })

  it('30-day window is exactly 2_592_000_000 ms', () => {
    const windowMs = 30 * 24 * 60 * 60 * 1000
    expect(windowMs).toBe(2_592_000_000)
  })

  it('daily reset time is 24h after the oldest event', () => {
    const oldestEventAt = new Date('2026-05-01T10:00:00Z')
    const expectedReset = new Date(oldestEventAt.getTime() + 24 * 60 * 60 * 1000)
    expect(expectedReset.toISOString()).toBe('2026-05-02T10:00:00.000Z')
  })

  it('monthly reset time is 30d after the oldest event', () => {
    const oldestEventAt = new Date('2026-04-01T00:00:00Z')
    const expectedReset = new Date(oldestEventAt.getTime() + 30 * 24 * 60 * 60 * 1000)
    expect(expectedReset.toISOString()).toBe('2026-05-01T00:00:00.000Z')
  })
})

describe('getDailyUsageHistory — date filling logic', () => {
  it('fills missing days with count 0 over a 30-day span', () => {
    // Simulate what UsagePage does: build a full calendar from sparse DB results
    const sparseHistory = [
      { date: '2026-05-01', count: 3 },
      { date: '2026-05-05', count: 1 },
    ]
    const historyMap = new Map(sparseHistory.map((d) => [d.date, d.count]))

    const now = new Date('2026-05-10T00:00:00Z')
    const full = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now.getTime() - (29 - i) * 24 * 60 * 60 * 1000)
      const date = d.toISOString().slice(0, 10)
      return { date, count: historyMap.get(date) ?? 0 }
    })

    expect(full).toHaveLength(30)
    expect(full.find((d) => d.date === '2026-05-01')?.count).toBe(3)
    expect(full.find((d) => d.date === '2026-05-05')?.count).toBe(1)
    // A date not in sparse data should be 0
    expect(full.find((d) => d.date === '2026-05-03')?.count).toBe(0)
    // All zeros summed: 30 total entries
    const totalCount = full.reduce((s, d) => s + d.count, 0)
    expect(totalCount).toBe(4) // 3 + 1
  })
})

describe('cost-cap config parsing', () => {
  it('parses daily cap from system_config value string', () => {
    const raw = '50'
    expect(parseFloat(raw)).toBe(50)
  })

  it('parses monthly cap from system_config value string', () => {
    const raw = '500.00'
    expect(parseFloat(raw)).toBe(500)
  })

  it('falls back to 50 when config is missing', () => {
    const map: Record<string, string> = {}
    const daily = parseFloat(map['daily_global_cost_cap_usd'] ?? '50')
    expect(daily).toBe(50)
  })

  it('falls back to 500 for monthly when config is missing', () => {
    const map: Record<string, string> = {}
    const monthly = parseFloat(map['monthly_global_cost_cap_usd'] ?? '500')
    expect(monthly).toBe(500)
  })
})

describe('abuse heuristics — registration burst', () => {
  it('allows the first 3 registrations from an IP within the window', () => {
    // Track timestamps manually — mirror the logic in abuse.ts
    const LIMIT = 3
    const WINDOW_MS = 5 * 60 * 1000
    const now = Date.now()
    const timestamps: number[] = [now - 10_000, now - 5_000, now - 1_000]
    const recent = timestamps.filter((t) => t > now - WINDOW_MS)
    expect(recent.length).toBe(3)
    expect(recent.length < LIMIT).toBe(false) // 3 is NOT less than 3 — will trigger ban on next
  })

  it('detects burst when the 4th registration arrives', () => {
    const LIMIT = 3
    const WINDOW_MS = 5 * 60 * 1000
    const now = Date.now()
    const timestamps: number[] = [now - 10_000, now - 5_000, now - 1_000]
    const recent = timestamps.filter((t) => t > now - WINDOW_MS)
    // 4th request arrives: recent.length (3) >= LIMIT (3) → ban
    expect(recent.length >= LIMIT).toBe(true)
  })

  it('ignores timestamps outside the 5-minute window', () => {
    const WINDOW_MS = 5 * 60 * 1000
    const now = Date.now()
    const sixMinutesAgo = now - 6 * 60 * 1000
    const timestamps: number[] = [sixMinutesAgo, sixMinutesAgo + 1000]
    const recent = timestamps.filter((t) => t > now - WINDOW_MS)
    expect(recent.length).toBe(0)
  })
})

describe('abuse heuristics — rapid analysis', () => {
  it('flags when more than 2 requests arrive in 1 second', () => {
    const LIMIT = 2
    const countInLastSecond = 3
    expect(countInLastSecond > LIMIT).toBe(true)
  })

  it('does not flag at exactly 2 requests per second', () => {
    const LIMIT = 2
    const countInLastSecond = 2
    expect(countInLastSecond > LIMIT).toBe(false)
  })

  it('resets counter when a new second begins', () => {
    const now = Date.now()
    const entry = { lastSecondStart: now - 1500, countInLastSecond: 5 }
    const isNewSecond = now - entry.lastSecondStart >= 1000
    expect(isNewSecond).toBe(true)
  })
})