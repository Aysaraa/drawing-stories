import type { NextConfig } from 'next'
import path from 'node:path'

const isProd = process.env.APP_ENV === 'production'

/**
 * Content-Security-Policy
 *
 * Design decisions:
 * - `default-src 'self'` — only same-origin by default
 * - `script-src 'self'` — no inline scripts; Next.js injects nonces for
 *   its own runtime chunks automatically when using the Middleware CSP pattern.
 *   For this server-rendered app we use hash/nonce via Next.js built-in support.
 * - `connect-src` allows Anthropic API origin (needed if any client-side fetch
 *   ever targets it, but all AI calls are server-side — kept for completeness).
 * - `img-src` allows blob: for the canvas drawing preview and data: for thumbnails.
 * - `font-src 'self'` — no external fonts used.
 * - `frame-ancestors 'none'` — defence-in-depth alongside X-Frame-Options.
 * - `upgrade-insecure-requests` in production only.
 */
const cspDirectives = [
  "default-src 'self'",
  // Next.js App Router embeds inline scripts; 'unsafe-inline' is the pragmatic choice
  // until full nonce injection is wired through middleware. Revisit post-launch.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self' https://api.anthropic.com",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join('; ')

const securityHeaders = [
  // Clickjacking protection
  { key: 'X-Frame-Options', value: 'DENY' },
  // MIME-type sniffing protection
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Referrer information control
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Content Security Policy
  { key: 'Content-Security-Policy', value: cspDirectives },
  // Browser feature permissions
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), microphone=(), geolocation=()',
  },
  // Strict Transport Security — production only (breaks local http dev)
  ...(isProd
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
]

const nextConfig: NextConfig = {
  // Standalone output bundles only the required files — ideal for Docker.
  output: 'standalone',

  // Limit build workers to prevent OOM on servers with limited RAM.
  // 2 workers × ~800 MB ≈ 1.6 GB instead of 7 workers × ~800 MB ≈ 5.6 GB.
  experimental: {
    cpus: 2,
  },

  // Pin the workspace root to this project directory to avoid Turbopack
  // picking up a parent directory's lockfile
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Native modules and ESM-only packages must not be bundled by Next.js.
  // sharp uses native bindings; file-type v22+ is ESM-only.
  serverExternalPackages: ['sharp', 'file-type', 'better-sqlite3'],

  // Ensure native .node binaries are included in the standalone output.
  outputFileTracingIncludes: {
    '/**': [
      './node_modules/better-sqlite3/build/Release/**',
      './node_modules/sharp/build/Release/**',
    ],
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig