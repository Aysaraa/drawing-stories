import type { Metadata } from 'next'
import { DM_Serif_Display, Plus_Jakarta_Sans, Nunito } from 'next/font/google'
import './globals.css'
import { SessionProvider } from '@/components/shared/session-provider'
import { Toaster } from '@/components/ui/sonner'
import { env } from '@/lib/env'

// ─── Fonts ────────────────────────────────────────────────────────────────────

/** Editorial serif — used for all marketing headings */
const dmSerif = DM_Serif_Display({
  variable: '--font-heading',
  weight: ['400'],
  subsets: ['latin'],
  display: 'swap',
})

/** Clean modern sans-serif — used for all body text and UI */
const jakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
})

/** Rounded playful sans — used for child-facing story UI */
const nunito = Nunito({
  variable: '--font-rounded',
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  display: 'swap',
})

// ─── Metadata ─────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: 'Drawing Stories',
  description:
    'Turn your child\'s drawings into AI-powered development reports, magical stories, and stunning illustrations. Safe, private, and built for families.',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
}

// ─── Root Layout ──────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${dmSerif.variable} ${jakarta.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SessionProvider>
          {children}
          <Toaster />
        </SessionProvider>
      </body>
    </html>
  )
}