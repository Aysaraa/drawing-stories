'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, Pause, Play, RefreshCw, Sparkles, Square, Volume2 } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { useCsrf } from '@/lib/hooks/use-csrf'
import { cn } from '@/lib/utils'

interface StoryDisplayProps {
  drawingId: string
  childId: string
  storyText: string | null
  storyId: string | null
}

function splitIntoParagraphs(text: string): string[] {
  return text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
}

// ─── Animated paragraph ───────────────────────────────────────────────────────

function StoryParagraph({
  text, delay, active,
}: { text: string; delay: number; active: boolean }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: 'easeOut' }}
      className={cn(
        'text-[1.05rem] leading-[1.85] transition-colors duration-300 sm:text-lg sm:leading-[1.9]',
        active ? 'text-amber-700 font-medium' : 'text-gray-700',
      )}
    >
      {text}
    </motion.p>
  )
}

// ─── Story narrator hook ──────────────────────────────────────────────────────

type NarratorState = 'idle' | 'playing' | 'paused'

function useStoryNarrator(text: string | null) {
  const [state, setState] = useState<NarratorState>('idle')
  const [activeParagraph, setActiveParagraph] = useState<number>(-1)
  const utterancesRef = useRef<SpeechSynthesisUtterance[]>([])
  const paragraphsRef = useRef<string[]>([])
  const currentIdxRef = useRef(0)

  // Find the best available voice: Google UK English Female → any en-GB → any en-
  const getVoice = useCallback((): SpeechSynthesisVoice | null => {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find((v) => v.name === 'Google UK English Female') ??
      voices.find((v) => v.lang === 'en-GB' && v.name.toLowerCase().includes('female')) ??
      voices.find((v) => v.lang === 'en-GB') ??
      voices.find((v) => v.lang.startsWith('en-')) ??
      null
    )
  }, [])

  const buildUtterances = useCallback(
    (paragraphs: string[]) => {
      const voice = getVoice()
      return paragraphs.map((para, i) => {
        const u = new SpeechSynthesisUtterance(para)
        if (voice) u.voice = voice
        u.lang = 'en-GB'
        u.rate = 0.92
        u.pitch = 1.05
        u.onstart = () => setActiveParagraph(i)
        u.onend = () => {
          if (i === paragraphs.length - 1) {
            setState('idle')
            setActiveParagraph(-1)
            currentIdxRef.current = 0
          }
        }
        u.onerror = () => {
          setState('idle')
          setActiveParagraph(-1)
        }
        return u
      })
    },
    [getVoice],
  )

  function play() {
    if (!text) return
    const paras = splitIntoParagraphs(text)
    paragraphsRef.current = paras

    if (state === 'paused') {
      window.speechSynthesis.resume()
      setState('playing')
      return
    }

    // Fresh start
    window.speechSynthesis.cancel()
    currentIdxRef.current = 0
    const utterances = buildUtterances(paras)
    utterancesRef.current = utterances
    setState('playing')

    // Queue all utterances — browser plays them sequentially
    utterances.forEach((u) => window.speechSynthesis.speak(u))
  }

  function pause() {
    window.speechSynthesis.pause()
    setState('paused')
  }

  function stop() {
    window.speechSynthesis.cancel()
    setState('idle')
    setActiveParagraph(-1)
    currentIdxRef.current = 0
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => { window.speechSynthesis.cancel() }
  }, [])

  // Voices load asynchronously — re-render once they're ready
  const [, setVoicesLoaded] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handler = () => setVoicesLoaded(true)
    window.speechSynthesis.addEventListener('voiceschanged', handler)
    // Defer to avoid synchronous setState inside effect body
    if (window.speechSynthesis.getVoices().length > 0) {
      queueMicrotask(() => setVoicesLoaded(true))
    }
    return () => window.speechSynthesis.removeEventListener('voiceschanged', handler)
  }, [])

  return { state, activeParagraph, play, pause, stop }
}

// ─── Generate section ─────────────────────────────────────────────────────────

