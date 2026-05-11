import { describe, it, expect, vi } from 'vitest'

// Mock the DB client so lib/env.ts is never evaluated in this test worker.
// We only test the pure in-memory rate-limiting logic here.
vi.mock('@/lib/db/client', () => ({
  db: {
    insert: () => ({ values: () => Promise.resolve() }),
  },
}))

import { checkIpRateLimit } from '@/lib/rate-limit/ip'

// Use unique endpoint names to isolate each test from shared LRU cache state.
let counter = 0
function uniqueEndpoint() {
  return `test-endpoint-${++counter}`
}

describe('checkIpRateLimit', () => {
  it('allows requests under the limit', () => {
    const config = { limit: 3, windowMs: 60_000, endpoint: uniqueEndpoint() }
    expect(checkIpRateLimit('1.2.3.4', config).allowed).toBe(true)
    expect(checkIpRateLimit('1.2.3.4', config).allowed).toBe(true)
    expect(checkIpRateLimit('1.2.3.4', config).allowed).toBe(true)
  })

  it('blocks after the limit is reached', () => {
    const config = { limit: 2, windowMs: 60_000, endpoint: uniqueEndpoint() }
    checkIpRateLimit('1.2.3.5', config)
    checkIpRateLimit('1.2.3.5', config)
    const result = checkIpRateLimit('1.2.3.5', config)
    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
    expect(result.retryAfter).toBeGreaterThan(0)
  })

  it('different IPs have independent limits', () => {
    const config = { limit: 1, windowMs: 60_000, endpoint: uniqueEndpoint() }
    checkIpRateLimit('10.0.0.1', config) // exhaust limit for .1
    expect(checkIpRateLimit('10.0.0.1', config).allowed).toBe(false)
    expect(checkIpRateLimit('10.0.0.2', config).allowed).toBe(true)
  })

  it('decrements remaining count correctly', () => {
    const config = { limit: 5, windowMs: 60_000, endpoint: uniqueEndpoint() }
    const r1 = checkIpRateLimit('9.9.9.9', config)
    expect(r1.remaining).toBe(4)
    const r2 = checkIpRateLimit('9.9.9.9', config)
    expect(r2.remaining).toBe(3)
  })
})
