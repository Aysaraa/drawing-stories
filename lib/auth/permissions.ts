import 'server-only'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'UNAUTHENTICATED'
      | 'FORBIDDEN'
      | 'OWNERSHIP_VIOLATION'
      | 'SUSPENDED'
      | 'UNVERIFIED',
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

/**
 * Returns the current session user, or null if unauthenticated.
 * Safe to call from any Server Component or Route Handler.
 */
export async function getCurrentUser() {
  const session = await auth()
  return session?.user ?? null
}

/**
 * Returns the current session user.
 * Throws AuthError('UNAUTHENTICATED') if not signed in.
 * Call from API routes; catch and return 401.
 */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) {
    throw new AuthError('Authentication required', 'UNAUTHENTICATED')
  }
  if (user.status === 'suspended' || user.status === 'pending_deletion') {
    throw new AuthError('Account suspended', 'SUSPENDED')
  }
  return user
}

/**
 * Returns the current user if they are an admin.
 * Throws AuthError if not signed in or not an admin.
 */
export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== 'admin') {
    throw new AuthError('Admin access required', 'FORBIDDEN')
  }
  return user
}

/**
 * Asserts that the current user owns a resource.
 * Throws AuthError('OWNERSHIP_VIOLATION') if the IDs don't match.
 * Admins bypass the check.
 */
export async function requireOwnership(resourceUserId: string) {
  const user = await requireUser()
  if (user.role === 'admin') return user
  if (!user.id || user.id !== resourceUserId) {
    throw new AuthError('You do not own this resource', 'OWNERSHIP_VIOLATION')
  }
  return user
}

/**
 * Redirect helpers for Server Components (not Route Handlers).
 * These call redirect() which throws internally — do not wrap in try/catch.
 */
export async function requireAuthOrRedirect(callbackUrl?: string) {
  const user = await getCurrentUser()
  if (!user) {
    const url = callbackUrl
      ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
      : '/login'
    redirect(url)
  }
  return user
}

/**
 * Convert an AuthError to the appropriate HTTP status code.
 */
export function authErrorToStatus(err: AuthError): number {
  switch (err.code) {
    case 'UNAUTHENTICATED':
      return 401
    case 'FORBIDDEN':
    case 'OWNERSHIP_VIOLATION':
      return 403
    case 'SUSPENDED':
      return 403
    case 'UNVERIFIED':
      return 403
    default:
      return 403
  }
}
