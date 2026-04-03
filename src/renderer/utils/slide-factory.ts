/**
 * Slide factory — converts structured data (Bible passages, song sections)
 * into Slide objects ready for the output renderer.
 *
 * Keeps theme application logic centralised.
 */

import type { Slide, Theme, BiblePassage, FontPreset, Background, MediaAsset } from '@shared/types'

const DEFAULT_BACKGROUND: Background = {
  type: 'color',
  color: '#000000',
}

const DEFAULT_BODY_FONT: FontPreset = {
  id: 'default-body',
  name: 'Default Body',
  family: 'Open Sans, Arial, sans-serif',
  size: 112,
  weight: 400,
  color: '#FFFFFF',
  shadow: true,
  shadowColor: '#00000088',
  lineHeight: 1.16,
  letterSpacing: 0,
  alignment: 'center',
}

const DEFAULT_TITLE_FONT: FontPreset = {
  id: 'default-title',
  name: 'Default Title',
  family: 'Montserrat, Arial Bold, sans-serif',
  size: 40,
  weight: 700,
  color: '#DDDDDD',
  shadow: true,
  shadowColor: '#00000066',
  lineHeight: 1.2,
  letterSpacing: 0,
  alignment: 'center',
}

export function createVerseSlides(
  passage: BiblePassage,
  theme?: Theme | null,
  options?: {
    bodyFontScale?: number
    referenceFontScale?: number
  },
): Slide[] {
  const bg = theme?.background ?? DEFAULT_BACKGROUND
  const bodyFontScale = options?.bodyFontScale ?? 1
  const referenceFontScale = options?.referenceFontScale ?? 1
  const bodyFont = {
    ...(theme?.bodyFont ?? DEFAULT_BODY_FONT),
    size: Math.round((theme?.bodyFont?.size ?? DEFAULT_BODY_FONT.size) * bodyFontScale),
  }
  const titleFont = {
    ...(theme?.titleFont ?? DEFAULT_TITLE_FONT),
    size: Math.round((theme?.titleFont?.size ?? DEFAULT_TITLE_FONT.size) * referenceFontScale),
  }

  return passage.verses.map(verse => {
    const reference = `${verse.book} ${verse.chapter}:${verse.verse} (${verse.translation})`

    const slide: Slide = {
      id: `verse-${verse.bookId}-${verse.chapter}-${verse.verse}-${verse.translation}`,
      background: bg,
      textBlocks: [
        {
          content: verse.text,
          fontPreset: bodyFont,
          purpose: 'body',
          position: { x: 8, y: 16, width: 84, height: 62 },
        },
        {
          content: reference,
          fontPreset: { ...titleFont, size: Math.round(28 * referenceFontScale), weight: 400 },
          purpose: 'reference',
          position: { x: 8, y: 84, width: 84, height: 9 },
        },
      ],
      notes: '',
      transition: 'fade',
      transitionMs: 300,
    }
    return slide
  })
}

/** Empty black slide — used for blackout and initial state. */
export function createBlankSlide(color = '#000000'): Slide {
  return {
    id: `blank-${color}`,
    background: { type: 'color', color },
    textBlocks: [],
    notes: '',
    transition: 'none',
    transitionMs: 0,
  }
}

export function createImageSlide(asset: MediaAsset, source: string): Slide {
  return {
    id: `media-${asset.id}`,
    background: {
      type: 'image',
      assetId: asset.id,
      source,
      fit: 'contain',
    },
    textBlocks: [],
    notes: asset.name,
    transition: 'fade',
    transitionMs: 300,
  }
}
