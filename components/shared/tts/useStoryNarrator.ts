'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  selectBestVoice,
  getVoicesForLanguage,
  cacheVoiceSelection,
  waitForVoices,
} from './voice-selector'

// ─── Types ────────────────────────────────────────────────────────────────────

export type NarratorStatus =
  | 'idle'
  | 'loading'
  | 'speaking'
  | 'paused'
  | 'finished'
  | 'unsupported'
  | 'error'

export interface UseStoryNarratorOptions {
  text: string
  language?: 'en-GB' | 'en-US' | 'tr-TR'
  rate?: number
  pitch?: number
  onWordBoundary?: (charIndex: number, charLength: number) => void
  onSentenceBoundary?: (sentenceIndex: number) => void
  onEnd?: () => void
}

export interface UseStoryNarratorReturn {
  status: NarratorStatus
  play: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  restart: () => void
  setRate: (rate: number) => void
  setPitch: (pitch: number) => void
  selectedVoiceName: string | null
  availableVoices: SpeechSynthesisVoice[]
  selectVoice: (name: string) => void
  currentSentenceIndex: number
  currentWordCharIndex: number
}

// ─── Sentence splitter ────────────────────────────────────────────────────────

/**
 * Split text into sentences for iOS Safari chunked-utterance workaround.
 * Each chunk ends at a sentence-terminating punctuation.
 * Also returns each sentence's start character offset in the original text.
 */
