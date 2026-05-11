/**
 * Next.js 16 proxy (replaces middleware.ts).
 * Uses the edge-compatible auth config — no Node.js built-ins.
 */
import NextAuth from 'next-auth'
import { authConfigEdge } from '@/lib/auth/config-edge'

const { auth } = NextAuth(authConfigEdge)

export const proxy = auth

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}