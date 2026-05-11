import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { resolveStoragePath } from '@/lib/storage/local'
import path from 'node:path'

describe('resolveStoragePath', () => {
  const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'drawings')

  it('resolves a valid userId/uuid.webp path', () => {
    const result = resolveStoragePath('user-123/abc.webp')
    expect(result).toBe(path.join(STORAGE_ROOT, 'user-123', 'abc.webp'))
  })

  it('resolves a valid thumbnail path', () => {
    const result = resolveStoragePath('user-123/abc.thumb.webp')
    expect(result).toBe(path.join(STORAGE_ROOT, 'user-123', 'abc.thumb.webp'))
  })

  it('throws on path traversal attempt (..)', () => {
    expect(() => resolveStoragePath('../../etc/passwd')).toThrow('Path traversal detected')
  })

  it('throws on absolute path injection', () => {
    // path.resolve('/etc/passwd') would resolve outside STORAGE_ROOT
    expect(() => resolveStoragePath('/etc/passwd')).toThrow('Path traversal detected')
  })
})

describe('upload — executable magic byte detection', () => {
  const EXECUTABLE_SIGNATURES = [
    { name: 'MZ (Windows PE)', bytes: Buffer.from([0x4d, 0x5a]) },
    { name: 'ELF (Linux)', bytes: Buffer.from([0x7f, 0x45, 0x4c, 0x46]) },
    { name: 'Mach-O fat binary', bytes: Buffer.from([0xca, 0xfe, 0xba, 0xbe]) },
  ]

  function hasExecutableSignature(buf: Buffer): boolean {
    const signatures = [
      Buffer.from([0x4d, 0x5a]),
      Buffer.from([0x7f, 0x45, 0x4c, 0x46]),
      Buffer.from([0xca, 0xfe, 0xba, 0xbe]),
      Buffer.from([0xfe, 0xed, 0xfa, 0xce]),
      Buffer.from([0xfe, 0xed, 0xfa, 0xcf]),
      Buffer.from([0xce, 0xfa, 0xed, 0xfe]),
      Buffer.from([0xcf, 0xfa, 0xed, 0xfe]),
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    ]
    return signatures.some(
      (sig) => buf.length >= sig.length && buf.subarray(0, sig.length).equals(sig),
    )
  }

  for (const { name, bytes } of EXECUTABLE_SIGNATURES) {
    it(`detects ${name} signature`, () => {
      const buf = Buffer.concat([bytes, Buffer.from('padding data here')])
      expect(hasExecutableSignature(buf)).toBe(true)
    })
  }

  it('does not flag a valid JPEG header', () => {
    // JPEG magic bytes: FF D8 FF
    const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
    expect(hasExecutableSignature(jpegBuf)).toBe(false)
  })

  it('does not flag a valid PNG header', () => {
    // PNG magic bytes: 89 50 4E 47
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect(hasExecutableSignature(pngBuf)).toBe(false)
  })

  it('does not flag a valid WebP header', () => {
    // WebP: RIFF (52 49 46 46) + size + WEBP
    const webpBuf = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
    expect(hasExecutableSignature(webpBuf)).toBe(false)
  })
})