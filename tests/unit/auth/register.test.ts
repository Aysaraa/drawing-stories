import { describe, it, expect } from 'vitest'
import { registerSchema, passwordSchema } from '@/lib/validation/auth'

// Unit tests for the register validation schema and password rules.
// Integration tests for the full register endpoint would require a test DB
// and are covered in e2e tests.

describe('registerSchema', () => {
  const validInput = {
    email: 'parent@example.com',
    password: 'SecurePass1!',
    confirmPassword: 'SecurePass1!',
    name: 'Test Parent',
    adultConfirmation: true,
    privacyConsent: true,
  }

  it('accepts valid input', () => {
    const result = registerSchema.safeParse(validInput)
    expect(result.success).toBe(true)
  })

  it('rejects invalid email', () => {
    const result = registerSchema.safeParse({ ...validInput, email: 'not-an-email' })
    expect(result.success).toBe(false)
    expect(result.error?.flatten().fieldErrors.email).toBeDefined()
  })

  it('rejects mismatched passwords', () => {
    const result = registerSchema.safeParse({
      ...validInput,
      confirmPassword: 'DifferentPass1!',
    })
    expect(result.success).toBe(false)
    expect(result.error?.flatten().fieldErrors.confirmPassword).toBeDefined()
  })

  it('rejects when adult confirmation is false', () => {
    const result = registerSchema.safeParse({
      ...validInput,
      adultConfirmation: false,
    })
    expect(result.success).toBe(false)
  })

  it('rejects when privacy consent is false', () => {
    const result = registerSchema.safeParse({
      ...validInput,
      privacyConsent: false,
    })
    expect(result.success).toBe(false)
  })

  it('lowercases email', () => {
    const result = registerSchema.safeParse({
      ...validInput,
      email: 'PARENT@EXAMPLE.COM',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.email).toBe('parent@example.com')
  })
})

describe('passwordSchema', () => {
  it('accepts a valid strong password', () => {
    expect(passwordSchema.safeParse('SecurePass1!').success).toBe(true)
  })

  it('rejects passwords shorter than 10 characters', () => {
    expect(passwordSchema.safeParse('Short1!').success).toBe(false)
  })

  it('rejects passwords without uppercase', () => {
    expect(passwordSchema.safeParse('alllower1!').success).toBe(false)
  })

  it('rejects passwords without a digit', () => {
    expect(passwordSchema.safeParse('NoDigitsHere!').success).toBe(false)
  })

  it('rejects passwords without a special character', () => {
    expect(passwordSchema.safeParse('NoSpecial12').success).toBe(false)
  })

  it('rejects common passwords', () => {
    expect(passwordSchema.safeParse('password').success).toBe(false)
    expect(passwordSchema.safeParse('Password1!'.toLowerCase()).success).toBe(false)
  })

  it('rejects passwords longer than 128 characters', () => {
    const tooLong = 'A1!'.repeat(50) // 150 chars
    expect(passwordSchema.safeParse(tooLong).success).toBe(false)
  })
})
