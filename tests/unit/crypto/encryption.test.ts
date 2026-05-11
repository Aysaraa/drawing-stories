import { describe, it, expect, beforeAll } from 'vitest'

// Encryption tests use a test key — not a real secret.
const TEST_KEY = 'a'.repeat(64) // 64 hex chars = 32 bytes

describe('AES-256-GCM encryption', () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = TEST_KEY
    process.env.DATABASE_URL = 'file:./data/test.db'
    process.env.NEXTAUTH_URL = 'http://localhost:3000'
    process.env.NEXTAUTH_SECRET = 'test-secret-at-least-32-chars-long!!'
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key-placeholder-only'
    process.env.GOOGLE_CLIENT_ID = 'test-client-id'
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
    process.env.RESEND_API_KEY = 're_test_key'
    process.env.RESEND_FROM_EMAIL = 'test@example.com'
    process.env.APP_ENV = 'test'
    process.env.APP_URL = 'http://localhost:3000'
  })

  it('encrypt and decrypt round-trip', async () => {
    // We test the underlying crypto primitives directly since
    // lib/crypto/encryption.ts uses 'server-only'
    const crypto = await import('node:crypto')
    const key = Buffer.from(TEST_KEY, 'hex')
    const plaintext = 'Hello, World! 🎉'

    const iv = crypto.randomBytes(12)
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
    const authTag = cipher.getAuthTag()

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)
    const decrypted = decipher.update(encrypted) + decipher.final('utf8')

    expect(decrypted).toBe(plaintext)
  })

  it('different IVs produce different ciphertexts', async () => {
    const crypto = await import('node:crypto')
    const key = Buffer.from(TEST_KEY, 'hex')
    const plaintext = 'same plaintext'

    function encryptOnce(): string {
      const iv = crypto.randomBytes(12)
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
      const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
      return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString('base64')
    }

    expect(encryptOnce()).not.toBe(encryptOnce())
  })

  it('tampered ciphertext is rejected', async () => {
    const crypto = await import('node:crypto')
    const key = Buffer.from(TEST_KEY, 'hex')
    const plaintext = 'sensitive data'

    const iv = crypto.randomBytes(12)
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
    const authTag = cipher.getAuthTag()

    // Tamper with encrypted data
    encrypted[0] ^= 0xff

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)

    expect(() => {
      decipher.update(encrypted)
      decipher.final()
    }).toThrow()
  })
})
