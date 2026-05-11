'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  Pause,
  Play,
  RefreshCcw,
  RotateCcw,
  Square,
  VolumeX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useStoryNarrator } from '@/components/shared/tts/useStoryNarrator'
import {
  STORY_GENRES,
  GENRE_GRADIENTS,
  type StoryGenreId,
} from '@/lib/ai/story-genres'

// ─── Types ────────────────────────────────────────────────────────────────────

interface StoryPlayerProps {
  storyId: string
  storyText: string
  genre: StoryGenreId | null
  childId: string
  drawingId: string
  preferredRate?: number
  preferredPitch?: number
  preferredLanguage?: 'en-US' | 'en-GB' | 'tr-TR'
}

// ─── Sentence splitter (client-side) for highlighting ────────────────────────

function splitIntoSentences(text: string): Array<{ text: string; charOffset: number }> {
  const sentences: Array<{ text: string; charOffset: number }> = []
  const regex = /[^.!?]*[.!?]["')]*\s*/g
  let match: RegExpExecArray | null
  let last = 0
  while ((match = regex.exec(text)) !== null) {
    const s = match[0].trim()
    if (s) sentences.push({ text: s, charOffset: last })
    last = regex.lastIndex
  }
  if (last < text.length) {
    const r = text.slice(last).trim()
    if (r) sentences.push({ text: r, charOffset: last })
  }
  return sentences.length > 0 ? sentences : [{ text, charOffset: 0 }]
}

// ─── Genre picker modal ───────────────────────────────────────────────────────

function GenrePicker({
  onSelect,
  onClose,
}: {
  onSelect: (genre: StoryGenreId) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label="Choose a story type">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">What kind of story?</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close genre picker">✕</Button>
        </div>

        <Button
          className="mb-4 w-full rounded-2xl bg-gradient-to-r from-purple-400 to-pink-400 py-3 text-base font-bold text-white"
          onClick={() => {
            const genres = STORY_GENRES
            const random = genres[Math.floor(Math.random() * genres.length)]!
            onSelect(random.id)
          }}
        >
          ✨ Surprise me!
        </Button>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STORY_GENRES.map((g) => (
            <button
              key={g.id}
              onClick={() => onSelect(g.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-2xl border-2 p-3 text-center transition-all hover:scale-105 active:scale-95',
                g.bgClass,
              )}
            >
              <span className="text-2xl" role="img" aria-hidden="true">{g.emoji}</span>
              <span className={cn('text-xs font-semibold', g.textClass)}>{g.label}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  )
}

// ─── End-of-story screen ──────────────────────────────────────────────────────

function EndScreen({
  storyId,
  drawingId,
  childId,
  onReadAgain,
  onNewStory,
  onPickGenre,
}: {
  storyId: string
  drawingId: string
  childId: string
  onReadAgain: () => void
  onNewStory: () => void
  onPickGenre: () => void
}) {
  const router = useRouter()
  const [liked, setLiked] = useState<boolean | null>(null)

  async function sendFeedback(childLikedIt: boolean) {
    setLiked(childLikedIt)
    await fetch(`/api/story/${storyId}/feedback`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ childLikedIt }),
    }).catch(() => null)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-6 py-8 text-center"
    >
      <motion.div
        animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 1.5, delay: 0.3 }}
        className="text-6xl"
        aria-hidden="true"
      >
        🌟
      </motion.div>

      <h2 className="text-2xl font-bold text-gray-900">The End!</h2>

      {liked === null && (
        <div>
          <p className="mb-3 text-gray-600">Did you like the story?</p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => sendFeedback(true)}
              className="rounded-full border-2 border-yellow-200 bg-yellow-50 p-4 text-4xl transition-all hover:scale-110 active:scale-95"
              aria-label="I liked it"
            >
              😊
            </button>
            <button
              onClick={() => sendFeedback(false)}
              className="rounded-full border-2 border-gray-200 bg-gray-50 p-4 text-4xl transition-all hover:scale-110 active:scale-95"
              aria-label="It was okay"
            >
              😐
            </button>
          </div>
        </div>
      )}

      {liked !== null && (
        <p className="text-gray-500">{liked ? 'Great!' : 'Thanks for letting us know!'}</p>
      )}

      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button
          onClick={onReadAgain}
          className="w-full rounded-2xl bg-amber-500 text-base font-bold text-white hover:bg-amber-600"
        >
          <RefreshCcw className="mr-2 h-4 w-4" aria-hidden="true" />
          Read it again
        </Button>
        <Button
          variant="outline"
          onClick={onNewStory}
          className="w-full rounded-2xl border-amber-200 text-base font-semibold text-amber-700"
        >
          Make a new story
        </Button>
        <Button
          variant="outline"
          onClick={onPickGenre}
          className="w-full rounded-2xl text-base font-semibold"
        >
          Try a different kind
        </Button>
        <Button
          variant="ghost"
          onClick={() => router.push(`/parent/children/${childId}/drawings/${drawingId}`)}
          className="w-full rounded-2xl text-sm text-gray-400"
        >
          Show parent
        </Button>
      </div>
    </motion.div>
  )
}

