/**
 * Stage display entry point — confidence monitor for the presenter.
 * Shows current slide text, next slide text, operator notes, and a clock.
 * Receives the same IPC events as the live output but renders text-only.
 */

import type { Slide, OutputSlidePayload } from '../shared/types'

const currentText   = document.getElementById('current-text')!
const nextText      = document.getElementById('next-text')!
const notesText     = document.getElementById('notes-text')!
const clockEl       = document.getElementById('clock')!
const slideCounter  = document.getElementById('slide-counter')!

const { outputApi } = window

// ─── State ─────────────────────────────────────────────────────────────────

let currentSlide: Slide | null = null
let nextSlideData: Slide | null = null

// ─── Helpers ───────────────────────────────────────────────────────────────

function extractText(slide: Slide | null): string {
  if (!slide) return '—'
  return slide.textBlocks.map(b => b.content).join('\n\n') || '—'
}

function updateDisplay(): void {
  currentText.textContent = extractText(currentSlide)
  notesText.textContent = currentSlide?.notes || '—'
}

// ─── Clock ─────────────────────────────────────────────────────────────────

function updateClock(): void {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  clockEl.textContent = `${h}:${m}:${s}`
}

updateClock()
setInterval(updateClock, 1000)

// ─── IPC listeners ─────────────────────────────────────────────────────────

outputApi.onShowSlide((payload: OutputSlidePayload) => {
  currentSlide = JSON.parse(payload.slideJson) as Slide
  updateDisplay()

  // Show notes from payload (preferred) or from the slide itself
  notesText.textContent = payload.notes || currentSlide?.notes || '—'

  // Update slide counter
  if (payload.totalSlides && payload.totalSlides > 0) {
    slideCounter.textContent = `Slide ${(payload.slideIndex ?? 0) + 1} / ${payload.totalSlides}${payload.itemLabel ? `  ·  ${payload.itemLabel}` : ''}`
  } else {
    slideCounter.textContent = ''
  }

  // Display the next slide text if provided
  if (payload.nextSlideJson) {
    nextSlideData = JSON.parse(payload.nextSlideJson) as Slide
    nextText.textContent = extractText(nextSlideData)
  } else {
    nextSlideData = null
    nextText.textContent = 'End of show'
  }
})

// For now, stage display also listens for state changes
outputApi.onBlackout(() => {
  currentText.textContent = '[ BLACKOUT ]'
  currentText.style.color = '#666'
})
outputApi.onWhite(() => {
  currentText.textContent = '[ WHITE ]'
  currentText.style.color = '#ccc'
})
outputApi.onLogo(() => {
  currentText.textContent = '[ LOGO ]'
  currentText.style.color = '#F59E0B'
})
outputApi.onClear(() => {
  currentText.textContent = '[ CLEAR ]'
  currentText.style.color = '#666'
  notesText.textContent = '—'
  slideCounter.textContent = ''
})