function GenerateStorySection({ drawingId }: { drawingId: string }) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const csrf = useCsrf()

  async function handleGenerate() {
    setIsGenerating(true)
    setError(null)
    try {
      const res = await fetch('/api/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ drawingId }),
      })
      const data = await res.json() as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Story generation failed')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setIsGenerating(false)
    }
  }

  if (isGenerating) {
    return (
      <div className="flex flex-col items-center gap-5 py-20">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <motion.div
            className="absolute inset-0 rounded-full bg-amber-200/70"
            animate={{ scale: [1, 1.18, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <Loader2 className="relative h-9 w-9 animate-spin text-amber-600" aria-hidden="true" />
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-800">Writing your story…</p>
          <p className="mt-1 text-sm text-gray-500">This takes about 10–20 seconds</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 py-16">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-100 shadow-inner"
      >
        <Sparkles className="h-10 w-10 text-amber-500" aria-hidden="true" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="text-center"
      >
        <h2 className="mb-2 text-2xl font-bold text-gray-900">Ready for your story?</h2>
        <p className="max-w-xs text-gray-500">
          We&apos;ll create a magical story based on what you drew!
        </p>
      </motion.div>

      {error && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="max-w-xs rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-center text-sm text-red-600"
          role="alert"
        >
          {error}
        </motion.p>
      )}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        <Button
          size="lg"
          onClick={handleGenerate}
          className="rounded-2xl bg-amber-500 px-8 py-6 text-base font-bold text-white shadow-lg shadow-amber-200/60 hover:bg-amber-600 active:scale-95"
        >
          <Sparkles className="mr-2 h-5 w-5" aria-hidden="true" />
          Create my story!
        </Button>
      </motion.div>
    </div>
  )
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function StoryDisplay({ drawingId, childId, storyText, storyId }: StoryDisplayProps) {
  const paragraphs = storyText ? splitIntoParagraphs(storyText) : []
  const [visible, setVisible] = useState(false)
  const { state, activeParagraph, play, pause, stop } = useStoryNarrator(storyText)

  useEffect(() => {
    const id = setTimeout(() => setVisible(true), 300)
    return () => clearTimeout(id)
  }, [])

  return (
    <div className="mx-auto max-w-2xl">
      {/* Back link */}
      <div className="mb-6">
        <Link
          href={`/parent/children/${childId}`}
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 text-gray-500')}
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Back to profile
        </Link>
      </div>

      {/* Card */}
      <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
        {/* Header gradient strip */}
        <div
          className="h-2 w-full"
          style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f472b6 50%, #818cf8 100%)' }}
          aria-hidden="true"
        />

        <div className="px-6 py-8 sm:px-10">
          {/* Sparkles icon */}
          <div className="mb-6 flex justify-center">
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: 'backOut' }}
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 shadow-inner"
              aria-hidden="true"
            >
              <Sparkles className="h-8 w-8 text-amber-400" />
            </motion.div>
          </div>

          {/* Story content or generate prompt */}
          {storyText ? (
            <AnimatePresence>
              {visible && (
                <div className="space-y-5">
                  {paragraphs.map((para, i) => (
                    <StoryParagraph
                      key={i}
                      text={para}
                      delay={i * 0.45}
                      active={state === 'playing' && activeParagraph === i}
                    />
                  ))}
                </div>
              )}
            </AnimatePresence>
          ) : (
            <GenerateStorySection drawingId={drawingId} />
          )}

          {/* Listening progress bar */}
          {storyText && state !== 'idle' && (
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-amber-100">
              <motion.div
                className="h-full rounded-full bg-amber-400"
                animate={{ width: state === 'playing' ? '100%' : undefined }}
                transition={{ duration: paragraphs.length * 11, ease: 'linear' }}
              />
            </div>
          )}

          {/* Bottom actions */}
          {storyText && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: Math.min(paragraphs.length * 0.45, 3) + 0.4, duration: 0.5 }}
              className="mt-10 flex flex-col gap-3 border-t border-gray-100 pt-8 sm:flex-row"
            >
              {/* Listen / Pause / Resume */}
              <Button
                variant={state === 'idle' ? 'outline' : 'default'}
                size="lg"
                onClick={state === 'playing' ? pause : play}
                className={cn(
                  'flex-1 rounded-xl',
                  state === 'idle' && 'border-amber-200 text-amber-700 hover:bg-amber-50',
                  state === 'playing' && 'bg-amber-500 text-white hover:bg-amber-600',
                  state === 'paused' && 'bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-200',
                )}
                aria-label={state === 'playing' ? 'Pause' : state === 'paused' ? 'Resume' : 'Listen to story'}
              >
                {state === 'playing'
                  ? <><Pause className="mr-2 h-4 w-4" />Pause</>
                  : state === 'paused'
                  ? <><Play className="mr-2 h-4 w-4" />Resume</>
                  : <><Volume2 className="mr-2 h-4 w-4" />Listen</>
                }
              </Button>

              {/* Stop — only when narrator is active */}
              {state !== 'idle' ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={stop}
                  className="flex-1 rounded-xl border-gray-200 text-gray-500 hover:text-gray-700"
                >
                  <Square className="mr-2 h-4 w-4" />
                  Stop
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="lg"
                    disabled
                    className="flex-1 rounded-xl border-gray-200 text-gray-400"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    New version
                    <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs">Soon</span>
                  </Button>

                  <Link
                    href={`/child/draw?childId=${childId}`}
                    className={cn(
                      buttonVariants({ size: 'lg' }),
                      'flex-1 rounded-xl bg-amber-500 font-semibold text-white shadow hover:bg-amber-600 active:scale-95',
                    )}
                  >
                    Draw again!
                  </Link>
                </>
              )}
            </motion.div>
          )}
        </div>
      </div>

      {storyId && <p className="sr-only">Story ID: {storyId}</p>}
    </div>
  )
}