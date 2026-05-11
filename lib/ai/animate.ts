import 'server-only'
import { gemini } from './client'

const IMAGE_MODEL = 'gemini-2.5-flash-image'
const VISION_MODEL = 'gemini-2.5-flash'

// ─── Style definitions ────────────────────────────────────────────────────────

export type AnimationStyle = 'storybook' | 'cartoon' | 'anime'

const STYLE_PROMPTS: Record<AnimationStyle, { label: string; prompt: string }> = {
  storybook: {
    label: 'Storybook',
    prompt: `ILLUSTRATION REQUIREMENTS:

STYLE
• Warm watercolour and gouache texture — visible brushwork, NO digital smoothness or photo-realism
• Visible paper grain — hand-crafted feel
• Soft golden storybook lighting — Oliver Jeffers "Lost and Found" warmth, not Pixar hyper-render

CHARACTER FIDELITY (critical)
• Recreate every shape and proportion EXACTLY as described — do NOT correct or improve anatomy
• Oversized heads, tiny limbs, asymmetric features, wobbly outlines → celebrate them, they ARE the style

COLOUR — use the described colours; harmonise slightly to warm palette without replacing them

COMPOSITION
• Square canvas (1:1) · Character(s) centred and prominent · Simple background · Soft vignette border

REFERENCE AESTHETIC: Mo Willems "Pigeon" sincerity + Oliver Jeffers "Lost and Found" watercolour warmth`,
  },

  cartoon: {
    label: 'Cartoon',
    prompt: `ILLUSTRATION REQUIREMENTS:

STYLE
• Bold, clean outlines — thick black or coloured ink strokes
• Flat or slightly cel-shaded colours — vibrant, saturated, no gradients
• Graphic, expressive shapes — Adventure Time / Gravity Falls / classic Saturday-morning cartoon energy
• High contrast, punchy palette

CHARACTER FIDELITY (critical)
• Recreate every shape and proportion EXACTLY as described — preserve "wrong" anatomy faithfully
• Oversized heads, tiny limbs, wobbly shapes → exaggerate them slightly in cartoon fashion, never normalise them

COLOUR — amplify the child's colour choices into vivid cartoon hues

COMPOSITION
• Square canvas (1:1) · Character(s) centred, big and bold · Simple bold background · Strong silhouette

REFERENCE AESTHETIC: Adventure Time character design + classic Hanna-Barbera bold outlines`,
  },

  anime: {
    label: 'Anime',
    prompt: `ILLUSTRATION REQUIREMENTS:

THIS MUST LOOK UNMISTAKABLY LIKE JAPANESE ANIME — a full anime scene, not a lightly filtered drawing.

STYLE (non-negotiable)
• Crisp anime line art — clean black ink outlines, varying stroke weight
• Full cel shading — flat base colour + hard shadow layer + bright highlight spot (classic anime 2-tone shading)
• Large glossy anime eyes with catchlight reflections — even if the original drawing had simple dot eyes
• Vibrant saturated colours with strong contrast
• Dynamic background — a proper anime scene: sky with clouds, a meadow, a city street, a magical forest — something that places the character in a world
• Speed lines, sparkle effects, or floating petals if it adds atmosphere

CHARACTER
• Recreate the character's recognisable shapes from the description, but FULLY render them in anime style
• Give the character anime-proportioned large eyes, defined hair strands, expressive face
• The character should feel like it belongs in a Makoto Shinkai film or a Kyoto Animation production

COLOUR — rich, saturated anime palette; use the original colours as accent/costume colours

COMPOSITION
• Square canvas (1:1) · Character centred in a full anime scene · Clear foreground / background depth
• Rim lighting on the character against the background

REFERENCE AESTHETIC: Your Lie in April visual quality + Doraemon character warmth + Spirited Away environmental richness`,
  },
}

// ─── Step 1: describe the drawing ─────────────────────────────────────────────

const DESCRIBE_PROMPT = `You are analysing a child's hand-drawn artwork.

Describe the drawing in detail so that an illustrator could recreate it without seeing the original. Focus on:

1. CHARACTERS — shapes, proportions (even if "wrong"), size, expressions. Preserve every quirk: oversized heads, tiny limbs, asymmetry, wobbly outlines. These are intentional style.
2. SCENE / SETTING — what surrounds the character(s)?
3. COLOURS — list the actual colours used, including approximate hues.
4. MOOD / ENERGY — what feeling does the drawing convey?

Be specific and visual. Do NOT evaluate quality. Just describe what you see.`

// ─── Public API ───────────────────────────────────────────────────────────────

export interface AnimateResult {
  imageBytes: Buffer
  mimeType: string
  style: AnimationStyle
}

export const ANIMATION_STYLE_LABELS = Object.fromEntries(
  Object.entries(STYLE_PROMPTS).map(([k, v]) => [k, v.label]),
) as Record<AnimationStyle, string>

export async function animateDrawing(
  drawingBase64: string,
  drawingMimeType: string,
  style: AnimationStyle = 'storybook',
): Promise<AnimateResult> {
  // ── Step 1: describe ──
  const describeResponse = await gemini.models.generateContent({
    model: VISION_MODEL,
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: drawingMimeType as 'image/webp' | 'image/jpeg' | 'image/png',
              data: drawingBase64,
            },
          },
          { text: DESCRIBE_PROMPT },
        ],
      },
    ],
  })

  const description =
    describeResponse.candidates?.[0]?.content?.parts
      ?.filter((p) => p.text)
      ?.map((p) => p.text)
      ?.join('\n')
      ?.trim() ?? ''

  if (!description) {
    throw new Error('Failed to analyse the drawing — no description returned')
  }

  // ── Step 2: generate with selected style ──
  const { prompt: stylePrompt } = STYLE_PROMPTS[style]

  const fullPrompt = `Create an illustration of the following child's drawing description.

DRAWING DESCRIPTION:
${description}

---

${stylePrompt}

Generate the illustration now.`

  const generateResponse = await gemini.models.generateContent({
    model: IMAGE_MODEL,
    contents: [
      {
        role: 'user',
        parts: [{ text: fullPrompt }],
      },
    ],
    config: {
      responseModalities: ['IMAGE', 'TEXT'],
    },
  })

  for (const part of generateResponse.candidates?.[0]?.content?.parts ?? []) {
    if (part.inlineData?.data) {
      return {
        imageBytes: Buffer.from(part.inlineData.data, 'base64'),
        mimeType: part.inlineData.mimeType ?? 'image/png',
        style,
      }
    }
  }

  throw new Error('Gemini did not return an image in the generation step')
}