// ─── Main StoryPlayer ─────────────────────────────────────────────────────────

export function StoryPlayer({
  storyId,
  storyText,
  genre,
  childId,
  drawingId,
  preferredRate = 0.85,
  preferredPitch = 1.1,
  preferredLanguage = 'en-US',
}: StoryPlayerProps) {
  const router = useRouter()
  const sentences = splitIntoSentences(storyText)
  const [showGenrePicker, setShowGenrePicker] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [regenError, setRegenError] = useState<string | null>(null)
  const [readAlongMode, setReadAlongMode] = useState(true)

  const {
    status,
    play,
    pause,
    resume,
    stop,
    restart,
    setRate,
    selectedVoiceName,
    availableVoices,
    selectVoice,
    currentSentenceIndex,
  } = useStoryNarrator({
    text: storyText,
    language: preferredLanguage,
    rate: preferredRate,
    pitch: preferredPitch,
  })

  const gradientClass = genre
    // eslint-disable-next-line security/detect-object-injection -- genre is a validated StoryGenreId enum value
    ? GENRE_GRADIENTS[genre]
    : 'from-amber-50 via-rose-50 to-orange-50'

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === ' ') {
        e.preventDefault()
        if (status === 'speaking') pause()
        else if (status === 'paused') resume()
        else if (status === 'idle' || status === 'finished') play()
      }
      if (e.key === 'r' || e.key === 'R') restart()
      if (e.key === 's' || e.key === 'S') stop()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [status, pause, resume, play, restart, stop])

  async function handleRegenerate(requestedGenre?: StoryGenreId) {
    setShowGenrePicker(false)
    setIsRegenerating(true)
    setRegenError(null)
    try {
      const res = await fetch('/api/story/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originalStoryId: storyId, requestedGenre }),
      })
      const data = await res.json() as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Regeneration failed')
      router.refresh()
    } catch (e) {
      setRegenError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setIsRegenerating(false)
    }
  }

  const isFinished = status === 'finished'
  const isPlaying = status === 'speaking'
  const isPaused = status === 'paused'
  const isUnsupported = status === 'unsupported'

  return (
    <div className={cn('min-h-screen bg-gradient-to-b', gradientClass)}>
      {/* Floating decorative elements */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {['✦', '·', '✦', '·', '✦'].map((dot, i) => (
          <span
            key={i}
            className="absolute animate-pulse text-amber-200 opacity-40"
            style={{
              top: `${10 + i * 18}%`,
              left: `${5 + i * 20}%`,
              fontSize: i % 2 === 0 ? '20px' : '8px',
              animationDelay: `${i * 0.7}s`,
              animationDuration: `${3 + i}s`,
            }}
          >
            {dot}
          </span>
        ))}
      </div>

      <div className="relative mx-auto max-w-xl px-6 py-10">
        {/* Header controls */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => setReadAlongMode((v) => !v)}
            className="rounded-full bg-white/60 px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm backdrop-blur-sm"
            aria-pressed={readAlongMode}
          >
            {readAlongMode ? 'Reading along ✓' : 'One sentence'}
          </button>

          {availableVoices.length > 1 && (
            <select
              className="rounded-full bg-white/60 px-3 py-1.5 text-xs text-gray-600 shadow-sm backdrop-blur-sm"
              value={selectedVoiceName ?? ''}
              onChange={(e) => selectVoice(e.target.value)}
              aria-label="Choose narrator voice"
            >
              {availableVoices.map((v, i) => (
                <option key={v.name} value={v.name}>
                  Voice {i + 1}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Unsupported browser fallback */}
        {isUnsupported && (
          <div className="mb-6 rounded-2xl bg-white/80 p-4 text-center text-sm text-gray-600">
            <VolumeX className="mx-auto mb-2 h-6 w-6 text-gray-400" aria-hidden="true" />
            Your browser doesn&apos;t support reading aloud. You can read the story together with your child.
          </div>
        )}

        {/* Story text */}
        {!isFinished && (
          <div
            className="mb-24 space-y-4 text-xl leading-relaxed text-gray-900 sm:text-2xl"
            role="article"
            aria-label="Story text"
          >
            {sentences.map((s, i) => {
              const isActive = i === currentSentenceIndex && isPlaying
              const isRead = i < currentSentenceIndex
              const shouldShow = readAlongMode || i === currentSentenceIndex || status === 'idle'

              if (!shouldShow) return null

              return (
                <motion.p
                  key={i}
                  initial={readAlongMode ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: readAlongMode ? i * 0.15 : 0, duration: 0.4 }}
                  className={cn(
                    'rounded-2xl px-4 py-2 transition-all duration-300',
                    isActive && 'bg-amber-100 shadow-sm',
                    isRead && isPlaying && 'opacity-50',
                  )}
                >
                  {s.text}
                </motion.p>
              )
            })}
          </div>
        )}

        {/* End screen */}
        {isFinished && (
          <EndScreen
            storyId={storyId}
            drawingId={drawingId}
            childId={childId}
            onReadAgain={restart}
            onNewStory={() => handleRegenerate()}
            onPickGenre={() => setShowGenrePicker(true)}
          />
        )}

        {/* Error */}
        {regenError && (
          <p className="mb-4 text-center text-sm text-red-500" role="alert">{regenError}</p>
        )}
      </div>

      {/* Sticky control bar */}
      {!isFinished && (
        <div className="fixed bottom-0 left-0 right-0 z-10 border-t border-white/40 bg-white/80 px-6 py-4 backdrop-blur-md">
          <div className="mx-auto flex max-w-xl flex-col gap-3">
            {/* Speed buttons */}
            <div className="flex justify-center gap-2" role="group" aria-label="Playback speed">
              {[
                { label: 'Slower', rate: 0.7 },
                { label: 'Normal', rate: 0.85 },
                { label: 'Faster', rate: 1.0 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setRate(preset.rate)}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Main controls */}
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={stop}
                disabled={status === 'idle'}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-30"
                aria-label="Stop story"
              >
                <Square className="h-5 w-5" aria-hidden="true" />
              </button>

              {/* Big play/pause */}
              <button
                onClick={
                  isPlaying ? pause :
                  isPaused ? resume :
                  play
                }
                className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg transition-all hover:bg-amber-600 hover:shadow-xl active:scale-95"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                disabled={isUnsupported || isRegenerating}
              >
                {isPlaying ? (
                  <Pause className="h-8 w-8" aria-hidden="true" />
                ) : (
                  <Play className="ml-1 h-8 w-8" aria-hidden="true" />
                )}
              </button>

              <button
                onClick={restart}
                disabled={status === 'idle'}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-30"
                aria-label="Restart story"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Screen reader status announcement */}
            <p className="sr-only" role="status" aria-live="polite">
              {isPlaying ? 'Story is playing' :
               isPaused ? 'Story paused' :
               isFinished ? 'Story finished' :
               'Story ready to play'}
            </p>
          </div>
        </div>
      )}

      {/* Genre picker modal */}
      <AnimatePresence>
        {showGenrePicker && (
          <GenrePicker
            onSelect={(genre) => handleRegenerate(genre)}
            onClose={() => setShowGenrePicker(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}