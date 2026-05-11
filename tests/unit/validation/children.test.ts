import { describe, it, expect } from 'vitest'
import { createChildSchema, updateChildSchema, MAX_FILE_SIZE_BYTES, ALLOWED_MIME_TYPES } from '@/lib/validation/children'

const currentYear = new Date().getFullYear()

describe('createChildSchema', () => {
  const valid = {
    displayName: 'Alex',
    birthYear: currentYear - 5,
    genderHint: null,
    notes: null,
  }

  it('accepts a valid child profile', () => {
    const result = createChildSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })

  it('trims displayName whitespace', () => {
    const result = createChildSchema.safeParse({ ...valid, displayName: '  Alex  ' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.displayName).toBe('Alex')
  })

  it('rejects empty displayName', () => {
    const result = createChildSchema.safeParse({ ...valid, displayName: '' })
    expect(result.success).toBe(false)
  })

  it('rejects displayName over 100 characters', () => {
    const result = createChildSchema.safeParse({ ...valid, displayName: 'a'.repeat(101) })
    expect(result.success).toBe(false)
  })

  it('rejects birthYear too old (> 10 years ago)', () => {
    const result = createChildSchema.safeParse({ ...valid, birthYear: currentYear - 11 })
    expect(result.success).toBe(false)
  })

  it('rejects birthYear too recent (< 3 years ago)', () => {
    const result = createChildSchema.safeParse({ ...valid, birthYear: currentYear - 2 })
    expect(result.success).toBe(false)
  })

  it('accepts all valid genderHint values', () => {
    for (const g of ['boy', 'girl', 'prefer_not_to_say']) {
      const result = createChildSchema.safeParse({ ...valid, genderHint: g })
      expect(result.success).toBe(true)
    }
  })

  it('rejects notes over 500 characters', () => {
    const result = createChildSchema.safeParse({ ...valid, notes: 'a'.repeat(501) })
    expect(result.success).toBe(false)
  })

  it('accepts notes up to 500 characters', () => {
    const result = createChildSchema.safeParse({ ...valid, notes: 'a'.repeat(500) })
    expect(result.success).toBe(true)
  })
})

describe('updateChildSchema', () => {
  it('accepts an empty object (all fields optional)', () => {
    const result = updateChildSchema.safeParse({})
    expect(result.success).toBe(true)
  })

  it('accepts a partial update with just displayName', () => {
    const result = updateChildSchema.safeParse({ displayName: 'Jordan' })
    expect(result.success).toBe(true)
  })
})

describe('upload constants', () => {
  it('MAX_FILE_SIZE_BYTES is 10 MB', () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(10 * 1024 * 1024)
  })

  it('ALLOWED_MIME_TYPES includes all expected types', () => {
    expect(ALLOWED_MIME_TYPES.has('image/jpeg')).toBe(true)
    expect(ALLOWED_MIME_TYPES.has('image/png')).toBe(true)
    expect(ALLOWED_MIME_TYPES.has('image/webp')).toBe(true)
    expect(ALLOWED_MIME_TYPES.has('image/heic')).toBe(true)
  })

  it('ALLOWED_MIME_TYPES rejects executables', () => {
    expect(ALLOWED_MIME_TYPES.has('application/x-msdownload')).toBe(false)
    expect(ALLOWED_MIME_TYPES.has('application/octet-stream')).toBe(false)
    expect(ALLOWED_MIME_TYPES.has('text/html')).toBe(false)
  })
})