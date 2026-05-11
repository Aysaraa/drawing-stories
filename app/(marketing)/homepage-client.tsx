'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, RotateCcw, X } from 'lucide-react'
import { DEMO_DRAWINGS, type DemoDrawing } from '@/lib/demo/sample-content'
import { useStoryNarrator } from '@/components/shared/tts/useStoryNarrator'

type Section = 'hero-animation' | 'demo-card' | 'sample-player'

interface HomepageClientProps {
  section: Section
  demoId?: string
}

// ─── Floating drawing canvas (hero) ──────────────────────────────────────────

function HeroAnimation() {
  return (
    <div className="relative flex h-[420px] w-full items-center justify-center sm:h-[480px]">

      {/* Outer orbit ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        className="absolute h-72 w-72 rounded-full border border-dashed border-amber-200/60 sm:h-80 sm:w-80"
        aria-hidden="true"
      />

      {/* Floating emoji satellites */}
      {[
        { emoji: '🌟', angle: 0,   size: 'text-2xl', delay: 0 },
        { emoji: '🎨', angle: 90,  size: 'text-xl',  delay: 0.5 },
        { emoji: '📖', angle: 180, size: 'text-2xl', delay: 1 },
        { emoji: '✨', angle: 270, size: 'text-xl',  delay: 1.5 },
      ].map((sat, i) => {
        const rad = (sat.angle * Math.PI) / 180
        const r = 148
        return (
          <motion.div
            key={i}
            className={`absolute ${sat.size}`}
            style={{ left: `calc(50% + ${r * Math.cos(rad)}px - 16px)`, top: `calc(50% + ${r * Math.sin(rad)}px - 16px)` }}
            animate={{ y: [-4, 4, -4], scale: [1, 1.1, 1] }}
            transition={{ duration: 3, delay: sat.delay, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            {sat.emoji}
          </motion.div>
        )
      })}

      {/* Central drawing card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative z-10 h-52 w-52 overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-amber-200/40 sm:h-60 sm:w-60"
        style={{ border: '1.5px solid rgba(251,191,36,0.25)' }}
      >
        {/* Paper texture */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-50/40 via-white to-orange-50/20" aria-hidden="true" />

        {/* Animated SVG drawing */}
        <svg
          viewBox="0 0 200 200"
          className="absolute inset-0 h-full w-full p-5"
          aria-label="Animated child drawing"
        >
          {/* Ground */}
          <motion.ellipse
            cx="100" cy="165" rx="65" ry="8"
            fill="#BBF7D0"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          />
          {/* House body */}
          <motion.rect
            x="58" y="110" width="84" height="60" rx="3"
            fill="#FEF3C7" stroke="#FCD34D" strokeWidth="2"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          />
          {/* Roof */}
          <motion.polygon
            points="50,113 100,68 150,113"
            fill="#F97316" stroke="#EA580C" strokeWidth="2"
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
          />
          {/* Door */}
          <motion.rect
            x="87" y="135" width="26" height="35" rx="13"
            fill="#92400E"
            style={{ originY: 1 }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
            transition={{ duration: 0.4, delay: 0.9 }}
          />
          {/* Window left */}
          <motion.rect
            x="63" y="118" width="20" height="18" rx="3"
            fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="1.5"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
          />
          {/* Window cross */}
          <motion.line x1="73" y1="118" x2="73" y2="136" stroke="#7DD3FC" strokeWidth="1"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} />
          <motion.line x1="63" y1="127" x2="83" y2="127" stroke="#7DD3FC" strokeWidth="1"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} />
          {/* Window right */}
          <motion.rect
            x="117" y="118" width="20" height="18" rx="3"
            fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="1.5"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
          />
          {/* Tree */}
          <motion.circle
            cx="40" cy="130" r="16"
            fill="#4ADE80"
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ duration: 0.4, delay: 1.3, type: 'spring', stiffness: 200 }}
          />
          <motion.rect
            x="37" y="143" width="6" height="18" rx="2"
            fill="#92400E"
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
            transition={{ duration: 0.3, delay: 1.4 }}
          />
          {/* Sun */}
          <motion.circle
            cx="162" cy="42" r="14"
            fill="#FDE68A"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.5, type: 'spring' }}
          />
          {/* Sun rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((ang, i) => {
            const r2 = (ang * Math.PI) / 180
            return (
              <motion.line
                key={i}
                x1={162 + 17 * Math.cos(r2)} y1={42 + 17 * Math.sin(r2)}
                x2={162 + 22 * Math.cos(r2)} y2={42 + 22 * Math.sin(r2)}
                stroke="#F59E0B" strokeWidth="2" strokeLinecap="round"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ delay: 1.6 + i * 0.04 }}
              />
            )
          })}
          {/* Smoke puffs */}
          {[0, 1, 2].map((j) => (
            <motion.circle
              key={j}
              cx={100 + j * 6 - 6} cy={60}
              r={5 + j * 2}
              fill="#E5E7EB" opacity={0.7}
              initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 0.7, 0], y: [-15 - j * 8] }}
              transition={{ duration: 2.5, delay: 2 + j * 0.3, repeat: Infinity, repeatDelay: 1 }}
            />
          ))}
        </svg>
      </motion.div>

      {/* Story bubble */}
      <motion.div
        initial={{ opacity: 0, x: 20, y: 10 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.8, duration: 0.5 }}
        className="absolute -right-2 bottom-16 z-20 max-w-[160px] rounded-2xl bg-white px-3.5 py-2.5 shadow-xl shadow-gray-200/60 sm:-right-6"
        style={{ border: '1px solid rgba(251,191,36,0.3)' }}
        aria-hidden="true"
      >
        <p className="font-rounded text-xs font-semibold leading-tight text-gray-700">
          ✨ &ldquo;Once upon a time...&rdquo;
        </p>
        {/* Tail */}
        <div className="absolute -left-2 top-3 h-0 w-0 border-y-4 border-r-8 border-y-transparent border-r-white" />
      </motion.div>

      {/* Report badge */}
      <motion.div
        initial={{ opacity: 0, x: -20, y: -10 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 2.1, duration: 0.5 }}
        className="absolute -left-2 top-16 z-20 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-xl shadow-gray-200/60 sm:-left-6"
        style={{ border: '1px solid rgba(59,130,246,0.2)' }}
        aria-hidden="true"
      >
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs">✦</div>
        <p className="text-xs font-semibold text-gray-700">Parent report ready</p>
      </motion.div>
    </div>
  )
}

