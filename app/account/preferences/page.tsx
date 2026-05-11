'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getVoicesForLanguage, waitForVoices } from '@/components/shared/tts/voice-selector'

const LANGUAGES = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'tr-TR', label: 'Turkish' },
] as const

type Language = 'en-US' | 'en-GB' | 'tr-TR'

interface Preferences {
  preferredLanguage: Language
  preferredRate: number
  preferredPitch: number
  preferredVoiceName: string | null
}

async function savePreferences(prefs: Preferences) {
  const res = await fetch('/api/account/preferences', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(prefs),
  })
  const data = await res.json() as { error?: string }
  if (!res.ok) throw new Error(data.error ?? 'Save failed')
}

export default function PreferencesPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [language, setLanguage] = useState<Language>('en-US')
  const [rate, setRate] = useState(0.85)
  const [pitch, setPitch] = useState(1.1)
  const [voiceName, setVoiceName] = useState<string | null>(null)
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])
  const [previewPlaying, setPreviewPlaying] = useState(false)

  // Load available voices when language changes
  useEffect(() => {
    async function load() {
      const voices = await getVoicesForLanguage(language)
      setAvailableVoices(voices)
      if (voices.length > 0 && !voiceName) {
        setVoiceName(voices[0]!.name)
      }
    }
    load().catch(() => null)
  }, [language, voiceName])

  function previewVoice() {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(
      'Once upon a time, in a land of bright colours, a little star began to shine.'
    )
    utter.lang = language
    utter.rate = rate
    utter.pitch = pitch

    waitForVoices().then((voices) => {
      const selected = voices.find((v) => v.name === voiceName)
      if (selected) utter.voice = selected
      setPreviewPlaying(true)
      utter.onend = () => setPreviewPlaying(false)
      utter.onerror = () => setPreviewPlaying(false)
      window.speechSynthesis.speak(utter)
    }).catch(() => null)
  }

  function handleSave() {
    startTransition(async () => {
      setError(null)
      setSaved(false)
      try {
        await savePreferences({ preferredLanguage: language, preferredRate: rate, preferredPitch: pitch, preferredVoiceName: voiceName })
        setSaved(true)
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      }
    })
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Audio Preferences</h1>
      <p className="mb-8 text-sm text-gray-500">
        These settings control how stories are read aloud to your child.
      </p>

      <div className="space-y-8 rounded-2xl border border-gray-200 bg-white p-6">
        {/* Language */}
        <div>
          <Label htmlFor="language" className="text-sm font-medium">Language</Label>
          <select
            id="language"
            className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
        </div>

        {/* Voice */}
        {availableVoices.length > 0 && (
          <div>
            <Label htmlFor="voice" className="text-sm font-medium">Narrator voice</Label>
            <select
              id="voice"
              className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={voiceName ?? ''}
              onChange={(e) => setVoiceName(e.target.value)}
            >
              {availableVoices.map((v, i) => (
                <option key={v.name} value={v.name}>
                  Voice {i + 1} ({v.name})
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={previewVoice}
              disabled={previewPlaying || !('speechSynthesis' in (typeof window !== 'undefined' ? window : {}))}
            >
              {previewPlaying ? 'Playing preview…' : 'Preview voice'}
            </Button>
          </div>
        )}

        {/* Speed */}
        <div>
          <Label htmlFor="rate" className="text-sm font-medium">
            Playback speed — {rate.toFixed(2)}×
          </Label>
          <input
            id="rate"
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={rate}
            onChange={(e) => setRate(parseFloat(e.target.value))}
            className="mt-2 w-full accent-blue-500"
            aria-label="Playback speed"
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>Slower (0.5×)</span>
            <span>Faster (1.5×)</span>
          </div>
        </div>

        {/* Pitch */}
        <div>
          <Label htmlFor="pitch" className="text-sm font-medium">
            Pitch — {pitch.toFixed(1)}
          </Label>
          <input
            id="pitch"
            type="range"
            min={0.8}
            max={1.4}
            step={0.05}
            value={pitch}
            onChange={(e) => setPitch(parseFloat(e.target.value))}
            className="mt-2 w-full accent-blue-500"
            aria-label="Narrator pitch"
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>Lower (0.8)</span>
            <span>Higher (1.4)</span>
          </div>
        </div>

        {/* Save */}
        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>
        )}
        {saved && (
          <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700" role="status">Preferences saved.</p>
        )}

        <Button
          onClick={handleSave}
          disabled={isPending}
          className="w-full"
        >
          {isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Save preferences
        </Button>
      </div>
    </div>
  )
}