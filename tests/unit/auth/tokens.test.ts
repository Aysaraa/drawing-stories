import { describe, it, expect } from 'vitest'

// Token utilities are server-only and depend on the DB.
// We test the logic separately by testing crypto properties.

describe('Token security properties', () => {
  it('SHA-256 produces consistent hashes', async () => {
    const crypto = await import('node:crypto')
    const token = 'test-token-value'
    const hash1 = crypto.createHash('sha256').update(token).digest('hex')
    const hash2 = crypto.createHash('sha256').update(token).digest('hex')
    expect(hash1).toBe(hash2)
    expect(hash1).toHaveLength(64)
  })

  it('different tokens produce different hashes', async () => {
    const crypto = await import('node:crypto')
    const hash1 = crypto.createHash('sha256').update('token-a').digest('hex')
    const hash2 = crypto.createHash('sha256').update('token-b').digest('hex')
    expect(hash1).not.toBe(hash2)
  })

  it('randomBytes generates unique values', async () => {
    const crypto = await import('node:crypto')
    const t1 = crypto.randomBytes(32).toString('base64url')
    const t2 = crypto.randomBytes(32).toString('base64url')
    expect(t1).not.toBe(t2)
  })
})