// ─── Demo card ────────────────────────────────────────────────────────────────

function DemoCard({ demo }: { demo: DemoDrawing }) {
  const [isOpen, setIsOpen] = useState(false)

  const bgMap: Record<string, string> = {
    'bg-yellow-100': 'bg-gradient-to-br from-yellow-100 to-amber-200',
    'bg-green-100':  'bg-gradient-to-br from-green-100 to-emerald-200',
    'bg-blue-100':   'bg-gradient-to-br from-blue-100 to-sky-200',
  }

  return (
    <>
      <motion.button
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.06, y: -4 }}
        whileTap={{ scale: 0.97 }}
        className="flex flex-col items-center gap-3 rounded-2xl border border-white/25 bg-white/20 p-5 backdrop-blur-md transition-shadow hover:shadow-xl hover:shadow-black/10"
        aria-label={`Try demo — age ${demo.age} drawing`}
      >
        <div className={`flex h-20 w-20 items-center justify-center rounded-2xl ${bgMap[demo.thumbnailBg] ?? demo.thumbnailBg} text-4xl shadow-sm`} aria-hidden="true">
          {demo.thumbnailEmoji}
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-white">Age {demo.age}</p>
          <p className="text-xs text-white/70">Tap to explore</p>
        </div>
      </motion.button>

      <AnimatePresence>
        {isOpen && <DemoModal demo={demo} onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </>
  )
}

// ─── Demo modal ───────────────────────────────────────────────────────────────