function splitIntoSentences(text: string): Array<{ text: string; charOffset: number }> {
  const sentences: Array<{ text: string; charOffset: number }> = []
  // Match sentence-ending punctuation (. ! ?) optionally followed by quotes/parens
  const regex = /[^.!?]*[.!?]["')]*\s*/g
  let match: RegExpExecArray | null
  let lastIndex = 0

  while ((match = regex.exec(text)) !== null) {
    const sentence = match[0].trim()
    if (sentence) {
      sentences.push({ text: sentence, charOffset: lastIndex })
    }
    lastIndex = regex.lastIndex
  }

  // Anything after the last sentence terminator (no trailing punctuation)
  if (lastIndex < text.length) {
    const remainder = text.slice(lastIndex).trim()
    if (remainder) sentences.push({ text: remainder, charOffset: lastIndex })
  }

  // Ensure at least one sentence
  if (sentences.length === 0) {
    sentences.push({ text, charOffset: 0 })
  }

  return sentences
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useStoryNarrator({
  text,
  language = 'en-GB',
  rate: initialRate = 0.78,
  pitch: initialPitch = 1.0,
  onWordBoundary,
  onSentenceBoundary,
  onEnd,
}: UseStoryNarratorOptions): UseStoryNarratorReturn {
  // isSupported is computed at render time (safe — client component).
  // The INITIAL STATUS is always 'idle' so SSR and client HTML match exactly.
  // A useEffect below immediately updates to 'unsupported' on the client when needed.
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window

  const [status, setStatus] = useState<NarratorStatus>('idle')
  const [selectedVoiceName, setSelectedVoiceName] = useState<string | null>(null)
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])
  const [rate, setRateState] = useState(initialRate)
  const [pitch, setPitchState] = useState(initialPitch)
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0)
  const [currentWordCharIndex, setCurrentWordCharIndex] = useState(-1)

  // Ref to the selected voice object
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)
  // Sentence queue for iOS Safari chunking
  const sentencesRef = useRef<Array<{ text: string; charOffset: number }>>([])
  const currentSentenceIdxRef = useRef(0)
  const isStoppedRef = useRef(false)
  // Track when paused to handle stale resume on iOS
  const pausedAtSentenceRef = useRef(0)

  // ─── Load voices (+ mark unsupported after mount) ───────────────────────────
  // Detecting support inside this effect (not at useState init) keeps the
  // initial render identical between SSR and client, fixing hydration mismatches.

  useEffect(() => {
    if (!isSupported) {
      // Defer to avoid synchronous setState-in-effect lint warning.
      // Zero-delay is enough — hydration has already completed by this point.
      const t = setTimeout(() => setStatus('unsupported'), 0)
      return () => clearTimeout(t)
    }

    let cancelled = false

    async function load() {
      const voices = await getVoicesForLanguage(language)
      if (cancelled) return
      setAvailableVoices(voices)

      const best = await selectBestVoice(language)
      if (cancelled || !best) return
      voiceRef.current = best
      setSelectedVoiceName(best.name)
    }

    load().catch(() => null)
    return () => { cancelled = true }
  }, [isSupported, language])

  // ─── Build sentences when text changes ─────────────────────────────────────

  useEffect(() => {
    sentencesRef.current = splitIntoSentences(text)
  }, [text])

  // ─── Speak a single sentence utterance ─────────────────────────────────────
  // Use a ref to avoid circular-dependency lint error when the callback
  // recursively schedules the next sentence via utter.onend.
  const speakSentenceRef = useRef<(idx: number) => void>(() => undefined)

  const speakSentence = useCallback(
    (idx: number) => {
      speakSentenceRef.current(idx)
    },
    [],
  )

  useEffect(() => {
    speakSentenceRef.current = (idx: number) => {
      if (!isSupported) return
      // eslint-disable-next-line security/detect-object-injection -- idx is a controlled integer incremented internally
      const sentence = sentencesRef.current[idx]
      if (!sentence) {
        // All sentences done
        setStatus('finished')
        setCurrentSentenceIndex(sentencesRef.current.length - 1)
        onEnd?.()
        return
      }

      const utter = new SpeechSynthesisUtterance(sentence.text)
      if (voiceRef.current) utter.voice = voiceRef.current
      utter.lang = language
      utter.rate = rate
      utter.pitch = pitch
      utter.volume = 1.0

      currentSentenceIdxRef.current = idx
      setCurrentSentenceIndex(idx)
      onSentenceBoundary?.(idx)

      utter.onboundary = (e) => {
        if (e.name === 'word') {
          const globalCharIndex = sentence.charOffset + e.charIndex
          setCurrentWordCharIndex(globalCharIndex)
          onWordBoundary?.(globalCharIndex, e.charLength ?? 0)
        }
      }

      utter.onend = () => {
        if (isStoppedRef.current) return
        // Small pause between sentences for natural pacing (300 ms)
        setTimeout(() => {
          if (!isStoppedRef.current) speakSentenceRef.current(idx + 1)
        }, 300)
      }

      utter.onerror = (e) => {
        // 'interrupted' is not a real error — it means we called cancel()
        if (e.error === 'interrupted' || e.error === 'canceled') return
        setStatus('error')
      }

      window.speechSynthesis.speak(utter)
    }
  }, [isSupported, language, rate, pitch, onWordBoundary, onSentenceBoundary, onEnd])

  // ─── Controls ───────────────────────────────────────────────────────────────

  const play = useCallback(() => {
    if (!isSupported) return
    isStoppedRef.current = false
    window.speechSynthesis.cancel()
    setCurrentWordCharIndex(-1)
    setCurrentSentenceIndex(0)
    currentSentenceIdxRef.current = 0
    setStatus('speaking')
    // iOS requires the first speak() to be in a user gesture — this function
    // is always called from a button click, so it satisfies that requirement.
    speakSentence(0)
  }, [isSupported, speakSentence])

  const pause = useCallback(() => {
    if (!isSupported) return
    pausedAtSentenceRef.current = currentSentenceIdxRef.current
    window.speechSynthesis.pause()
    setStatus('paused')
  }, [isSupported])

  const resume = useCallback(() => {
    if (!isSupported) return
    // Safety: if speechSynthesis state is stale (common on iOS after 15s pause),
    // restart from the beginning of the paused sentence.
    if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
      isStoppedRef.current = false
      setStatus('speaking')
      speakSentence(pausedAtSentenceRef.current)
      return
    }
    window.speechSynthesis.resume()
    setStatus('speaking')
  }, [isSupported, speakSentence])

  const stop = useCallback(() => {
    if (!isSupported) return
    isStoppedRef.current = true
    window.speechSynthesis.cancel()
    setStatus('idle')
    setCurrentWordCharIndex(-1)
    setCurrentSentenceIndex(0)
    currentSentenceIdxRef.current = 0
  }, [isSupported])

  const restart = useCallback(() => {
    if (!isSupported) return
    isStoppedRef.current = false
    window.speechSynthesis.cancel()
    setCurrentWordCharIndex(-1)
    setCurrentSentenceIndex(0)
    currentSentenceIdxRef.current = 0
    setStatus('speaking')
    speakSentence(0)
  }, [isSupported, speakSentence])

  const setRate = useCallback((r: number) => {
    setRateState(Math.max(0.5, Math.min(1.5, r)))
  }, [])

  const setPitch = useCallback((p: number) => {
    setPitchState(Math.max(0.8, Math.min(1.4, p)))
  }, [])

  const selectVoice = useCallback(
    (name: string) => {
      if (!isSupported) return
      waitForVoices().then((voices) => {
        const found = voices.find((v) => v.name === name)
        if (found) {
          voiceRef.current = found
          setSelectedVoiceName(found.name)
          cacheVoiceSelection(found.name)
        }
      }).catch(() => null)
    },
    [isSupported],
  )

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isSupported) {
        isStoppedRef.current = true
        window.speechSynthesis.cancel()
      }
    }
  }, [isSupported])

  return {
    status,
    play,
    pause,
    resume,
    stop,
    restart,
    setRate,
    setPitch,
    selectedVoiceName,
    availableVoices,
    selectVoice,
    currentSentenceIndex,
    currentWordCharIndex,
  }
}