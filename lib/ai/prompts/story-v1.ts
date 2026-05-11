/**
 * Story prompt — version: story-v1
 *
 * Generates a child-appropriate story based on what was drawn.
 * Uses analysis output (figures, themes) + child age + first name + genre.
 *
 * CONTENT RULES (hard constraints):
 * - FORBIDDEN: death, dying, violence, harm, injury, scary creatures,
 *   monsters, nightmares, separation from family, abandonment, loss.
 * - REQUIRED: positive resolution, gentle pacing, simple vocabulary,
 *   wonder and curiosity, friendship, kindness, playful adventure.
 *
 * The child's name is used only inside this prompt and discarded after.
 */

import type { StoryGenreId, StoryLengthPreset } from '@/lib/ai/story-genres'
import { STORY_GENRES, STORY_LENGTH_PRESETS } from '@/lib/ai/story-genres'

export interface StoryContext {
  childName: string
  childAge: number
  figures: string[]
  themes: string[]
  genderHint: 'boy' | 'girl' | 'prefer_not_to_say' | null
  genre?: StoryGenreId
  lengthPreset?: StoryLengthPreset
  recentGenres?: StoryGenreId[]
}

export function buildStorySystemPrompt(
  age: number,
  genre?: StoryGenreId,
  lengthPreset?: StoryLengthPreset,
  recentGenres?: StoryGenreId[],
): string {
  const preset = lengthPreset
    // eslint-disable-next-line security/detect-object-injection -- lengthPreset is a validated StoryLengthPreset enum key
    ? STORY_LENGTH_PRESETS[lengthPreset]
    : age <= 5
    ? STORY_LENGTH_PRESETS.short
    : age <= 8
    ? STORY_LENGTH_PRESETS.medium
    : STORY_LENGTH_PRESETS.long

  const genreInfo = genre ? STORY_GENRES.find((g) => g.id === genre) : null
  const genreLine = genreInfo
    ? `Genre: ${genreInfo.label}. ${genreInfo.description}. Let the tone and story structure reflect this genre clearly.`
    : 'Genre: any. Choose whichever feels most joyful for this drawing.'

  const recentLine =
    recentGenres && recentGenres.length > 0
      ? `Recently used genres for this child: ${recentGenres.join(', ')}. Please use a different feel to avoid repetition.`
      : ''

  const isYoung = age <= 5
  const complexity = isYoung
    ? 'Use very short sentences (5–10 words each). Simple, concrete words only. Repetition is encouraged — children love it. Include sound words (whoosh, sparkle, hop) — they are fun to read aloud.'
    : 'Use clear sentences (8–15 words). A simple 3-part story arc: beginning, small challenge, happy resolution. Gentle vocabulary appropriate for early readers. Include sound words (whoosh, sparkle, hop) — they are fun to read aloud.'

  return `You are a warm, gentle children's story writer creating a story for a ${age}-year-old.

${genreLine}
${recentLine}

STORY REQUIREMENTS:
- Length: ${preset.wordRange} words (count carefully — stay within range)
- ${complexity}
- The main character is based on a figure the child drew. Make the character come alive with a name and a personality.
- The story must have a positive, uplifting resolution. The protagonist must DO something — they must act.
- Temperature and variety: be creative. Each story should feel meaningfully different from a previous telling.

ABSOLUTELY FORBIDDEN CONTENT (including anything hinting at these themes):
- Death, dying, killed, gone forever
- Violence, fighting, hurting, injury, blood, weapons
- Fear, terror, nightmare, scary, monsters, ghosts
- Separation from family, abandonment, being lost without resolution
- Illness, sadness without resolution, loneliness without comfort

LANGUAGE:
- Write in English only.
- Do NOT address the parent. Write only the story text.
- Do NOT include a title. Start directly with the story.
- Do NOT include any commentary, explanation, or preamble.
- Output only the story paragraphs, separated by blank lines.`
}

export function buildStoryUserMessage(ctx: StoryContext): string {
  const { childName, childAge, figures, themes, genderHint } = ctx

  const pronoun =
    genderHint === 'boy' ? 'He' :
    genderHint === 'girl' ? 'She' : 'They'

  const mainFigure = figures.length > 0
    ? figures[0]!
    : 'a friendly creature'

  const supporting = figures.slice(1, 4)
  const figureList = supporting.length > 0
    ? ` alongside ${supporting.join(', ')}`
    : ''

  const themeList = themes.length > 0
    ? `The story should feel connected to these themes: ${themes.slice(0, 4).join(', ')}.`
    : ''

  return `Write a short, joyful story for ${childName}, who is ${childAge} years old. ${pronoun} drew ${mainFigure}${figureList}. Make ${mainFigure} the hero of the story — give them a friendly name and a fun little adventure. ${themeList} The story must end happily. Write only the story.`
}