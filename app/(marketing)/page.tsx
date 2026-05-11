import type { Metadata } from 'next'
import Link from 'next/link'
import { auth } from '@/auth'
import { Accordion } from '@/components/ui/accordion'
import { DEMO_DRAWINGS } from '@/lib/demo/sample-content'
import { env } from '@/lib/env'
import { HomepageClient } from './homepage-client'

/** Public site origin for canonical, Open Graph, and JSON-LD (matches Coolify `APP_URL`). */
function siteOrigin() {
  return env.APP_URL.replace(/\/$/, '')
}

export async function generateMetadata(): Promise<Metadata> {
  const canonical = siteOrigin()
  return {
    title: 'Drawing Stories — Every drawing tells a story. We help you hear it.',
    description: "Upload your child's drawing. Get gentle observations for parents and a magical story read aloud for the child. Privacy-first, free to start.",
    openGraph: {
      title: 'Drawing Stories',
      description: "Turn your child's drawings into magical stories and gentle insights.",
      url: canonical,
      siteName: 'Drawing Stories',
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title: 'Drawing Stories', description: "Turn your child's drawings into magical stories." },
    alternates: { canonical },
  }
}

const FAQ_ITEMS = [
  { id: 'f1', question: 'Is this a substitute for therapy or psychological assessment?', answer: 'No. Drawing Stories provides gentle, observational insights for parents and creative stories for children. It is not a clinical assessment or therapeutic recommendation. For developmental concerns, please consult a licensed professional.' },
  { id: 'f2', question: "How is my child's data kept private?", answer: "Your child's name and birth year are encrypted using AES-256-GCM. We never sell, share, or use your data for advertising. You can delete everything at any time." },
  { id: 'f3', question: 'What ages is this designed for?', answer: "Drawing Stories works best for children aged 3–10. Stories adjust automatically in length and vocabulary based on your child's age." },
  { id: 'f4', question: 'Can my child use this independently?', answer: 'Drawing Stories is designed for parents aged 18+ who use it together with their child. We recommend experiencing the story playback as a shared activity.' },
  { id: 'f5', question: 'How does the AI generate stories?', answer: "Our AI reads shapes, colours, and figures in the drawing to understand what your child created, then crafts an original story featuring those characters — tailored to your child's age." },
  { id: 'f6', question: 'What if I want to delete everything?', answer: 'Request deletion from your account settings at any time. We give a 7-day grace period, then permanently delete all your data.' },
  { id: 'f7', question: 'Why is the free plan so generous?', answer: "We believe every family should experience this. 20 analyses per month is plenty for regular use. We're building something families love before asking them to pay." },
  { id: 'f8', question: "Do you sell my child's drawings?", answer: "Never. Your drawings are yours. We never sell them, share them, or use them to train AI models." },
]

