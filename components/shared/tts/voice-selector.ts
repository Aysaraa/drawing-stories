/**
 * Voice selection algorithm for Web Speech API.
 *
 * Scores available voices by quality and suitability for children's content,
 * then caches the selection in localStorage for consistent experience.
 */

// Cache key versioned — bump to force re-selection after scoring changes
const CACHE_KEY = 'drawing-stories:preferred-voice:v2'
const FEMALE_NAME_FRAGMENTS = [
  'samantha', 'victoria', 'karen', 'moira', 'fiona', 'emily', 'susan',
  'zira', 'hazel', 'allison', 'ava', 'tessa', 'nicky', 'sarah',
]

/**
 * Score a single voice for use with children's stories.
 * Higher score = better candidate.
 */
function scoreVoice(voice: SpeechSynthesisVoice, language: string): number {
  const nameLower = voice.name.toLowerCase()
  let score = 0

  // Wrong language — immediately disqualify
  const langBase = language.split('-')[0]!.toLowerCase()
  const voiceLangBase = voice.lang.split('-')[0]!.toLowerCase()
  if (voiceLangBase !== langBase) return -1

  // ── Preferred voice: Google UK English Female ──────────────────────────────
  // Warm, clear, and widely available in Chrome. Always the top pick when present.
  if (nameLower === 'google uk english female') return 999

  // Runner-up: Google US English Female
  if (nameLower === 'google us english') return 990

  // ── Other Google cloud voices ──────────────────────────────────────────────
  if (/^google/.test(nameLower)) score += 80

  // ── Generic quality signals ────────────────────────────────────────────────

  // Child/kid voice label
  if (/child|kid/.test(nameLower)) score += 60

  // Cloud/neural/premium voices
  if (/natural|premium|enhanced|neural|online/.test(nameLower)) score += 50

  // Non-local (cloud-based) voices
  if (!voice.localService) score += 20

  // Browser default for the language
  if (voice.default) score += 30

  // Female-sounding voice heuristic
  if (FEMALE_NAME_FRAGMENTS.some((f) => nameLower.includes(f))) score += 15

  // Exact language match (e.g. en-GB preferred when language='en-GB')
  if (voice.lang.toLowerCase() === language.toLowerCase()) score += 10

  return score
}

/**
 * Wait for voices to load in browsers that load them asynchronously.
 * Returns immediately if voices are already available.
 */
export function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      resolve(voices)
      return
    }

    const handler = () => {
      resolve(window.speechSynthesis.getVoices())
      window.speechSynthesis.removeEventListener('voiceschanged', handler)
    }
    window.speechSynthesis.addEventListener('voiceschanged', handler)

    // Fallback: resolve after 2 seconds even if event never fires
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 2000)
  })
}

/**
 * Pick the best voice for the given language using the scoring algorithm.
 * Checks localStorage cache first; caches the result after selection.
 */
export async function selectBestVoice(
  language: string,
  forceRefresh = false,
): Promise<SpeechSynthesisVoice | null> {
  if (!('speechSynthesis' in window)) return null

  const voices = await waitForVoices()
  if (voices.length === 0) return null

  // Check localStorage cache
  if (!forceRefresh) {
    try {
      const cached = localStorage.getItem(CACHE_KEY)
      if (cached) {
        const found = voices.find((v) => v.name === cached)
        if (found && found.lang.startsWith(language.split('-')[0]!)) return found
      }
    } catch {
      // localStorage not available
    }
  }

  // Score all voices for this language
  const scored = voices
    .map((v) => ({ voice: v, score: scoreVoice(v, language) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => b.score - a.score)

  const best = scored[0]?.voice ?? null

  // Cache result
  if (best) {
    try {
      localStorage.setItem(CACHE_KEY, best.name)
    } catch {
      // ok
    }
  }

  return best
}

/**
 * Get all voices available for a specific language, sorted by score.
 */
export async function getVoicesForLanguage(
  language: string,
): Promise<SpeechSynthesisVoice[]> {
  if (!('speechSynthesis' in window)) return []
  const voices = await waitForVoices()
  return voices
    .filter((v) => v.lang.startsWith(language.split('-')[0]!))
    .sort((a, b) => scoreVoice(b, language) - scoreVoice(a, language))
}

/**
 * Save a manual voice selection to localStorage.
 */
export function cacheVoiceSelection(voiceName: string) {
  try {
    localStorage.setItem(CACHE_KEY, voiceName)
  } catch {
    // ok
  }
}