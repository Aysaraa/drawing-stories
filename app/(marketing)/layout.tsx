import Link from 'next/link'
import { auth } from '@/auth'
import { Logo } from '@/components/shared/logo'
import { CookieConsentBanner } from '@/components/shared/cookie-consent-banner'

async function NavActions() {
  const session = await auth()
  if (session?.user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/parent" className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 text-sm font-bold text-white shadow-sm shadow-amber-200/60 transition-all hover:brightness-110 active:scale-95">
          Go to dashboard
        </Link>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2">
      <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
        Sign in
      </Link>
      <Link href="/register" className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 text-sm font-bold text-white shadow-sm shadow-amber-200/60 transition-all hover:brightness-110 active:scale-95">
        Start free
      </Link>
    </div>
  )
}

function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur-xl">
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
        aria-label="Main navigation"
      >
        <Logo href="/" />

        <div className="hidden items-center gap-8 text-sm font-medium text-gray-500 sm:flex">
          {[
            { href: '/#how-it-works', label: 'How it works' },
            { href: '/#demo',         label: 'Demo' },
            { href: '/#pricing',      label: 'Pricing' },
            { href: '/privacy',       label: 'Privacy' },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="transition-colors hover:text-gray-900">{l.label}</Link>
          ))}
        </div>

        <NavActions />
      </nav>
    </header>
  )
}

function MarketingFooter() {
  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-12 flex flex-col items-center gap-1.5 text-center">
          <Logo href="/" />
          <p className="text-sm text-gray-400">Every drawing tells a story.</p>
        </div>

        <div className="mb-12 grid grid-cols-2 gap-8 sm:grid-cols-3">
          {[
            { title: 'Product', links: [{ href: '/#how-it-works', label: 'How it works' }, { href: '/#pricing', label: 'Pricing' }, { href: '/#faq', label: 'FAQ' }] },
            { title: 'Company', links: [{ href: '/#about', label: 'About' }, { href: 'mailto:hello@drawing-stories.app', label: 'Contact' }] },
            { title: 'Legal',   links: [{ href: '/terms', label: 'Terms' }, { href: '/privacy', label: 'Privacy Policy' }, { href: '/cookies', label: 'Cookies' }] },
          ].map((col) => (
            <div key={col.title}>
              <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-300">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-sm text-gray-500 transition-colors hover:text-gray-800">{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 pt-6 text-center">
          <p className="text-xs text-gray-400">© {new Date().getFullYear()} Drawing Stories. Made with care for families.</p>
          <p className="mt-1 text-xs text-gray-400">AI observations are for enrichment only — not clinical assessments.</p>
        </div>
      </div>
    </footer>
  )
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MarketingNav />
      <main>{children}</main>
      <MarketingFooter />
      <CookieConsentBanner />
    </>
  )
}