import { z } from 'zod'

// ─── Common password blocklist ────────────────────────────────────────────────
// Covers the most frequently used weak passwords. Not meant to be exhaustive —
// combine with the structural rules below for effective protection.

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', 'password1234', 'password12345',
  '123456789', '1234567890', '12345678', '1234567', '123456',
  'qwerty123', 'qwerty1', 'qwerty', 'abc123', 'abcdef',
  'iloveyou', 'admin123', 'admin', 'letmein', 'welcome',
  'monkey123', 'dragon', 'master', 'sunshine', 'princess',
  'superman', 'batman', 'shadow', 'michael', 'charlie',
  'football', 'baseball', 'soccer', 'hockey', 'jordan',
  'trustno1', 'hunter2', 'passw0rd', 'p@ssword', 'p@ssw0rd',
  'login', 'access', 'hello', 'hello123', 'test1234',
  'guest', 'guest123', 'user', 'user1234', 'changeme',
  'passme', 'password!', '1q2w3e4r', '1qaz2wsx', 'q1w2e3r4',
  'zaq1zaq1', 'qweasdzxc', 'qazwsx', '654321', '11111111',
  '00000000', '12344321', '87654321', 'password01', 'pass1234',
  'summer', 'winter', 'spring', 'autumn', 'january',
  'birthday', 'iloveu', 'lovely', 'cute', 'angel',
  'monkey', 'dragon1', 'nintendo', 'pokemon', 'minecraft',
])

// ─── Password schema ──────────────────────────────────────────────────────────

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one digit')
  .regex(
    /[^a-zA-Z0-9]/,
    'Password must contain at least one special character',
  )
  .refine(
    (val) => !COMMON_PASSWORDS.has(val.toLowerCase()),
    'This password is too common. Please choose a more unique password.',
  )

// ─── Registration ─────────────────────────────────────────────────────────────

export const registerSchema = z
  .object({
    email: z
      .string()
      .email('Please enter a valid email address')
      .toLowerCase()
      .max(254),
    password: passwordSchema,
    confirmPassword: z.string(),
    name: z
      .string()
      .min(1, 'Please enter your name')
      .max(100, 'Name must be at most 100 characters')
      .trim(),
    adultConfirmation: z.literal(true, {
      message: 'You must confirm you are the parent or legal guardian',
    }),
    privacyConsent: z.literal(true, {
      message: 'You must accept the privacy policy to continue',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type RegisterInput = z.infer<typeof registerSchema>

// ─── Login ────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().max(254),
  password: z.string().min(1, 'Password is required').max(128),
})

export type LoginInput = z.infer<typeof loginSchema>

// ─── Forgot password ──────────────────────────────────────────────────────────

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().max(254),
})

// ─── Reset password ───────────────────────────────────────────────────────────

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
