'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Lightbulb,
  Loader2,
  MessageCircle,
  Palette,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Wand2,
  Zap,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { AnalysisReport } from '@/lib/ai/prompts/analysis-v1'

interface DrawingReportClientProps {
  childId: string
  drawingId: string
  drawingThumbnailUrl: string
  drawingUrl: string
  uploadedAt: string
  analysis: AnalysisReport | null
  analysisId: string | null
  hasStory: boolean
  illustrationsByStyle: Record<string, { id: string; createdAt: string }[]>
}

// ─── Loading overlay ──────────────────────────────────────────────────────────

const LOADING_STEPS = [
  'Looking at the colors…',
  'Noticing the figures…',
  'Exploring the composition…',
  'Finding strengths to celebrate…',
  'Crafting conversation starters…',
  'Preparing your full report…',
]

function AnalysisLoadingOverlay() {
  const [stepIndex, setStepIndex] = useState(0)
  useState(() => {
    const id = setInterval(() => {
      setStepIndex((i) => Math.min(i + 1, LOADING_STEPS.length - 1))
    }, 4000)
    return () => clearInterval(id)
  })
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-violet-100 bg-gradient-to-b from-violet-50 to-white py-24 text-center print:hidden">
      <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-violet-600 shadow-lg">
        <Sparkles className="h-10 w-10 animate-pulse text-white" />
      </div>
      {/* eslint-disable-next-line security/detect-object-injection -- stepIndex is bounded by array length */}
      <p className="text-xl font-bold text-violet-900">{LOADING_STEPS[stepIndex]}</p>
      <p className="mt-2 text-sm text-violet-400">This takes about 10–30 seconds</p>
      <div className="mt-8 flex gap-2">
        {LOADING_STEPS.map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-2 rounded-full transition-all duration-500',
              i <= stepIndex ? 'w-6 bg-violet-500' : 'w-2 bg-violet-200',
            )}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

type AccentColor = 'violet' | 'amber' | 'emerald' | 'blue' | 'rose' | 'indigo' | 'orange'

const ACCENT_STYLES: Record<AccentColor, { pill: string; icon: string; border: string; bg: string }> = {
  violet: { pill: 'bg-violet-100 text-violet-700',   icon: 'text-violet-500', border: 'border-violet-100', bg: 'bg-violet-50/40' },
  amber:  { pill: 'bg-amber-100 text-amber-700',     icon: 'text-amber-500',  border: 'border-amber-100',  bg: 'bg-amber-50/40'  },
  emerald:{ pill: 'bg-emerald-100 text-emerald-700', icon: 'text-emerald-500',border: 'border-emerald-100',bg: 'bg-emerald-50/40'},
  blue:   { pill: 'bg-blue-100 text-blue-700',       icon: 'text-blue-500',   border: 'border-blue-100',   bg: 'bg-blue-50/40'   },
  rose:   { pill: 'bg-rose-100 text-rose-700',       icon: 'text-rose-500',   border: 'border-rose-100',   bg: 'bg-rose-50/40'   },
  indigo: { pill: 'bg-indigo-100 text-indigo-700',   icon: 'text-indigo-500', border: 'border-indigo-100', bg: 'bg-indigo-50/40' },
  orange: { pill: 'bg-orange-100 text-orange-700',   icon: 'text-orange-500', border: 'border-orange-100', bg: 'bg-orange-50/40' },
}

function Section({
  icon, label, title, accent = 'violet', children, className,
}: {
  icon: React.ReactNode; label: string; title: string
  accent?: AccentColor; children: React.ReactNode; className?: string
}) {
  const s = ACCENT_STYLES[accent]
  return (
    <div className={cn('rounded-2xl border bg-white p-6 shadow-sm', s.border, className)}>
      <div className="mb-1 flex items-center gap-2">
        <span className={cn('flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider', s.pill)}>
          <span className={s.icon}>{icon}</span>
          {label}
        </span>
      </div>
      <h3 className="mb-5 text-xl font-bold text-gray-900">{title}</h3>
      {children}
    </div>
  )
}

// ─── 1. At a Glance ──────────────────────────────────────────────────────────

