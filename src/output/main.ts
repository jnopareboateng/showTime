/**
 * Output window entry point.
 * No React, no Zustand — pure canvas + WebGL + IPC listeners.
 * This runs in a separate BrowserWindow (the projected display).
 */

import { SlideRenderer } from './renderer/SlideRenderer'
import type { Slide } from '../shared/types'

const canvas = document.getElementById('output-canvas') as HTMLCanvasElement
if (!canvas) throw new Error('output-canvas not found')

// Set canvas to native display resolution
canvas.width  = window.screen.width
canvas.height = window.screen.height

const renderer = new SlideRenderer(canvas)

// Wire the media path resolver so SlideRenderer can load images/video via WebGL
const { outputApi } = window
renderer.resolveMediaPath = (id: string) => outputApi.resolveMediaPath(id)

// Resize on window resize (e.g. display resolution change)
window.addEventListener('resize', () => {
  canvas.width  = window.innerWidth
  canvas.height = window.innerHeight
})

// ─── IPC listeners via preload bridge ────────────────────────────────────

outputApi.onShowSlide(async (payload) => {
  const start = performance.now()
  const slide = JSON.parse(payload.slideJson) as Slide
  await renderer.showSlide(slide)
  const elapsed = performance.now() - start
  if (elapsed > 100) {
    console.warn(`[output] showSlide took ${elapsed.toFixed(1)}ms — target < 100ms`)
  }
  outputApi.ackSlideReady()
})

outputApi.onBlackout(() => renderer.showBlack())
outputApi.onWhite(()   => renderer.showWhite())

// Logo: show black for now (logo slide defined by settings in future)
outputApi.onLogo(() => renderer.showBlack())
outputApi.onClear(() => renderer.showBlack())

// Cleanup on unload
window.addEventListener('beforeunload', () => {
  renderer.destroy()
})