function DemoModal({ demo, onClose }: { demo: DemoDrawing; onClose: () => void }) {
  const [tab, setTab] = useState<'story' | 'report'>('story')
  const { status, play, pause, resume, restart } = useStoryNarrator({ text: demo.story, language: 'en-GB' })
  const isPlaying = status === 'speaking'
  const isPaused  = status === 'paused'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
      role="dialog" aria-modal="true"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.96 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-amber-50 to-orange-50 px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${demo.thumbnailBg === 'bg-yellow-100' ? 'from-yellow-200 to-amber-300' : demo.thumbnailBg === 'bg-green-100' ? 'from-green-200 to-emerald-300' : 'from-blue-200 to-sky-300'} text-2xl shadow-sm`}>
                {demo.thumbnailEmoji}
              </div>
              <div>
                <p className="font-heading text-base font-normal text-gray-900">Drawing Stories</p>
                <p className="text-xs text-gray-400">Age {demo.age} sample · real AI output</p>
              </div>
            </div>
            <button onClick={onClose} className="rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-white">
          {(['story', 'report'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3.5 text-sm font-semibold transition-all ${
                tab === t
                  ? 'border-b-2 border-amber-500 text-amber-600'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {t === 'story' ? '📖  Story' : '🔍  Parent Report'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="max-h-56 overflow-y-auto p-6">
          {tab === 'story' ? (
            <p className="font-rounded text-base leading-relaxed text-gray-700">
              &ldquo;{demo.story}&rdquo;
            </p>
          ) : (
            <div className="space-y-3">
              {demo.report.observations.map((obs, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl border border-blue-50 bg-blue-50/50 p-3">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs text-blue-500" aria-hidden="true">✦</span>
                  <p className="text-sm text-gray-700">{obs}</p>
                </div>
              ))}
              <div className="mt-3 rounded-xl bg-amber-50 p-3.5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-600">Conversation starters</p>
                {demo.report.conversationStarters.map((s, i) => (
                  <p key={i} className="mb-1 text-sm text-gray-600">
                    <span className="mr-1.5 font-bold text-amber-400">→</span>{s}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Audio controls */}
        {tab === 'story' && (
          <div className="border-t border-gray-100 bg-gray-50/50 px-6 py-4">
            <div className="flex items-center gap-3">
              <button
                onClick={isPlaying ? pause : isPaused ? resume : play}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white shadow-md shadow-amber-200/60 hover:bg-amber-600 active:scale-95 transition-all"
                aria-label={isPlaying ? 'Pause' : 'Play story'}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
              </button>
              <button onClick={restart} className="rounded-full p-2 text-gray-400 hover:bg-gray-200" aria-label="Restart">
                <RotateCcw className="h-4 w-4" />
              </button>
              <p className="text-xs text-gray-400">
                {status === 'unsupported' ? 'Read-aloud not supported here' :
                 isPlaying ? '🎵 Listening...' :
                 status === 'finished' ? '🌟 The End!' : 'Press ▶ to listen'}
              </p>
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="bg-white px-6 pb-6 pt-3">
          <a
            href="/register"
            className="block w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 text-center text-sm font-bold text-white shadow-md shadow-amber-200/60 transition-all hover:shadow-lg active:scale-95"
          >
            Create your own story — free →
          </a>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Sample player ────────────────────────────────────────────────────────────

function SamplePlayer({ demo }: { demo: DemoDrawing }) {
  const sentences = demo.story.split(/(?<=[.!?])\s+/).filter(Boolean)
  const {
    status, play, pause, resume, restart,
    currentSentenceIndex, availableVoices, selectedVoiceName, selectVoice,
  } = useStoryNarrator({ text: demo.story, language: 'en-GB' })

  const isPlaying  = status === 'speaking'
  const isPaused   = status === 'paused'
  const isFinished = status === 'finished'

  const WAVEFORM = [8,12,18,10,22,14,8,20,15,24,11,19,14,22,18,10,26,14,9,21,15,23,11,18,13,20,16,11]

  // Detect Chrome only on the client — useState ensures SSR/client HTML matches
  const [isChrome, setIsChrome] = useState(false)
  useEffect(() => {
    const t = setTimeout(() =>
      setIsChrome(/Chrome/.test(navigator.userAgent) && !/Edg|OPR/.test(navigator.userAgent))
    , 0)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-2xl shadow-purple-200/40" style={{ border: '1.5px solid rgba(168,85,247,0.15)' }}>
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-violet-100 via-purple-100 to-fuchsia-100 px-6 py-5 text-center">
        <p className="font-heading text-lg text-violet-700">Your child&apos;s story</p>
        <p className="mt-0.5 text-xs text-violet-400">Real product · Running live in your browser</p>
      </div>

      {/* Chrome recommendation banner */}
      {!isChrome && status !== 'unsupported' && (
        <div className="flex items-center gap-2 bg-amber-50 px-5 py-2.5">
          <span className="text-base" aria-hidden="true">💡</span>
          <p className="text-xs text-amber-700">
            For the best voice quality, open this page in{' '}
            <span className="font-bold">Google Chrome</span>.
          </p>
        </div>
      )}

      {/* Story text */}
      <div className="max-h-44 overflow-y-auto px-6 py-5">
        <div className="font-rounded space-y-1 text-base leading-relaxed text-gray-700">
          {sentences.map((s, i) => (
            <span
              key={i}
              className={`inline transition-all duration-300 ${
                i === currentSentenceIndex && isPlaying
                  ? 'rounded-md bg-amber-100 px-1 py-0.5 text-amber-900 font-semibold'
                  : ''
              }`}
            >
              {s}{' '}
            </span>
          ))}
        </div>
      </div>

      {/* Waveform — fixed height container, scaleY so layout never shifts */}
      <div className="flex h-8 items-center justify-center gap-0.5 px-6 pb-2" aria-hidden="true">
        {WAVEFORM.map((h, i) => (
          <motion.div
            key={i}
            className="w-1.5 rounded-full bg-violet-200"
            style={{ height: h, originY: 0.5 }}
            animate={isPlaying ? { scaleY: [1, 0.3, 1] } : { scaleY: 1 }}
            transition={{
              duration: 0.55 + (i % 5) * 0.08,
              delay: isPlaying ? (i % 7) * 0.06 : 0,
              repeat: isPlaying ? Infinity : 0,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Controls */}
      <div className="border-t border-gray-100 bg-gray-50/50 px-6 py-5">
        <div className="flex items-center justify-center gap-5">
          <button
            onClick={restart}
            disabled={status === 'idle'}
            className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-200 disabled:opacity-30"
            aria-label="Restart story"
          >
            <RotateCcw className="h-5 w-5" />
          </button>

          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={isPlaying ? pause : isPaused ? resume : play}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-300/50"
            aria-label={isPlaying ? 'Pause story' : 'Play story aloud'}
          >
            {isPlaying
              ? <Pause className="h-6 w-6" />
              : <Play className="ml-0.5 h-6 w-6" />}
          </motion.button>

          <div className="w-10" />
        </div>

        {/* Voice picker */}
        {availableVoices.length > 1 && (
          <div className="mt-4">
            <label htmlFor="sample-voice-picker" className="mb-1 block text-center text-xs text-gray-400">
              Voice
            </label>
            <select
              id="sample-voice-picker"
              value={selectedVoiceName ?? ''}
              onChange={(e) => selectVoice(e.target.value)}
              className="mx-auto block w-full max-w-xs rounded-xl border border-gray-200 bg-white px-3 py-2 text-center text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-300"
            >
              {availableVoices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name.replace(/\s*\(.*?\)\s*/g, '')}
                  {!v.localService ? ' ✨' : ''}
                </option>
              ))}
            </select>
            <p className="mt-1 text-center text-xs text-gray-400">✨ = premium cloud voice</p>
          </div>
        )}

        {isFinished && (
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-center text-sm font-semibold text-green-600"
          >
            🌟 The End — what did you think?
          </motion.p>
        )}
        {status === 'unsupported' && (
          <p className="mt-3 text-center text-xs text-gray-400">
            Read-aloud isn&apos;t available in this browser — read together instead.
          </p>
        )}
      </div>
    </div>
  )
}

// ─── Router ───────────────────────────────────────────────────────────────────

export function HomepageClient({ section, demoId }: HomepageClientProps) {
  if (section === 'hero-animation') return <HeroAnimation />

  const demo = DEMO_DRAWINGS.find((d) => d.id === demoId)

  if (section === 'demo-card') {
    if (!demo) return null
    return <DemoCard demo={demo} />
  }

  if (section === 'sample-player') {
    if (!demo) return null
    return <SamplePlayer demo={demo} />
  }

  return null
}