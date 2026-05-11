/**
 * Story genre catalog and length presets for Phase 9.
 *
 * Genres are used to diversify story output across regenerations.
 * The AI is instructed to avoid repeating recent genres for the same child.
 */

export const STORY_GENRES = [
  {
    id: 'adventure',
    label: 'Adventure',
    description: 'A journey with discoveries and surprises along the way',
    emoji: '🗺️',
    bgClass: 'bg-orange-50 border-orange-200',
    textClass: 'text-orange-800',
  },
  {
    id: 'friendship',
    label: 'Friendship',
    description: 'About bonds, helping each other, and belonging',
    emoji: '🤝',
    bgClass: 'bg-pink-50 border-pink-200',
    textClass: 'text-pink-800',
  },
  {
    id: 'magic',
    label: 'Magical Tale',
    description: 'With gentle wonder, sparkles, and imagination',
    emoji: '✨',
    bgClass: 'bg-purple-50 border-purple-200',
    textClass: 'text-purple-800',
  },
  {
    id: 'mystery',
    label: 'Tiny Mystery',
    description: 'A small puzzle to solve together',
    emoji: '🔍',
    bgClass: 'bg-blue-50 border-blue-200',
    textClass: 'text-blue-800',
  },
  {
    id: 'nature',
    label: 'Nature Story',
    description: 'Set outdoors with animals, plants, and the wide world',
    emoji: '🌿',
    bgClass: 'bg-green-50 border-green-200',
    textClass: 'text-green-800',
  },
  {
    id: 'silly',
    label: 'Silly & Funny',
    description: 'Playful, lighthearted, and full of giggles',
    emoji: '😄',
    bgClass: 'bg-yellow-50 border-yellow-200',
    textClass: 'text-yellow-800',
  },
  {
    id: 'bedtime',
    label: 'Bedtime',
    description: 'Calm, slow-paced, ends with rest and peace',
    emoji: '🌙',
    bgClass: 'bg-indigo-50 border-indigo-200',
    textClass: 'text-indigo-800',
  },
  {
    id: 'brave',
    label: 'Brave Heart',
    description: 'About small courage in everyday moments',
    emoji: '🦁',
    bgClass: 'bg-red-50 border-red-200',
    textClass: 'text-red-800',
  },
] as const

export type StoryGenreId = (typeof STORY_GENRES)[number]['id']

export function getGenre(id: StoryGenreId) {
  return STORY_GENRES.find((g) => g.id === id) ?? STORY_GENRES[0]
}

export function randomGenreId(excluding: StoryGenreId[] = []): StoryGenreId {
  const available = STORY_GENRES.filter((g) => !excluding.includes(g.id))
  const pool = available.length > 0 ? available : [...STORY_GENRES]
  return pool[Math.floor(Math.random() * pool.length)]!.id
}

// ─── Length presets ───────────────────────────────────────────────────────────

export const STORY_LENGTH_PRESETS = {
  short: { label: 'Short', wordRange: '80–120', minAge: 3, maxAge: 5 },
  medium: { label: 'Medium', wordRange: '120–200', minAge: 6, maxAge: 8 },
  long: { label: 'Long', wordRange: '200–320', minAge: 9, maxAge: 12 },
} as const

export type StoryLengthPreset = keyof typeof STORY_LENGTH_PRESETS

/**
 * Auto-pick a length preset based on child's age.
 * Can be overridden by the user.
 */
export function lengthPresetForAge(age: number): StoryLengthPreset {
  if (age <= 5) return 'short'
  if (age <= 8) return 'medium'
  return 'long'
}

// ─── Genre-specific background gradients for StoryPlayer UI ──────────────────

export const GENRE_GRADIENTS: Record<StoryGenreId, string> = {
  adventure: 'from-orange-50 via-amber-50 to-yellow-50',
  friendship: 'from-pink-50 via-rose-50 to-fuchsia-50',
  magic: 'from-purple-50 via-violet-50 to-indigo-50',
  mystery: 'from-blue-50 via-sky-50 to-cyan-50',
  nature: 'from-green-50 via-emerald-50 to-teal-50',
  silly: 'from-yellow-50 via-amber-50 to-orange-50',
  bedtime: 'from-indigo-50 via-blue-50 to-slate-50',
  brave: 'from-red-50 via-rose-50 to-orange-50',
}