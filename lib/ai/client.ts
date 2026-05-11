import 'server-only'
import { GoogleGenAI } from '@google/genai'
import { env } from '@/lib/env'

/**
 * Shared Google Gemini client — server-only singleton.
 * All AI calls go through this instance so API key configuration
 * is in one place. Never instantiate the SDK client anywhere else.
 */
export const gemini = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })

/**
 * Primary model — low-latency, cost-effective, vision + structured outputs.
 * Fallback model is used when the primary is unavailable (503).
 */
export const ANALYSIS_MODEL = 'gemini-3.1-flash-lite' as const
export const ANALYSIS_FALLBACK_MODEL = 'gemini-3.1-flash' as const
export const STORY_MODEL = 'gemini-3.1-flash-lite' as const