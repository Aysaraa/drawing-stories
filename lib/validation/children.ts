import { z } from 'zod'

const currentYear = new Date().getFullYear()
// Children on this platform are ages 3–10
const MIN_BIRTH_YEAR = currentYear - 10
const MAX_BIRTH_YEAR = currentYear - 3

// ─── Child profile ────────────────────────────────────────────────────────────

export const createChildSchema = z.object({
  displayName: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters')
    .trim(),
  birthYear: z
    .number()
    .int()
    .min(MIN_BIRTH_YEAR, `Birth year must be ${MIN_BIRTH_YEAR} or later`)
    .max(MAX_BIRTH_YEAR, `Child must be at least 3 years old`),
  genderHint: z
    .enum(['boy', 'girl', 'prefer_not_to_say'])
    .optional()
    .nullable(),
  notes: z
    .string()
    .max(500, 'Notes must be at most 500 characters')
    .trim()
    .optional()
    .nullable(),
})

export type CreateChildInput = z.infer<typeof createChildSchema>

export const updateChildSchema = createChildSchema.partial()
export type UpdateChildInput = z.infer<typeof updateChildSchema>

// ─── Upload ───────────────────────────────────────────────────────────────────

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
])

export const uploadSchema = z.object({
  childId: z.string().uuid('Invalid child ID'),
})