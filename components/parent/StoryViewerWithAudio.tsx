'use client'

import { useState } from 'react'
import { Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import { useStoryNarrator } from '@/components/shared/tts/useStoryNarrator'
import { cn } from '@/lib/utils'
import type { StoryGenreId } from '@/lib/ai/story-genres'
import { getGenre } from '@/lib/ai/story-genres'

interface StoryViewerWithAudioProps {
  storyId: string
  storyText: string
  genre: StoryGenreId | null
  childDrawingUrl?: string | null
  preferredRate?: number
  preferredPitch?: number
  preferredLanguage?: 'en-US' | 'en-GB' | 'tr-TR'
}

function splitSentences(text: string): Array<{ text: string; charOffset: number }> {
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

export function StoryViewerWithAudio({
  storyId,
  storyText,
  genre,
  preferredRate = 0.85,
  preferredPitch = 1.1,
  preferredLanguage = 'en-US',
}: StoryViewerWithAudioProps) {
  const sentences = splitSentences(storyText)
  const [parentRating, setParentRating] = useState<number | null>(null)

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

  const genreInfo = genre ? getGenre(genre) : null
  const isPlaying = status === 'speaking'
  const isPaused = status === 'paused'
  const isFinished = status === 'finished'

  async function submitRating(rating: number) {
    setParentRating(rating)
    await fetch(`/api/story/${storyId}/feedback`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parentRating: rating }),
    }).catch(() => null)
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-blue-500" aria-hidden="true" />
          <span className="text-sm font-medium text-gray-700">Story</span>
          {genreInfo && (
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', genreInfo.bgClass, genreInfo.textClass)}>
              {genreInfo.emoji} {genreInfo.label}
            </span>
          )}
        </div>

        {/* Listen with child CTA */}
        <span className="text-xs text-blue-600 font-medium">Listen with your child →</span>
      </div>

      {/* Story text */}
      <div className="px-6 py-4" role="article" aria-label="Story text">
        <div className="space-y-3 text-base leading-relaxed text-gray-800">
          {sentences.map((s, i) => (
            <p
              key={i}
              className={cn(
                'rounded-xl px-3 py-1.5 transition-colors duration-200',
                i === currentSentenceIndex && isPlaying && 'bg-amber-50 text-amber-900',
              )}
            >
              {s.text}
            </p>
          ))}
        </div>
      </div>

      {/* Audio controls */}
      {status !== 'unsupported' && (
        <div className="border-t border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3">
            {/* Play/pause */}
            <button
              onClick={isPlaying ? pause : isPaused ? resume : play}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 text-white hover:bg-blue-600 active:scale-95 transition-all"
              aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              onClick={stop}
              disabled={status === 'idle'}
              className="rounded-full p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-30"
              aria-label="Stop narration"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              onClick={restart}
              disabled={status === 'idle'}
              className="rounded-full p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-30"
              aria-label="Restart narration"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Speed presets */}
            <div className="ml-auto flex gap-1.5" role="group" aria-label="Playback speed">
              {[{ label: '0.7×', rate: 0.7 }, { label: '1×', rate: 0.85 }, { label: '1.2×', rate: 1.2 }].map((p) => (
                <button
                  key={p.label}
                  onClick={() => setRate(p.rate)}
                  className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-200"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Voice picker */}
            {availableVoices.length > 1 && (
              <select
                className="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-600"
                value={selectedVoiceName ?? ''}
                onChange={(e) => selectVoice(e.target.value)}
                aria-label="Narrator voice"
              >
                {availableVoices.map((v, i) => (
                  <option key={v.name} value={v.name}>
                    Voice {i + 1}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* Parent rating */}
      {isFinished && (
        <div className="border-t border-gray-100 px-6 py-4">
          <p className="mb-2 text-xs font-medium text-gray-500">Rate this story (for your own reference)</p>
          <div className="flex gap-1" role="group" aria-label="Rate story 1 to 5 stars">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => submitRating(star)}
                className={cn(
                  'text-xl transition-transform hover:scale-110',
                  parentRating !== null && star <= parentRating ? 'opacity-100' : 'opacity-30',
                )}
                aria-label={`${star} star${star !== 1 ? 's' : ''}`}
              >
                ⭐
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Screen reader status */}
      <p className="sr-only" role="status" aria-live="polite">
        {isPlaying ? 'Story narration playing' :
         isPaused ? 'Story narration paused' :
         isFinished ? 'Story narration finished' : ''}
      </p>
    </div>
  )
}