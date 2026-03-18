/**
 * Slide factory — converts structured data (Bible passages, song sections)
 * into Slide objects ready for the output renderer.
 *
 * Keeps theme application logic centralised.
 */

import type { Slide, Theme, BiblePassage, FontPreset, Background, Song } from '@shared/types'

const DEFAULT_BACKGROUND: Background = {
  type: 'color',
  color: '#000000',
}

const DEFAULT_BODY_FONT: FontPreset = {
  id: 'default-body',
  name: 'Default Body',
  family: 'Open Sans, Arial, sans-serif',
  size: 72,
  weight: 400,
  color: '#FFFFFF',
  shadow: true,
  shadowColor: '#00000088',
  lineHeight: 1.3,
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
): Slide[] {
  const bg = theme?.background ?? DEFAULT_BACKGROUND
  const bodyFont = theme?.bodyFont ?? DEFAULT_BODY_FONT
  const titleFont = theme?.titleFont ?? DEFAULT_TITLE_FONT

  return passage.verses.map(verse => {
    const reference = `${verse.book} ${verse.chapter}:${verse.verse} (${verse.translation})`

    const slide: Slide = {
      id: `verse-${verse.bookId}-${verse.chapter}-${verse.verse}-${verse.translation}`,
      background: bg,
      textBlocks: [
        {
          content: verse.text,
          fontPreset: bodyFont,
          position: { x: 5, y: 15, width: 90, height: 70 },
        },
        {
          content: reference,
          fontPreset: { ...titleFont, size: 28, weight: 400 },
          position: { x: 5, y: 87, width: 90, height: 10 },
        },
      ],
      notes: '',
      transition: 'fade',
      transitionMs: 300,
    }
    return slide
  })
}

/**
 * Generate slides for a song by splitting each section's raw lyrics into
 * pages of `linesPerSlide` lines. Section label shown at bottom of each slide.
 */
export function createSongSlides(
  song: Song,
  linesPerSlide = 4,
  theme?: Theme | null,
): Slide[] {
  const bg = theme?.background ?? DEFAULT_BACKGROUND
  const bodyFont = theme?.bodyFont ?? DEFAULT_BODY_FONT
  const titleFont = theme?.titleFont ?? DEFAULT_TITLE_FONT
  const slides: Slide[] = []

  for (const section of song.arrangement) {
    const rawLyrics: string = (section as any)._rawLyrics ?? ''
    if (!rawLyrics.trim()) continue

    const lines = rawLyrics
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0)

    // Chunk into pages
    for (let i = 0; i < lines.length; i += linesPerSlide) {
      const pageLines = lines.slice(i, i + linesPerSlide)
      const pageNum = Math.floor(i / linesPerSlide) + 1
      const totalPages = Math.ceil(lines.length / linesPerSlide)
      const pageLabel = totalPages > 1
        ? `${section.label}  ${pageNum}/${totalPages}`
        : section.label

      slides.push({
        id: `song-${song.id}-${section.id}-p${pageNum}`,
        background: bg,
        textBlocks: [
          {
            content: pageLines.join('\n'),
            fontPreset: bodyFont,
            position: { x: 5, y: 10, width: 90, height: 75 },
          },
          {
            content: pageLabel,
            fontPreset: { ...titleFont, size: 24, weight: 400 },
            position: { x: 5, y: 88, width: 90, height: 10 },
          },
        ],
        notes: '',
        transition: 'fade',
        transitionMs: 300,
      })
    }
  }

  return slides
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