export default async function HomePage() {
  const session = await auth()
  const ctaHref = session?.user ? '/parent' : '/register'
  const base = siteOrigin()
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: 'Drawing Stories', url: base },
      {
        '@type': 'WebApplication',
        name: 'Drawing Stories',
        url: base,
        applicationCategory: 'EducationApplication',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json"
        // eslint-disable-next-line react/no-danger -- static constant
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div id="main-content">

        {/* ═══════════════════════════════════════════════════════════════
            HERO — Gradient mesh + large serif headline
        ═══════════════════════════════════════════════════════════════ */}
        <section className="relative min-h-screen overflow-hidden">
          {/* Animated gradient background */}
          <div className="absolute inset-0" aria-hidden="true"
            style={{
              background: 'radial-gradient(ellipse 80% 60% at 10% -10%, #FEF3C7 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 90% 20%, #FED7AA 0%, transparent 50%), radial-gradient(ellipse 70% 80% at 50% 110%, #FEF9C3 0%, transparent 60%), #FFFCF7',
            }}
          />
          {/* Subtle dot grid */}
          <div className="absolute inset-0 opacity-[0.035]" aria-hidden="true"
            style={{ backgroundImage: 'radial-gradient(#78716C 1px, transparent 1px)', backgroundSize: '28px 28px' }}
          />

          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-6 py-24 sm:min-h-screen sm:grid-cols-[1.15fr_1fr] sm:gap-16 sm:py-0">

            {/* ── Text ── */}
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-600 shadow-sm backdrop-blur-sm">
                <span className="relative flex h-2 w-2 flex-shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                </span>
                AI-Powered · For Families
              </div>

              <h1 className="mb-6 text-[clamp(3rem,7vw,5.5rem)] leading-[1.05]">
                Every drawing
                <br />
                <span className="relative inline-block text-amber-500">
                  tells a story.
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 360 10" fill="none" aria-hidden="true" preserveAspectRatio="none">
                    <path d="M4 7.5 C70 2, 140 9.5, 180 6.5 S290 1.5, 356 7" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-amber-300" />
                  </svg>
                </span>
                <br />
                <span className="text-gray-300">We help you hear it.</span>
              </h1>

              <p className="mb-10 max-w-[500px] text-xl leading-relaxed text-gray-500">
                AI-Based analysis that turns any child&apos;s drawing into a development report, a magical story, and a stunning illustration — all in one place.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link href={ctaHref}
                  className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-8 py-4 text-[15px] font-bold text-white shadow-lg shadow-amber-300/40 transition-all hover:brightness-110 hover:shadow-xl active:scale-95">
                  {session?.user ? 'Go to dashboard' : 'Start free'}
                  <span className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
                </Link>
                <Link href="#demo"
                  className="inline-flex items-center gap-2.5 rounded-full border border-gray-200 bg-white/80 px-8 py-4 text-[15px] font-semibold text-gray-600 shadow-sm backdrop-blur-sm transition-all hover:border-gray-300 hover:bg-white">
                  <span className="text-gray-400" aria-hidden="true">▶</span> See demo
                </Link>
              </div>

              <div className="mt-8 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {['🧒','👦','👧','🧒','👦'].map((e, i) => (
                    <div key={i} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-amber-50 text-sm shadow-sm">{e}</div>
                  ))}
                </div>
                <p className="text-sm text-gray-400">
                  <strong className="font-semibold text-gray-700">3 AI services</strong> · Privacy-first · No ads ever
                </p>
              </div>
            </div>

            {/* ── Illustration ── */}
            <div className="flex items-center justify-center">
              <HomepageClient section="hero-animation" />
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            TRUST STRIP
        ═══════════════════════════════════════════════════════════════ */}
        <div className="border-y border-gray-100 bg-white px-6 py-4">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-10 gap-y-2.5">
            {[
              ['⚡', 'AI Development Report'],
              ['📖', 'Magical Story Generation'],
              ['✨', 'Art Style Illustrations'],
              ['🔒', 'Privacy-first, encrypted'],
              ['🗑️', 'Delete anytime'],
            ].map(([icon, text], i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-400">
                <span aria-hidden="true">{icon}</span>{text}
              </div>
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            HOW IT WORKS
        ═══════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-[#FAFAF8] px-6 py-28">
          <div className="mx-auto max-w-5xl">
            <div className="mb-20 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-500">How it works</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)]">Upload once, get three experiences</h2>
              <p className="mx-auto mt-4 max-w-md text-base text-gray-400">One drawing unlocks three independent AI-powered services — use any or all of them.</p>
            </div>

            <div className="relative grid gap-4 sm:grid-cols-3">
              <div className="absolute left-[calc(16.67%+1.5rem)] right-[calc(16.67%+1.5rem)] top-12 hidden h-px bg-gradient-to-r from-amber-200 via-orange-200 to-amber-200 sm:block" aria-hidden="true" />

              {[
                { n: '01', icon: '📸', title: 'Upload the drawing', desc: "Snap a photo or upload any drawing — crayon, pencil or paint. Takes seconds.", bg: 'bg-amber-50', ring: 'ring-amber-200/80' },
                { n: '02', icon: '🤖', title: 'Choose a service', desc: 'Run a development analysis, generate a story, or reimagine the drawing in a new art style.', bg: 'bg-sky-50', ring: 'ring-sky-200/80' },
                { n: '03', icon: '✨', title: 'Share the magic', desc: "Read the report, listen to the story together, or frame the AI illustration as a keepsake.", bg: 'bg-violet-50', ring: 'ring-violet-200/80' },
              ].map((step, i) => (
                <div key={i} className="relative flex flex-col items-center rounded-3xl bg-white p-8 text-center shadow-sm shadow-gray-100/60">
                  <div className={`relative z-10 mb-6 flex h-24 w-24 flex-col items-center justify-center rounded-full ${step.bg} ring-4 ${step.ring}`}>
                    <span className="text-3xl" aria-hidden="true">{step.icon}</span>
                    <span className="mt-1 text-[10px] font-bold tracking-widest text-gray-400">{step.n}</span>
                  </div>
                  <h3 className="mb-2 text-xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-sans)' }}>{step.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-500">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            TRY IT (demo cards)
        ═══════════════════════════════════════════════════════════════ */}
        <section id="demo" className="relative overflow-hidden bg-gray-900 px-6 py-24">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(251,191,36,0.14) 0%, transparent 50%), radial-gradient(circle at 80% 30%, rgba(244,114,182,0.12) 0%, transparent 45%)' }} />

          <div className="relative mx-auto max-w-4xl">
            <div className="mb-12 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">Try it now</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)] text-white">No sign-up needed</h2>
              <p className="mt-4 text-gray-400">Click any drawing to hear a real story in your browser.</p>
            </div>
            <div className="flex flex-col items-center justify-center gap-5 sm:flex-row">
              {DEMO_DRAWINGS.map((d) => (
                <HomepageClient key={d.id} section="demo-card" demoId={d.id} />
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            SAMPLE PLAYER
        ═══════════════════════════════════════════════════════════════ */}
        <section className="bg-gradient-to-b from-violet-50 to-white px-6 py-28">
          <div className="mx-auto max-w-xl">
            <div className="mb-12 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-violet-500">Live demo</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)]">This is what your child will hear</h2>
              <p className="mt-4 text-gray-400">Real product, running live in your browser. Press play.</p>
            </div>
            <HomepageClient section="sample-player" demoId="demo-7" />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            THREE SERVICES
        ═══════════════════════════════════════════════════════════════ */}
        <section className="bg-white px-6 py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mb-16 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-500">Three services, one drawing</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)]">Everything your family needs</h2>
              <p className="mt-4 text-gray-400">Each service is independent — use whichever fits the moment.</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              {/* Service 1 — Analyse */}
              <div className="group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF] p-8">
                <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-indigo-200/30 transition-transform duration-500 group-hover:scale-110" aria-hidden="true" />
                <div className="relative">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-2xl shadow-sm">⚡</div>
                  <span className="mb-3 inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-600">Analyse</span>
                  <h3 className="mb-3 text-xl font-bold leading-snug text-gray-900">Development Report</h3>
                  <p className="mb-6 text-sm leading-relaxed text-gray-500">
                    AI reads colours, shapes and figures to produce a 9-section parent report with strengths, activities and conversation starters.
                  </p>
                  <ul className="space-y-2.5">
                    {['Developmental observations', 'Conversation starters', 'Activity suggestions', 'Keepsake note'].map((f, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm text-gray-600">
                        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-600">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Service 2 — Story */}
              <div className="group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#FFF7ED] to-[#FED7AA] p-8">
                <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-amber-200/30 transition-transform duration-500 group-hover:scale-110" aria-hidden="true" />
                <div className="relative">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-2xl shadow-sm">📖</div>
                  <span className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-700">Story</span>
                  <h3 className="mb-3 text-xl font-bold leading-snug text-gray-900">Magical Story</h3>
                  <p className="mb-6 text-sm leading-relaxed text-gray-500">
                    A unique, personalised story starring your child&apos;s own characters — written by AI and read aloud in their voice.
                  </p>
                  <ul className="space-y-2.5">
                    {['Characters from the drawing', '8 story genres to choose', 'Read-aloud narration', 'Age-adjusted vocabulary'].map((f, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm text-gray-600">
                        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-600">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Service 3 — Bring to Life */}
              <div className="group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] p-8">
                <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-violet-200/30 transition-transform duration-500 group-hover:scale-110" aria-hidden="true" />
                <div className="relative">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-2xl shadow-sm">✨</div>
                  <span className="mb-3 inline-block rounded-full bg-violet-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-violet-600">Bring to Life</span>
                  <h3 className="mb-3 text-xl font-bold leading-snug text-gray-900">AI Illustration</h3>
                  <p className="mb-6 text-sm leading-relaxed text-gray-500">
                    Reimagine the drawing in a professional art style. Each version is saved — generate multiple styles and keep them all.
                  </p>
                  <ul className="space-y-2.5">
                    {['Storybook illustration', 'Bold cartoon style', 'Anime illustration', 'Multiple versions kept'].map((f, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm text-gray-600">
                        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-600">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            PRIVACY (dark, editorial layout)
        ═══════════════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden bg-[#0D1117] px-6 py-28">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true"
            style={{ backgroundImage: 'radial-gradient(circle at 15% 50%, rgba(59,130,246,0.07) 0%, transparent 45%), radial-gradient(circle at 85% 50%, rgba(16,185,129,0.06) 0%, transparent 45%)' }} />

          <div className="relative mx-auto max-w-5xl">
            <div className="mb-16 lg:mb-0 lg:grid lg:grid-cols-[1fr_1.4fr] lg:gap-20 lg:items-center">
              {/* Left: headline */}
              <div className="mb-12 lg:mb-0">
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">Privacy & Safety</p>
                <h2 className="text-[clamp(2.2rem,4vw,3.2rem)] text-white">
                  Your family.<br />Your data.<br />
                  <span className="text-gray-600">Always.</span>
                </h2>
                <p className="mt-6 text-base leading-relaxed text-gray-500">
                  Every service is independent — run an analysis today, generate a story tomorrow, bring the drawing to life whenever you&amp;apos;re ready.
                </p>
                <Link href="/privacy" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-gray-500 underline underline-offset-4 transition-colors hover:text-gray-300">
                  Read the full Privacy Policy →
                </Link>
              </div>

              {/* Right: 3 cards */}
              <div className="grid gap-4">
                {[
                  { icon: '⚡', title: 'AI Development Report', desc: "A 9-section report that surfaces strengths, emotional cues, and developmental observations — written in plain language for parents.", accent: '#60A5FA', border: 'rgba(59,130,246,0.15)' },
                  { icon: '📖', title: 'Personalised Story', desc: "Every story is generated fresh from the drawing — the characters, themes and world come directly from what your child created.", accent: '#FBBF24', border: 'rgba(251,191,36,0.15)' },
                  { icon: '✨', title: 'Art Style Illustrations', desc: 'Bring the drawing to life as a Storybook, Cartoon, or Anime illustration. Generate multiple versions and save them all.', accent: '#A78BFA', border: 'rgba(167,139,250,0.15)' },
                ].map((card, i) => (
                  <div key={i} className="flex gap-4 rounded-2xl p-5 transition-colors hover:bg-white/5" style={{ border: `1px solid ${card.border}`, background: 'rgba(255,255,255,0.025)' }}>
                    <div className="text-2xl flex-shrink-0 mt-0.5">{card.icon}</div>
                    <div>
                      <h3 className="mb-1 text-sm font-bold text-white" style={{ fontFamily: 'var(--font-sans)' }}>{card.title}</h3>
                      <p className="text-sm leading-relaxed text-gray-500">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            SAMPLE REPORT
        ═══════════════════════════════════════════════════════════════ */}
        <section className="bg-[#FAFAF8] px-6 py-28">
          <div className="mx-auto max-w-5xl">
            <div className="mb-16 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Real example</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)]">Here&apos;s what a report looks like</h2>
              <p className="mt-4 text-gray-400">Anonymised demo content. Real AI output for a sample drawing.</p>
            </div>

            <div className="overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-gray-100/80">
              <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr]">
                <div className="flex items-center justify-center bg-gradient-to-br from-sky-100 to-blue-100 p-12">
                  <span className="text-7xl" aria-label="Sample rocket drawing">🚀</span>
                </div>
                <div className="p-7 sm:p-8">
                  <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
                    <div className="h-2 w-2 rounded-full bg-green-400" />
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Parent Report · Alex, age 9</p>
                  </div>
                  <div className="mb-5 space-y-2.5">
                    {DEMO_DRAWINGS[2]!.report.observations.map((obs, i) => (
                      <div key={i} className="flex items-start gap-3 rounded-xl bg-sky-50/60 p-3.5">
                        <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs text-sky-500" aria-hidden="true">✦</span>
                        <p className="text-sm leading-relaxed text-gray-700">{obs}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl bg-amber-50 p-4">
                    <p className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-amber-600">Conversation starters</p>
                    {DEMO_DRAWINGS[2]!.report.conversationStarters.map((s, i) => (
                      <p key={i} className="mb-1.5 text-sm text-gray-600">
                        <span className="mr-2 font-bold text-amber-400">→</span>{s}
                      </p>
                    ))}
                  </div>
                  <p className="mt-3 text-xs italic text-gray-400">Reports are for parental enrichment only — not clinical assessments.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            PRICING
        ═══════════════════════════════════════════════════════════════ */}
        <section id="pricing" className="bg-white px-6 py-28">
          <div className="mx-auto max-w-md">
            <div className="mb-14 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-500">Pricing</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)]">Transparent, credit-based access</h2>
              <p className="mt-4 text-gray-400">No subscriptions. No hidden fees. Credits when you need them.</p>
            </div>

            {/* Card with gradient border trick */}
            <div className="rounded-[2rem] p-px shadow-2xl shadow-amber-100/60" style={{ background: 'linear-gradient(135deg, #FCD34D, #F97316, #EC4899)' }}>
              <div className="rounded-[calc(2rem-1px)] bg-white px-8 py-10">
                <div className="mb-3 inline-block rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-600">
                  Credit-Based Access
                </div>
                <div className="my-5">
                  <p className="text-2xl font-bold text-gray-900">Pay only for what you use</p>
                  <p className="mt-1 text-sm text-gray-400">Credits are assigned by your administrator — no surprise charges.</p>
                </div>
                <p className="mb-7 text-sm text-gray-400">Each AI service uses one credit. Admins can top up any account at any time.</p>

                <ul className="mb-8 space-y-3">
                  {[
                    'Development report — 1 credit per analysis',
                    'Story generation — 1 credit per story',
                    'AI illustration — 1 credit per style',
                    'All 8 story genres included',
                    'Read-aloud narration included',
                    'Multiple child profiles supported',
                    'Full privacy controls & data deletion',
                  ].map((f, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm text-gray-700">
                      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-600" aria-hidden="true">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>

                <Link href={ctaHref}
                  className="block w-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 py-4 text-center text-[15px] font-bold text-white shadow-md shadow-amber-200/60 transition-all hover:brightness-110 hover:shadow-lg active:scale-95">
                  {session?.user ? 'Go to dashboard →' : 'Create your account →'}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            FAQ
        ═══════════════════════════════════════════════════════════════ */}
        <section id="faq" className="bg-[#FAFAF8] px-6 py-28">
          <div className="mx-auto max-w-2xl">
            <div className="mb-14 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">FAQ</p>
              <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)]">Questions parents ask</h2>
            </div>
            <Accordion items={FAQ_ITEMS} />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            FINAL CTA
        ═══════════════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden bg-gray-900 px-6 py-32 text-center">
          {/* Amber radial glow */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" aria-hidden="true" />
          <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2" aria-hidden="true"
            style={{ width: 700, height: 400, background: 'radial-gradient(ellipse at 50% 0%, rgba(251,191,36,0.18) 0%, transparent 65%)' }} />

          {/* Floating rings */}
          {[200,340,480].map((s, i) => (
            <div key={i} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5"
              style={{ width: s, height: s }} />
          ))}

          <div className="relative mx-auto max-w-2xl">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">Ready?</p>
            <h2 className="mb-5 text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.05] text-white">
              See what your child&apos;s<br />drawings have to say.
            </h2>
            <p className="mb-10 text-lg text-gray-500">Upload the next drawing. A story is waiting.</p>
            <Link href={ctaHref}
              className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-10 py-4 text-[15px] font-bold text-white shadow-xl shadow-amber-900/30 transition-all hover:brightness-110 hover:shadow-2xl active:scale-95">
              {session?.user ? 'Go to dashboard →' : 'Start free →'}
            </Link>
            <p className="mt-5 text-sm text-gray-600">Free forever · Encrypted · Delete anytime</p>
          </div>
        </section>
      </div>
    </>
  )
}