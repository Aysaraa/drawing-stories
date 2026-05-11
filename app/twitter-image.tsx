import { ImageResponse } from 'next/og'
import { SocialPreviewCard } from './og-social-inner'

export const runtime = 'edge'

export const alt = 'Drawing Stories — Every drawing tells a story'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function TwitterImage() {
  return new ImageResponse(<SocialPreviewCard />, { ...size })
}
