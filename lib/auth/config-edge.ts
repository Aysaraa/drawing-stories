/**
 * Edge-compatible auth config for proxy.ts (middleware).
 *
 * This config intentionally has NO database adapter and NO providers.
 * It only defines routing rules via the `authorized` callback, which
 * the edge runtime can execute using the signed session cookie + NEXTAUTH_SECRET.
 *
 * Full config (with adapter, providers, DB callbacks) lives in lib/auth/config.ts.
 */
import type { NextAuthConfig } from 'next-auth'
import { NextResponse } from 'next/server'

const CSRF_COOKIE = '__csrf'

async function generateCsrfToken(): Promise<string> {
  const buf = new Uint8Array(32)
  crypto.getRandomValues(buf)
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Returns a NextResponse.next() with the CSRF cookie set if missing. */
async function allowWithCsrf(req: { cookies: { get: (n: string) => { value: string } | undefined }, nextUrl: URL }): Promise<NextResponse> {
  const res = NextResponse.next()
  if (!req.cookies.get(CSRF_COOKIE)) {
    const token = await generateCsrfToken()
    res.cookies.set(CSRF_COOKIE, token, {
      httpOnly: false, // Must be readable by client JS for the double-submit pattern
      sameSite: 'lax',
      path: '/',
      secure: process.env.APP_ENV === 'production',
      maxAge: 60 * 60, // 1 hour
    })
  }
  return res
}

function getRedirect(pathname: string, base: string, reason: 'login' | 'home') {
  if (reason === 'login') {
    return new URL(`/login?callbackUrl=${encodeURIComponent(pathname)}`, base)
  }
  return new URL('/', base)
}

export const authConfigEdge: NextAuthConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },

  // Must be true in production: Auth.js v5 otherwise refuses to derive the
  // request URL from the Host/X-Forwarded-Host header and throws
  // `UntrustedHost`. The full server-side config (lib/auth/config.ts) sets
  // this identically — it must match here for the edge proxy.
  trustHost: true,

  // No providers here — only used for session verification in the proxy
  providers: [],

  callbacks: {
    // Map JWT token fields → session.user so the authorized callback can read role/status.
    // This mirrors the session callback in the full config.
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id     = token.id     as string
        session.user.role   = token.role   as 'parent' | 'admin'
        session.user.status = token.status as 'active' | 'suspended' | 'pending_deletion'
      }
      return session
    },

    async authorized({ auth, request }) {
      const user = auth?.user
      const { pathname, href } = request.nextUrl

      // Suspended / pending deletion → redirect (except the suspended page itself)
      if (
        user &&
        (user.status === 'suspended' || user.status === 'pending_deletion') &&
        !pathname.startsWith('/account/suspended') &&
        !pathname.startsWith('/api/auth')
      ) {
        return Response.redirect(new URL('/account/suspended', href))
      }

      // Admin routes
      if (pathname.startsWith('/admin')) {
        if (!user) return Response.redirect(getRedirect(pathname, href, 'login'))
        if (user.role !== 'admin') return Response.redirect(getRedirect(pathname, href, 'home'))
        return allowWithCsrf(request)
      }

      // Protected parent/child routes
      if (pathname.startsWith('/parent') || pathname.startsWith('/child')) {
        if (!user) return Response.redirect(getRedirect(pathname, href, 'login'))
        return allowWithCsrf(request)
      }

      // All other routes — public, but still set the CSRF cookie
      return allowWithCsrf(request)
    },
  },
}