import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { logger } from '@/lib/logger'

/**
 * CSRF protection via the double-submit cookie pattern.
 *
 * How it works:
 * 1. GET requests to any form page set a __csrf cookie (httpOnly=false so JS can read it)
 * 2. The form includes the token value in the x-csrf-token header (or hidden field)
 * 3. POST/PATCH/DELETE requests verify that the cookie value matches the header
 *
 * Auth.js handles CSRF for its own routes. This module protects all custom
 * POST/PATCH/DELETE API endpoints.
 *
 * Note: This is defense-in-depth. SameSite=Lax on the session cookie already
 * mitigates most CSRF for modern browsers. Double-submit adds an extra layer.
 */

const CSRF_COOKIE = '__csrf'
const CSRF_HEADER = 'x-csrf-token'
const TOKEN_BYTES = 32

export function generateCsrfToken(): string {
  return crypto.randomBytes(TOKEN_BYTES).toString('hex')
}

/**
 * Set a CSRF token cookie on a response.
 * The cookie is NOT httpOnly so that client-side JS can read it and include
 * it in the x-csrf-token request header.
 */
export function setCsrfCookie(response: NextResponse, token: string): void {
  response.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false, // Must be readable by JS
    sameSite: 'lax',
    path: '/',
    secure: process.env.APP_ENV === 'production',
    maxAge: 60 * 60, // 1 hour
  })
}

/**
 * Verify that the request's x-csrf-token header matches the __csrf cookie.
 * Returns true if valid, false if the check fails.
 *
 * Call this in POST/PATCH/DELETE handlers before processing the body.
 */
export function verifyCsrfToken(req: NextRequest): boolean {
  const cookieToken = req.cookies.get(CSRF_COOKIE)?.value
  const headerToken = req.headers.get(CSRF_HEADER)

  if (!cookieToken || !headerToken) {
    logger.warn({ path: req.nextUrl.pathname }, 'CSRF token missing')
    return false
  }

  // Constant-time comparison to prevent timing attacks
  const cookieBuf = Buffer.from(cookieToken)
  const headerBuf = Buffer.from(headerToken)

  if (cookieBuf.length !== headerBuf.length) {
    logger.warn({ path: req.nextUrl.pathname }, 'CSRF token length mismatch')
    return false
  }

  const valid = crypto.timingSafeEqual(cookieBuf, headerBuf)
  if (!valid) {
    logger.warn({ path: req.nextUrl.pathname }, 'CSRF token invalid')
  }
  return valid
}

/**
 * Middleware wrapper for route handlers that require CSRF validation.
 *
 * Usage:
 *   export async function POST(req: NextRequest) {
 *     return withCsrf(req, async () => { ... })
 *   }
 */
export async function withCsrf(
  req: NextRequest,
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  if (!verifyCsrfToken(req)) {
    return NextResponse.json(
      { error: 'Invalid or missing CSRF token' },
      { status: 403 },
    )
  }
  return handler()
}
