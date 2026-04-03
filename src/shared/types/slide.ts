export type BackgroundType = 'color' | 'gradient' | 'image' | 'video'

export interface ColorBackground {
  type: 'color'
  color: string // hex
}

export interface GradientBackground {
  type: 'gradient'
  from: string
  to: string
  angle: number
}

export interface ImageBackground {
  type: 'image'
  assetId: string
  source: string
  fit: 'cover' | 'contain' | 'fill'
}

export interface VideoBackground {
  type: 'video'
  assetId: string
  source: string
  loop: boolean
  muted: boolean
}

export type Background =
  | ColorBackground
  | GradientBackground
  | ImageBackground
  | VideoBackground

export interface FontPreset {
  id: string
  name: string
  family: string
  size: number        // pt
  weight: 400 | 700
  color: string       // hex
  shadow: boolean
  shadowColor: string
  lineHeight: number
  letterSpacing: number
  alignment: 'left' | 'center' | 'right'
}

export interface TextBlock {
  content: string     // raw text, newlines = line breaks
  purpose?: 'body' | 'reference' | 'title'
  fontPreset: FontPreset
  position: {
    x: number         // 0–100 (% of slide width)
    y: number         // 0–100
    width: number
    height: number
  }
}

export interface Slide {
  id: string
  background: Background
  textBlocks: TextBlock[]
  notes: string       // operator-only notes, not displayed
  transition: 'fade' | 'none'
  transitionMs: number
}

export interface Theme {
  id: string
  name: string
  background: Background
  titleFont: FontPreset
  bodyFont: FontPreset
  createdAt: number
  isBuiltIn: boolean
}
