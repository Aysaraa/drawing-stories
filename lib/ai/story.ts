import 'server-only'
import { gemini, STORY_MODEL } from '@/lib/ai/client'
import {
  buildStorySystemPrompt,
  buildStoryUserMessage,
  type StoryContext,
} from '@/lib/ai/prompts/story-v1'
import { logger } from '@/lib/logger'

/**
 * Orchestrates a story generation call to Google Gemini.
 *
 * Returns plain text story (not JSON). Plain text output — no structured schema needed.
 * Timeout: handled by Gemini client default.
 */

export class StoryError extends Error {
  constructor(
    message: string,
    public readonly code: 'TIMEOUT' | 'API_ERROR' | 'EMPTY_RESPONSE',
  ) {
    super(message)
    this.name = 'StoryError'
  }
}

export interface StoryResult {
  storyText: string
  tokensIn: number
  tokensOut: number
  modelUsed: string
  promptVersion: string
}

export async function generateStory(ctx: StoryContext): Promise<StoryResult> {
  const systemPrompt = buildStorySystemPrompt(
    ctx.childAge,
    ctx.genre,
    ctx.lengthPreset,
    ctx.recentGenres,
  )
  const userMessage = buildStoryUserMessage(ctx)

  let response: Awaited<ReturnType<typeof gemini.models.generateContent>>

  try {
    response = await gemini.models.generateContent({
      model: STORY_MODEL,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.95,
        topP: 0.95,
        maxOutputTokens: 700,
      },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    const isTimeout = message.toLowerCase().includes('timeout')

    logger.error({ err: message }, 'generateStory: Gemini API call failed')

    if (isTimeout) throw new StoryError('Story generation timed out', 'TIMEOUT')
    throw new StoryError('AI service temporarily unavailable', 'API_ERROR')
  }

  const storyText = response.text?.trim() ?? ''

  if (!storyText) {
    logger.warn('generateStory: empty response from Gemini')
    throw new StoryError('AI returned an empty story', 'EMPTY_RESPONSE')
  }

  return {
    storyText,
    tokensIn:  response.usageMetadata?.promptTokenCount    ?? 0,
    tokensOut: response.usageMetadata?.candidatesTokenCount ?? 0,
    modelUsed: STORY_MODEL,
    promptVersion: 'story-v1',
  }
}

/**
 * Estimate cost for a story generation call.
 * Prices: $0.25 / 1M input tokens, $1.50 / 1M output tokens (gemini-3.1-flash-lite).
 */
export function estimateStoryCostUsd(tokensIn: number, tokensOut: number): string {
  const cost = (tokensIn / 1_000_000) * 0.25 + (tokensOut / 1_000_000) * 1.50
  return cost.toFixed(8)
}