function AtAGlance({ items }: { items: string[] }) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-violet-600 via-violet-500 to-indigo-500 p-6 text-white shadow-md">
      <div className="mb-4 flex items-center gap-2">
        <Zap className="h-5 w-5 text-violet-200" />
        <span className="text-sm font-bold uppercase tracking-widest text-violet-200">At a Glance</span>
      </div>
      <h3 className="mb-5 text-2xl font-bold">3 things to notice</h3>
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="flex gap-3 rounded-xl bg-white/15 p-3 backdrop-blur-sm">
            <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-white/30 text-sm font-bold">
              {i + 1}
            </span>
            <p className="text-sm leading-relaxed text-white/95">{item}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── 2. Visual Snapshot ───────────────────────────────────────────────────────

function ColorSwatch({ color }: { color: string }) {
  // CSS supports both hex (#abc) and named colors (Pink, DeepSkyBlue, etc.)
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className="h-10 w-10 rounded-full border-4 border-white shadow-md"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span className="max-w-[64px] text-center text-[11px] leading-tight text-gray-500 capitalize">{color}</span>
    </div>
  )
}

const DETAIL_LABEL: Record<string, string> = {
  minimal: 'Minimal', developing: 'Developing', detailed: 'Detailed', elaborate: 'Elaborate',
}
const COVERAGE_LABEL: Record<string, string> = {
  sparse: 'Sparse', moderate: 'Moderate', full: 'Full',
}
const VARIETY_LABEL: Record<string, string> = {
  low: 'Low', medium: 'Medium', high: 'Rich',
}

function VisualSnapshot({ snapshot }: { snapshot: AnalysisReport['visualSnapshot'] }) {
  return (
    <Section icon={<Palette className="h-3.5 w-3.5" />} label="Visual Snapshot" title="Colors & composition" accent="indigo">
      <div className="space-y-6">
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">Color palette</p>
          <div className="flex flex-wrap gap-5">
            {snapshot.colorPalette.map((c) => <ColorSwatch key={c} color={c} />)}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Variety', value: VARIETY_LABEL[snapshot.colorVariety] ?? snapshot.colorVariety },
            { label: 'Detail', value: DETAIL_LABEL[snapshot.detailLevel] ?? snapshot.detailLevel },
            { label: 'Coverage', value: COVERAGE_LABEL[snapshot.pageCoverage] ?? snapshot.pageCoverage },
            { label: 'Layout', value: snapshot.compositionStyle.replace(/-/g, ' ') },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl bg-indigo-50 px-2 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-400 leading-tight">{label}</p>
              <p className="mt-1 text-xs font-bold capitalize text-indigo-900 leading-snug break-words">{value}</p>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white px-4 py-3">
          <p className="text-xs font-semibold text-indigo-400">Visual tone of the drawing</p>
          <p className="mt-1 font-bold capitalize text-indigo-900">{snapshot.drawingAtmosphere}</p>
        </div>
      </div>
    </Section>
  )
}

// ─── 3. What We See ──────────────────────────────────────────────────────────

const BADGE_COLORS = [
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-orange-100 text-orange-800 border-orange-200',
  'bg-yellow-100 text-yellow-800 border-yellow-200',
]

