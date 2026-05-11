import 'server-only'
import { gemini, ANALYSIS_MODEL, ANALYSIS_FALLBACK_MODEL } from '@/lib/ai/client'
import {
  buildAnalysisSystemPrompt,
  buildAnalysisUserMessage,
  geminiAnalysisResponseSchema,
  analysisReportSchema,
  type AnalysisReport,
} from '@/lib/ai/prompts/analysis-v1'
import { logger } from '@/lib/logger'

/**
 * Orchestrates a drawing analysis call to Google Gemini.
 *
 * Pipeline:
 * 1. Build system prompt (age-calibrated)
 * 2. Call Gemini with native structured output (responseSchema)
 * 3. Parse JSON response
 * 4. Validate with Zod
 * 5. On 503: exponential backoff retry (up to 3 attempts)
 * 6. On persistent 503: fall back to gemini-3.1-flash
 *
 * Errors are re-thrown as typed AnalysisError — callers decide how to respond.
 */

export class AnalysisError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'TIMEOUT'
      | 'VALIDATION_FAILED'
      | 'API_ERROR'
      | 'UNAVAILABLE'
      | 'CONTENT_BLOCKED',
    public readonly retried: boolean = false,
  ) {
    super(message)
    this.name = 'AnalysisError'
  }
}

export interface AnalysisResult {
  report: AnalysisReport
  tokensIn: number
  tokensOut: number
  modelUsed: string
  promptVersion: string
}

/** Sleep helper for retry backoff */
function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/**
 * Call Gemini with exponential backoff retry on 503.
 * Returns the raw response text on success.
 */
async function callWithRetry(
  model: string,
  systemInstruction: string,
  parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }>,
  maxAttempts = 3,
): Promise<{ text: string; tokensIn: number; tokensOut: number }> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await gemini.models.generateContent({
        model,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: geminiAnalysisResponseSchema,
        },
        contents: [{ role: 'user', parts }],
      })

      const text = response.text ?? ''
      const tokensIn  = response.usageMetadata?.promptTokenCount ?? 0
      const tokensOut = response.usageMetadata?.candidatesTokenCount ?? 0
      return { text, tokensIn, tokensOut }

    } catch (err: unknown) {
      const status = (err as { status?: number })?.status
      const message = err instanceof Error ? err.message : String(err)
      const is503 = status === 503 || message.toLowerCase().includes('unavailable')
      const isLast = attempt === maxAttempts

      logger.warn({ attempt, model, status, message }, 'analyzeDrawing: Gemini call failed')

      if (!is503 || isLast) throw err

      const waitMs = 1000 * Math.pow(2, attempt - 1) // 1s, 2s, 4s
      logger.info({ attempt, waitMs, model }, 'analyzeDrawing: retrying after backoff')
      await sleep(waitMs)
    }
  }
  throw new AnalysisError('All retry attempts failed', 'UNAVAILABLE', true)
}

export async function analyzeDrawing(
  imageBase64: string,
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png',
  childAge: number,
  genderHint: 'boy' | 'girl' | 'prefer_not_to_say' | null,
  parentNotes: string | null,
): Promise<AnalysisResult> {
  const systemPrompt = buildAnalysisSystemPrompt(childAge, genderHint)
  const parts = buildAnalysisUserMessage(imageBase64, mimeType, parentNotes)

  const MODELS = [ANALYSIS_MODEL, ANALYSIS_FALLBACK_MODEL] as const

  let lastError: unknown

  for (const model of MODELS) {
    try {
      const { text, tokensIn, tokensOut } = await callWithRetry(model, systemPrompt, parts)

      // Parse JSON
      let raw: unknown
      try {
        raw = JSON.parse(text)
      } catch {
        logger.warn({ model, text: text.slice(0, 200) }, 'analyzeDrawing: JSON parse failed')
        if (model === MODELS[MODELS.length - 1]) {
          throw new AnalysisError('AI returned malformed JSON', 'VALIDATION_FAILED', true)
        }
        continue
      }

      // Validate with Zod
      const parsed = analysisReportSchema.safeParse(raw)
      if (!parsed.success) {
        logger.warn(
          { model, errors: parsed.error.flatten().fieldErrors },
          'analyzeDrawing: Zod validation failed',
        )
        if (model === MODELS[MODELS.length - 1]) {
          throw new AnalysisError(
            'AI output did not conform to expected schema',
            'VALIDATION_FAILED',
            true,
          )
        }
        continue
      }

      return {
        report: parsed.data,
        tokensIn,
        tokensOut,
        modelUsed: model,
        promptVersion: 'analysis-v1-gemini',
      }

    } catch (err: unknown) {
      lastError = err
      const status = (err as { status?: number })?.status
      const message = err instanceof Error ? err.message : String(err)
      const is503 = status === 503 || message.toLowerCase().includes('unavailable')

      if (is503 && model !== MODELS[MODELS.length - 1]) {
        logger.warn({ model }, 'analyzeDrawing: 503 after retries — falling back to next model')
        continue
      }

      // Re-throw typed errors
      if (err instanceof AnalysisError) throw err

      const isTimeout = message.toLowerCase().includes('timeout')
      if (isTimeout) throw new AnalysisError('AI request timed out', 'TIMEOUT', false)

      throw new AnalysisError('AI service temporarily unavailable', 'API_ERROR', false)
    }
  }

  throw lastError ?? new AnalysisError('Analysis failed', 'API_ERROR', true)
}

/**
 * Estimate cost in USD for a Gemini Flash-Lite call.
 * Prices: $0.25 / 1M input tokens, $1.50 / 1M output tokens.
 */
export function estimateCostUsd(tokensIn: number, tokensOut: number): string {
  const cost = (tokensIn / 1_000_000) * 0.25 + (tokensOut / 1_000_000) * 1.50
  return cost.toFixed(8)
}