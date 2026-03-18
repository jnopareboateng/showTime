import type { Background, Slide, Theme } from '@shared/types'

export function applyThemeToSlide(slide: Slide, theme: Theme): Slide {
  const textBlocks = slide.textBlocks.map((block, idx) => ({
    ...block,
    fontPreset: idx === 0 ? { ...theme.bodyFont } : { ...theme.titleFont },
  }))

  return {
    ...slide,
    background: { ...theme.background },
    textBlocks,
  }
}

export function applyBackgroundToSlide(slide: Slide, background: Background): Slide {
  return {
    ...slide,
    background: { ...background },
  }
}