function WhatWeSee({ whatWeSee }: { whatWeSee: AnalysisReport['whatWeSee'] }) {
  return (
    <Section icon={<Sparkles className="h-3.5 w-3.5" />} label="What We See" title="Figures, themes & techniques" accent="amber">
      <div className="space-y-5">
        {whatWeSee.figures.length > 0 && (
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">In the drawing</p>
            <div className="flex flex-wrap gap-2">
              {whatWeSee.figures.map((f, i) => (
                <span key={f} className={cn('rounded-full border px-3 py-1 text-sm font-medium capitalize', BADGE_COLORS[i % BADGE_COLORS.length])}>{f}</span>
              ))}
            </div>
          </div>
        )}
        {whatWeSee.themes.length > 0 && (
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">Themes</p>
            <div className="flex flex-wrap gap-2">
              {whatWeSee.themes.map((t) => (
                <Badge key={t} variant="secondary" className="rounded-full px-3 py-1 text-sm capitalize">{t}</Badge>
              ))}
            </div>
          </div>
        )}
        {whatWeSee.techniques.length > 0 && (
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">Techniques spotted</p>
            <div className="flex flex-wrap gap-2">
              {whatWeSee.techniques.map((t) => (
                <Badge key={t} variant="outline" className="rounded-full px-3 py-1 text-sm capitalize text-gray-600">{t}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}

// ─── 4. Developmental Context ─────────────────────────────────────────────────

function DevelopmentalContext({ ctx }: { ctx: AnalysisReport['developmentalContext'] }) {
  return (
    <Section icon={<BookOpen className="h-3.5 w-3.5" />} label="Developmental Context" title="About drawings at this age" accent="blue">
      <div className="space-y-4">
        <p className="leading-relaxed text-gray-700">{ctx.ageNote}</p>
        <div className="flex gap-3 rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-4">
          <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-blue-500">Where this drawing stands</p>
            <p className="mt-1 text-sm font-medium text-blue-900">{ctx.whereTheyAre}</p>
          </div>
        </div>
      </div>
    </Section>
  )
}

// ─── 5. Strengths Spotlight ───────────────────────────────────────────────────

function StrengthCard({ strength, index }: { strength: AnalysisReport['strengthsSpotlight'][number]; index: number }) {
  const gradients = [
    'from-emerald-500 to-teal-400',
    'from-violet-500 to-purple-400',
    'from-amber-500 to-orange-400',
  ]
  const gradient = gradients[index % gradients.length]
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 shadow-sm">
      <div className={cn('flex items-center gap-3 bg-gradient-to-r p-4 text-white', gradient)}>
        <Star className="h-5 w-5 fill-white/40 text-white" />
        <p className="font-bold">{strength.strength}</p>
      </div>
      <div className="bg-white p-4">
        <p className="text-sm leading-relaxed text-gray-600">{strength.evidence}</p>
        <div className="mt-3 rounded-xl bg-gray-50 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Say this to your child</p>
          <p className="mt-1 text-sm italic text-gray-800">&ldquo;{strength.celebrate}&rdquo;</p>
        </div>
      </div>
    </div>
  )
}

function StrengthsSpotlight({ strengths }: { strengths: AnalysisReport['strengthsSpotlight'] }) {
  return (
    <Section icon={<Trophy className="h-3.5 w-3.5" />} label="Strengths Spotlight" title="Skills to celebrate" accent="emerald">
      <div className="space-y-3">
        {strengths.map((s, i) => <StrengthCard key={i} strength={s} index={i} />)}
      </div>
    </Section>
  )
}

// ─── 6. Conversation Starters ─────────────────────────────────────────────────

function ConversationCard({ item, index }: { item: AnalysisReport['conversationStarters'][number]; index: number }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="overflow-hidden rounded-xl border border-blue-100 bg-white transition-shadow hover:shadow-sm">
      <button
        className="flex w-full items-start gap-3 p-4 text-left"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-white">
          {index + 1}
        </span>
        <p className="flex-1 pt-0.5 text-sm font-semibold leading-relaxed text-gray-800">
          &ldquo;{item.question}&rdquo;
        </p>
        <span className="mt-1 flex-shrink-0 text-blue-400">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>
      {expanded && (
        <div className="border-t border-blue-50 bg-blue-50/60 px-4 pb-4 pt-3 space-y-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-500">Why this helps</p>
            <p className="mt-1 text-sm text-gray-700">{item.whyItHelps}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-400">If they say &ldquo;I don&apos;t know&rdquo;</p>
            <p className="mt-1 text-sm text-gray-600">{item.ifStuck}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function ConversationStarters({ starters }: { starters: AnalysisReport['conversationStarters'] }) {
  return (
    <Section icon={<MessageCircle className="h-3.5 w-3.5" />} label="Conversation Starters" title="Ask your child these" accent="blue">
      <p className="mb-4 text-sm text-gray-500">Tap any question to see why it helps and what to do if they get shy.</p>
      <div className="space-y-2">
        {starters.map((s, i) => <ConversationCard key={i} item={s} index={i} />)}
      </div>
    </Section>
  )
}

// ─── 7. This Week's Activities ───────────────────────────────────────────────

function ActivityCard({ activity, index }: { activity: AnalysisReport['activities'][number]; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const colors = ['bg-amber-500', 'bg-orange-500', 'bg-yellow-500']
  const color = colors[index % colors.length]
  return (
    <div className="overflow-hidden rounded-xl border border-amber-100 bg-white transition-shadow hover:shadow-sm">
      <button
        className="flex w-full items-start gap-3 p-4 text-left"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <span className={cn('flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm', color)}>
          {index + 1}
        </span>
        <div className="flex-1">
          <p className="font-bold text-gray-900">{activity.name}</p>
          <p className="mt-0.5 text-sm text-gray-500">{activity.description}</p>
        </div>
        <span className="mt-1 flex-shrink-0 text-amber-400">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>
      {expanded && (
        <div className="border-t border-amber-50 bg-amber-50/50 px-4 pb-4 pt-3 space-y-4">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-amber-600">You&apos;ll need</p>
            <div className="flex flex-wrap gap-1.5">
              {activity.materials.map((m) => (
                <span key={m} className="rounded-full border border-amber-200 bg-white px-2.5 py-0.5 text-xs font-medium text-amber-800">{m}</span>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-amber-600">How to do it</p>
            <ol className="space-y-2">
              {activity.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-gray-700">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-amber-200 text-[11px] font-bold text-amber-800">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}

function Activities({ activities }: { activities: AnalysisReport['activities'] }) {
  return (
    <Section icon={<Lightbulb className="h-3.5 w-3.5" />} label="This Week" title="Activities to try together" accent="amber">
      <p className="mb-4 text-sm text-gray-500">Tap any activity to see materials and step-by-step instructions.</p>
      <div className="space-y-2">
        {activities.map((a, i) => <ActivityCard key={i} activity={a} index={i} />)}
      </div>
    </Section>
  )
}

// ─── 8. Try Next ─────────────────────────────────────────────────────────────

function TryNext({ tryNext }: { tryNext: AnalysisReport['tryNext'] }) {
  return (
    <Section icon={<Wand2 className="h-3.5 w-3.5" />} label="Try Next" title="Art techniques to explore" accent="violet">
      <div className="grid gap-4 sm:grid-cols-2">
        {tryNext.map((t, i) => (
          <div key={i} className="rounded-xl border border-violet-100 bg-gradient-to-b from-violet-50 to-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500 text-sm font-bold text-white shadow-sm">
                {i + 1}
              </span>
              <p className="font-bold text-violet-900">{t.technique}</p>
            </div>
            <p className="mb-3 text-sm text-gray-600">{t.whyNow}</p>
            <div className="rounded-lg border border-violet-100 bg-white px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-violet-400">How to start</p>
              <p className="mt-1 text-sm text-gray-700">{t.howToIntroduce}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ─── 9. Keepsake Note ─────────────────────────────────────────────────────────

function KeepcakeNote({ note }: { note: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-rose-100 bg-white p-8 shadow-sm">
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-rose-50" />
      <div className="absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-rose-50" />
      <p className="relative mb-3 text-[11px] font-bold uppercase tracking-widest text-rose-400">Keepsake Note</p>
      <p className="relative text-base leading-relaxed text-gray-800 italic">{note}</p>
    </div>
  )
}

// ─── PDF download button ──────────────────────────────────────────────────────

function PDFButton({ drawingId }: { drawingId: string }) {
  const [loading, setLoading] = useState(false)

  async function handleDownload() {
    setLoading(true)
    try {
      const res = await fetch(`/api/drawings/${drawingId}/pdf`)
      if (!res.ok) throw new Error('PDF generation failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `drawing-report.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-60 print:hidden"
    >
      {loading
        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
        : <Download className="h-3.5 w-3.5" />
      }
      {loading ? 'Generating…' : 'Download PDF'}
    </button>
  )
}

// ─── Bring to life — style picker + button ────────────────────────────────────

type AnimStyle = 'storybook' | 'cartoon' | 'anime'

const STYLES: { id: AnimStyle; label: string; emoji: string; desc: string }[] = [
  { id: 'storybook', label: 'Storybook',  emoji: '📖', desc: 'Warm watercolour, Mo Willems vibes' },
  { id: 'cartoon',   label: 'Cartoon',    emoji: '🎨', desc: 'Bold outlines, flat vivid colours' },
  { id: 'anime',     label: 'Anime',      emoji: '✨', desc: 'Cel-shading, Studio Ghibli warmth' },
]

type IllustGroup = { id: string; createdAt: string }[]
type IllustsByStyle = Record<string, IllustGroup>

function BringToLifeButton({
  drawingId,
  illustsByStyle,
  fullWidth = false,
}: {
  drawingId: string
  illustsByStyle: IllustsByStyle
  fullWidth?: boolean
}) {
  const hasAny = Object.keys(illustsByStyle).length > 0
  const [open, setOpen]         = useState(false)
  const [selected, setSelected] = useState<AnimStyle>('storybook')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const router = useRouter()

  async function handleAnimate() {
    setLoading(true)
    setError(null)
    try {
      const csrf = document.cookie.split(';').find((c) => c.trim().startsWith('__csrf='))?.split('=')[1] ?? ''
      const res = await fetch(`/api/drawings/${drawingId}/animate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ style: selected }),
      })
      const data = await res.json() as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Animation failed')
      setOpen(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-95 print:hidden',
          fullWidth ? 'w-full justify-center px-4 py-2 text-sm' : 'px-3 py-1.5 text-sm',
        )}
      >
        <Wand2 className="h-4 w-4" />
        {hasAny ? 'Add / redo style' : 'Bring to life'}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Choose an illustration style</DialogTitle>
            <DialogDescription>
              A new version will be generated and added to the gallery.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-1">
            {STYLES.map((s) => {
              const count = illustsByStyle[s.id]?.length ?? 0
              return (
                <button
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all',
                    selected === s.id
                      ? 'border-violet-400 bg-violet-50 ring-1 ring-violet-400'
                      : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50',
                  )}
                >
                  <span className="text-2xl">{s.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-800">{s.label}</p>
                      {count > 0 && (
                        <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                          {count} version{count > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">{s.desc}</p>
                  </div>
                  {selected === s.id && (
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-violet-500" />
                  )}
                </button>
              )
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>Cancel</Button>
            <Button
              onClick={handleAnimate}
              disabled={loading}
              className="bg-gradient-to-r from-violet-500 to-indigo-500 text-white hover:brightness-110"
            >
              {loading
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating…</>
                : <><Wand2 className="mr-2 h-4 w-4" />Generate</>
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ─── Animated image gallery ────────────────────────────────────────────────────

const STYLE_META: Record<AnimStyle, { label: string; emoji: string }> = {
  storybook: { label: 'Storybook', emoji: '📖' },
  cartoon:   { label: 'Cartoon',   emoji: '🎨' },
  anime:     { label: 'Anime',     emoji: '✨' },
}

function AnimatedGallery({
  illustsByStyle,
}: {
  illustsByStyle: IllustsByStyle
}) {
  const availableStyles = (Object.keys(STYLE_META) as AnimStyle[]).filter(
    (s) => (illustsByStyle[s]?.length ?? 0) > 0,
  )
  const [activeStyle, setActiveStyle] = useState<AnimStyle>(availableStyles[0] ?? 'storybook')
  const versions = illustsByStyle[activeStyle] ?? []
  const [versionIdx, setVersionIdx] = useState(0)

  // Reset version index when style changes
  function switchStyle(style: AnimStyle) {
    setActiveStyle(style)
    setVersionIdx(0)
  }

  // Always show most recent first (versions are sorted newest-first from server)
  const activeIllust = versions[versionIdx]

  if (availableStyles.length === 0 || !activeIllust) return null

  return (
    <div className="overflow-hidden rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-violet-100 px-4 py-2.5">
        <Sparkles className="h-4 w-4 text-violet-500" />
        <p className="text-sm font-semibold text-violet-700">
          {STYLE_META[activeStyle].emoji} {STYLE_META[activeStyle].label}
        </p>
        {versions.length > 1 && (
          <span className="text-xs text-violet-400">
            v{versionIdx + 1}/{versions.length}
          </span>
        )}
        <span className="ml-auto rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-600">AI</span>
      </div>

      {/* Image */}
      <div className="relative aspect-square w-full">
        <Image
          key={activeIllust.id}
          src={`/api/illustrations/${activeIllust.id}/image`}
          alt={`${STYLE_META[activeStyle].label} illustration`}
          fill
          className="object-contain p-3"
          unoptimized
        />

        {/* Version prev/next arrows — only if multiple versions of this style */}
        {versions.length > 1 && (
          <>
            <button
              onClick={() => setVersionIdx((i) => Math.max(0, i - 1))}
              disabled={versionIdx === 0}
              className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 shadow backdrop-blur-sm disabled:opacity-30 hover:bg-white transition"
              aria-label="Previous version"
            >
              <span className="text-sm font-bold text-gray-600">‹</span>
            </button>
            <button
              onClick={() => setVersionIdx((i) => Math.min(versions.length - 1, i + 1))}
              disabled={versionIdx === versions.length - 1}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 shadow backdrop-blur-sm disabled:opacity-30 hover:bg-white transition"
              aria-label="Next version"
            >
              <span className="text-sm font-bold text-gray-600">›</span>
            </button>
          </>
        )}
      </div>

      {/* Style tabs — only if more than one style generated */}
      {availableStyles.length > 1 && (
        <div className="flex gap-1 border-t border-violet-100 px-2 py-2">
          {availableStyles.map((style) => (
            <button
              key={style}
              onClick={() => switchStyle(style)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium transition-all',
                style === activeStyle
                  ? 'bg-violet-500 text-white shadow-sm'
                  : 'text-violet-500 hover:bg-violet-100',
              )}
            >
              {STYLE_META[style].emoji} {STYLE_META[style].label}
              {(illustsByStyle[style]?.length ?? 0) > 1 && (
                <span className={cn(
                  'ml-0.5 rounded-full px-1 text-[9px]',
                  style === activeStyle ? 'bg-violet-400' : 'bg-violet-100',
                )}>
                  {illustsByStyle[style]?.length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Full report ──────────────────────────────────────────────────────────────

function ReportDisplay({ report }: { report: AnalysisReport }) {
  return (
    <div className="space-y-4">
      {report.contentWarning && (
        <Alert className="border-amber-300 bg-amber-50">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-900">
            <p className="font-semibold">A note about this drawing</p>
            <p className="mt-1 text-sm">
              {typeof report.contentWarning === 'string'
                ? report.contentWarning
                : (report.contentWarning as { guidance: string }).guidance}
            </p>
          </AlertDescription>
        </Alert>
      )}

      <AtAGlance items={report.atAGlance} />

      <DevelopmentalContext ctx={report.developmentalContext} />

      <div className="grid gap-4 md:grid-cols-2">
        <VisualSnapshot snapshot={report.visualSnapshot} />
        <WhatWeSee whatWeSee={report.whatWeSee} />
      </div>
      <StrengthsSpotlight strengths={report.strengthsSpotlight} />
      <ConversationStarters starters={report.conversationStarters} />
      <Activities activities={report.activities} />
      <TryNext tryNext={report.tryNext} />
      <KeepcakeNote note={report.keepsakNote} />

      <p className="text-center text-xs italic text-gray-400 pt-2 print:hidden">
        This is an observational guide, not a clinical or psychological assessment.
      </p>
    </div>
  )
}

// ─── Delete dialog ────────────────────────────────────────────────────────────

function DeleteDrawingDialog({ childId, drawingId }: { childId: string; drawingId: string }) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  function handleDelete() {
    startTransition(async () => {
      setError(null)
      try {
        const res = await fetch(`/api/drawings/${drawingId}`, { method: 'DELETE' })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error((data as { error?: string }).error ?? 'Failed to delete drawing')
        }
        setOpen(false)
        router.push(`/parent/children/${childId}`)
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      }
    })
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-red-400 hover:bg-red-50 hover:text-red-600 print:hidden"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
        Delete
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this drawing?</DialogTitle>
          <DialogDescription>
            The drawing, its analysis, and any stories will be permanently deleted. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete drawing
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
  )
}

// ─── Analyze button ───────────────────────────────────────────────────────────

function AnalyzeButton({
  drawingId,
  hasExistingAnalysis,
  compact = false,
}: {
  drawingId: string
  hasExistingAnalysis: boolean
  compact?: boolean
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleAnalyze() {
    setIsAnalyzing(true)
    setError(null)
    try {
      const csrf = document.cookie.split(';').find((c) => c.trim().startsWith('__csrf='))?.split('=')[1] ?? ''
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ drawingId }),
      })
      const data = await res.json() as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Analysis failed')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  if (isAnalyzing && !compact) return <AnalysisLoadingOverlay />

  // ── Compact variant (used inside service card) ──
  if (compact) {
    return (
      <div className="flex flex-col gap-1.5">
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className={cn(
            'inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-95 disabled:opacity-60',
            hasExistingAnalysis
              ? 'border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100'
              : 'bg-violet-600 text-white shadow-sm hover:bg-violet-700',
          )}
        >
          {isAnalyzing
            ? <><Loader2 className="h-4 w-4 animate-spin" />Analysing…</>
            : hasExistingAnalysis
            ? <><Zap className="h-4 w-4" />Re-analyse</>
            : <><Zap className="h-4 w-4" />Analyse drawing</>
          }
        </button>
        {error && <p className="text-center text-xs text-red-500">{error}</p>}
      </div>
    )
  }

  // ── Full variant (legacy, kept for potential reuse) ──
  return (
    <div className="space-y-3 print:hidden">
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-800">
            <p className="font-medium">{error}</p>
            <p className="mt-1 text-xs">Try again or go back to the gallery.</p>
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-violet-200 bg-gradient-to-b from-violet-50/60 to-white py-16 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-violet-600 shadow-lg">
          <Sparkles className="h-10 w-10 text-white" />
        </div>
        <p className="mb-2 text-xl font-bold text-gray-900">
          {hasExistingAnalysis ? 'Run a new analysis' : 'Analyze this drawing'}
        </p>
        <p className="mb-7 max-w-sm text-sm text-gray-500">
          {hasExistingAnalysis
            ? 'Get a fresh report: strengths to celebrate, conversation starters, activities and more.'
            : 'Unlock a full 9-section report: strengths, activities, conversation starters, keepsake note and more.'}
        </p>
        <Button onClick={handleAnalyze} size="lg" className="bg-violet-600 px-8 text-base hover:bg-violet-700">
          <Sparkles className="mr-2 h-5 w-5" />
          {hasExistingAnalysis ? 'Re-analyze' : 'Analyze drawing'}
        </Button>
        <p className="mt-3 text-xs text-gray-400">Uses one analysis from your quota</p>
      </div>
    </div>
  )
}

// ─── Service cards ────────────────────────────────────────────────────────────

function AnalyseCard({ drawingId, hasAnalysis, analysisId }: { drawingId: string; hasAnalysis: boolean; analysisId: string | null }) {
  return (
    <div className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50">
          <Zap className="h-5 w-5 text-violet-500" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">Analyse</p>
          <p className="text-xs text-gray-400">9-section development report</p>
        </div>
      </div>
      {hasAnalysis
        ? <p className="mb-4 text-xs text-emerald-600 font-medium">✓ Report ready</p>
        : <p className="mb-4 text-xs text-gray-400">Strengths, activities, conversation starters &amp; more</p>
      }
      <div className="mt-auto flex gap-2">
        {hasAnalysis && <PDFButton drawingId={drawingId} />}
        <AnalyzeButton drawingId={drawingId} hasExistingAnalysis={!!analysisId} compact />
      </div>
    </div>
  )
}

function StoryCard({ drawingId, hasStory }: { drawingId: string; hasStory: boolean }) {
  return (
    <div className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
          <BookOpen className="h-5 w-5 text-amber-500" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">Story</p>
          <p className="text-xs text-gray-400">AI-written story from the drawing</p>
        </div>
      </div>
      {hasStory
        ? <p className="mb-4 text-xs text-emerald-600 font-medium">✓ Story generated</p>
        : <p className="mb-4 text-xs text-gray-400">A short, magical story starring the child&apos;s drawing</p>
      }
      <div className="mt-auto">
        <Link
          href={`/child/story/${drawingId}`}
          className={cn(
            'inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-95',
            hasStory
              ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
              : 'bg-amber-500 text-white shadow-sm hover:bg-amber-600',
          )}
        >
          {hasStory ? <><BookOpen className="h-4 w-4" />Read story</> : <><Sparkles className="h-4 w-4" />Create story</>}
        </Link>
      </div>
    </div>
  )
}

function IllustrationCard({ drawingId, illustsByStyle }: { drawingId: string; illustsByStyle: IllustsByStyle }) {
  const totalCount = Object.values(illustsByStyle).reduce((s, arr) => s + arr.length, 0)
  return (
    <div className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50">
          <Wand2 className="h-5 w-5 text-indigo-500" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">Bring to Life</p>
          <p className="text-xs text-gray-400">Storybook · Cartoon · Anime</p>
        </div>
      </div>
      {totalCount > 0
        ? <p className="mb-4 text-xs text-emerald-600 font-medium">✓ {totalCount} illustration{totalCount > 1 ? 's' : ''} generated</p>
        : <p className="mb-4 text-xs text-gray-400">Reimagine the drawing in a new art style</p>
      }
      <div className="mt-auto">
        <BringToLifeButton drawingId={drawingId} illustsByStyle={illustsByStyle} fullWidth />
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DrawingReportClient({
  childId,
  drawingId,
  drawingUrl,
  uploadedAt,
  analysis,
  analysisId,
  hasStory,
  illustrationsByStyle,
}: DrawingReportClientProps) {
  const hasAnyAnimated = Object.keys(illustrationsByStyle).length > 0
  const [reportOpen, setReportOpen] = useState(!!analysis)

  return (
    <div className="space-y-5 pb-20">
      {/* Slim top bar */}
      <div className="flex items-center justify-between print:hidden">
        <p className="text-sm text-gray-400">Uploaded {uploadedAt}</p>
        <DeleteDrawingDialog childId={childId} drawingId={drawingId} />
      </div>

      {/* Drawing hero — with illustration gallery if available */}
      {hasAnyAnimated ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="overflow-hidden rounded-3xl bg-gray-50 shadow-sm">
            <p className="px-4 pt-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">Original drawing</p>
            <div className="relative aspect-square w-full">
              <Image src={drawingUrl} alt="Child's original drawing" fill className="object-contain p-4" unoptimized />
            </div>
          </div>
          <AnimatedGallery illustsByStyle={illustrationsByStyle} />
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-gray-50 shadow-sm">
          <div className="relative aspect-[4/3] w-full">
            <Image src={drawingUrl} alt="Drawing" fill className="object-contain p-5" unoptimized />
          </div>
        </div>
      )}

      {/* ── 3 service cards ── */}
      <div className="grid gap-3 sm:grid-cols-3">
        <AnalyseCard drawingId={drawingId} hasAnalysis={!!analysis} analysisId={analysisId} />
        <StoryCard drawingId={drawingId} hasStory={hasStory} />
        <IllustrationCard drawingId={drawingId} illustsByStyle={illustrationsByStyle} />
      </div>

      {/* Analysis report — collapsible */}
      {analysis && (
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm print:shadow-none">
          <button
            onClick={() => setReportOpen((o) => !o)}
            className="flex w-full items-center gap-3 px-5 py-4 text-left print:hidden"
          >
            <Zap className="h-4 w-4 text-violet-500" />
            <span className="flex-1 font-semibold text-gray-900">Development Report</span>
            {reportOpen ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
          </button>
          {reportOpen && (
            <div className="border-t border-gray-50 px-5 pb-6 pt-4 print:block">
              <ReportDisplay report={analysis} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}