/**
 * SlideRenderer — converts Slide data to an ImageBitmap and drives
 * the WebGLRenderer fade transition.
 *
 * Pipeline for each slide change:
 *  1. Render slide content to an OffscreenCanvas using Canvas2D API
 *  2. createImageBitmap() — GPU-side upload
 *  3. Upload ImageBitmap to WebGL texture slot B
 *  4. Animate crossfade from A → B over transitionMs
 *  5. Swap A/B, clear B
 *
 * This achieves < 16ms total render time on modern hardware.
 */

import { WebGLRenderer } from './WebGLRenderer'
import type { Slide, TextBlock } from '../../shared/types'
import { OUTPUT_FRAME_BUDGET_MS } from '../../shared/constants'

export class SlideRenderer {
  private glRenderer: WebGLRenderer
  private offscreen: OffscreenCanvas
  private ctx: OffscreenCanvasRenderingContext2D
  private imageCache = new Map<string, HTMLImageElement>()

  private animationId: number | null = null
  private transitionStart: number | null = null
  private transitionDuration = 300

  constructor(canvas: HTMLCanvasElement) {
    this.glRenderer = new WebGLRenderer(canvas)

    // OffscreenCanvas for software rendering of slide content
    this.offscreen = new OffscreenCanvas(canvas.width || 1920, canvas.height || 1080)
    const ctx = this.offscreen.getContext('2d')
    if (!ctx) throw new Error('OffscreenCanvas 2D not available')
    this.ctx = ctx

    // Start render loop
    this.loop()
  }

  /** Show a new slide with crossfade. */
  async showSlide(slide: Slide): Promise<void> {
    const start = performance.now()

    // Resize offscreen to match current output resolution
    const canvas = this.glRenderer['gl'].canvas as HTMLCanvasElement
    this.offscreen.width  = canvas.clientWidth  || 1920
    this.offscreen.height = canvas.clientHeight || 1080

    // Render slide to OffscreenCanvas
    await this.renderSlideToCanvas(slide)

    // Upload to GPU texture slot B
    const bitmap = await createImageBitmap(this.offscreen)
    this.glRenderer.uploadToB(bitmap)
    bitmap.close()

    const elapsed = performance.now() - start
    if (elapsed > OUTPUT_FRAME_BUDGET_MS) {
      console.warn(`[SlideRenderer] Slide prep took ${elapsed.toFixed(1)}ms — target < ${OUTPUT_FRAME_BUDGET_MS}ms`)
    }

    // Start crossfade with a smoother baseline duration.
    const requested = slide.transition === 'none' ? 0 : (slide.transitionMs ?? 380)
    this.transitionDuration = Math.max(0, requested)
    this.transitionStart = performance.now()
  }

  showBlack(): void {
    this.ctx.fillStyle = '#000000'
    this.ctx.fillRect(0, 0, this.offscreen.width, this.offscreen.height)
    createImageBitmap(this.offscreen).then(bitmap => {
      this.glRenderer.uploadToB(bitmap)
      bitmap.close()
      this.transitionDuration = 260
      this.transitionStart = performance.now()
    })
  }

  showWhite(): void {
    this.ctx.fillStyle = '#FFFFFF'
    this.ctx.fillRect(0, 0, this.offscreen.width, this.offscreen.height)
    createImageBitmap(this.offscreen).then(bitmap => {
      this.glRenderer.uploadToB(bitmap)
      bitmap.close()
      this.transitionDuration = 260
      this.transitionStart = performance.now()
    })
  }

  destroy(): void {
    if (this.animationId !== null) cancelAnimationFrame(this.animationId)
    this.glRenderer.destroy()
  }

  // ─── Private ──────────────────────────────────────────────────────────

  private loop = (): void => {
    const now = performance.now()
    let progress = 0.0  // stable state: fully on A

    if (this.transitionStart !== null) {
      const elapsed = now - this.transitionStart
      const linear = this.transitionDuration <= 0
        ? 1.0
        : Math.min(elapsed / Math.max(this.transitionDuration, 1), 1.0)
      progress = easeInOutCubic(linear)

      if (progress >= 1.0) {
        // Transition complete: swap textures, no more animation needed
        this.glRenderer.swapTextures()
        this.transitionStart = null
        progress = 0.0
      }
    }

    this.glRenderer.render(progress)
    this.animationId = requestAnimationFrame(this.loop)
  }

  private async renderSlideToCanvas(slide: Slide): Promise<void> {
    const { ctx, offscreen } = this
    const W = offscreen.width
    const H = offscreen.height

    // Background
    await this.renderBackground(slide, W, H)

    // Text blocks
    for (const block of slide.textBlocks) {
      this.renderTextBlock(block, W, H)
    }
  }

  private async renderBackground(slide: Slide, W: number, H: number): Promise<void> {
    const { ctx } = this
    const bg = slide.background

    ctx.clearRect(0, 0, W, H)

    if (bg.type === 'color') {
      ctx.fillStyle = bg.color
      ctx.fillRect(0, 0, W, H)
    } else if (bg.type === 'gradient') {
      const grad = ctx.createLinearGradient(
        W / 2 + Math.cos((bg.angle * Math.PI) / 180) * W / 2,
        H / 2 + Math.sin((bg.angle * Math.PI) / 180) * H / 2,
        W / 2 - Math.cos((bg.angle * Math.PI) / 180) * W / 2,
        H / 2 - Math.sin((bg.angle * Math.PI) / 180) * H / 2,
      )
      grad.addColorStop(0, bg.from)
      grad.addColorStop(1, bg.to)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)
    } else if (bg.type === 'image') {
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, W, H)
      try {
        const image = await this.loadImage(bg.source)
        this.drawImageFit(image, bg.fit, W, H)
      } catch (error) {
        console.warn('[SlideRenderer] Failed to load image background', error)
      }
    } else {
      // Video backgrounds remain a placeholder in this pass.
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, W, H)
    }
  }

  private async loadImage(source: string): Promise<HTMLImageElement> {
    const cached = this.imageCache.get(source)
    if (cached) return cached

    const image = new Image()
    image.decoding = 'async'

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error(`Failed to load image: ${source}`))
      image.src = source
    })

    this.imageCache.set(source, image)
    return image
  }

  private drawImageFit(image: HTMLImageElement, fit: 'cover' | 'contain' | 'fill', width: number, height: number): void {
    const { ctx } = this
    if (!image.naturalWidth || !image.naturalHeight) return

    if (fit === 'fill') {
      ctx.drawImage(image, 0, 0, width, height)
      return
    }

    const sourceRatio = image.naturalWidth / image.naturalHeight
    const targetRatio = width / height

    let drawWidth = width
    let drawHeight = height
    let drawX = 0
    let drawY = 0

    if (fit === 'contain') {
      if (sourceRatio > targetRatio) {
        drawHeight = width / sourceRatio
        drawY = (height - drawHeight) / 2
      } else {
        drawWidth = height * sourceRatio
        drawX = (width - drawWidth) / 2
      }
    } else {
      if (sourceRatio > targetRatio) {
        drawWidth = height * sourceRatio
        drawX = (width - drawWidth) / 2
      } else {
        drawHeight = width / sourceRatio
        drawY = (height - drawHeight) / 2
      }
    }

    ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight)
  }

  private renderTextBlock(block: TextBlock, W: number, H: number): void {
    const { ctx } = this
    const fp = block.fontPreset
    const x = (block.position.x / 100) * W
    const y = (block.position.y / 100) * H
    const w = (block.position.width / 100) * W
    const h = (block.position.height / 100) * H

    // Font size: stored in pt, convert to px at 96dpi equivalent
    const ptToPx = 96 / 72
    ctx.save()
    ctx.fillStyle = fp.color
    ctx.textAlign = fp.alignment
    ctx.textBaseline = 'middle'

    if (fp.shadow) {
      ctx.shadowColor   = fp.shadowColor
      ctx.shadowBlur    = 8
      ctx.shadowOffsetX = 2
      ctx.shadowOffsetY = 2
    }

    const { fontSize, lines } = this.fitTextBlock(
      block.content,
      w,
      h,
      fp.size * ptToPx,
      fp.lineHeight,
      `${fp.weight}`,
      fp.family,
    )
    ctx.font = `${fp.weight} ${fontSize}px ${fp.family}`
    const lineHeight = fontSize * fp.lineHeight
    const totalHeight = lines.length * lineHeight
    const startY = y + (h - totalHeight) / 2 + lineHeight / 2

    const textX = fp.alignment === 'center' ? x + w / 2
                : fp.alignment === 'right'  ? x + w
                : x

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i]!, textX, startY + i * lineHeight)
    }

    ctx.restore()
  }

  private fitTextBlock(
    text: string,
    maxWidth: number,
    maxHeight: number,
    requestedFontSize: number,
    lineHeightRatio: number,
    weight: string,
    family: string,
  ): { fontSize: number; lines: string[] } {
    const minFontSize = 28
    let fontSize = requestedFontSize
    let lines: string[] = []

    while (fontSize >= minFontSize) {
      this.ctx.font = `${weight} ${fontSize}px ${family}`
      lines = this.wrapText(this.ctx, text, maxWidth)
      const totalHeight = lines.length * fontSize * lineHeightRatio
      if (totalHeight <= maxHeight) {
        return { fontSize, lines }
      }
      fontSize -= 4
    }

    this.ctx.font = `${weight} ${minFontSize}px ${family}`
    return {
      fontSize: minFontSize,
      lines: this.wrapText(this.ctx, text, maxWidth),
    }
  }

  private wrapText(ctx: OffscreenCanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const paragraphs = text.split('\n')
    const lines: string[] = []

    for (const para of paragraphs) {
      const words = para.split(' ')
      let line = ''
      for (const word of words) {
        const test = line ? `${line} ${word}` : word
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line)
          line = word
        } else {
          line = test
        }
      }
      if (line) lines.push(line)
    }

    return lines
  }
}

function easeInOutCubic(t: number): number {
  if (t < 0.5) return 4 * t * t * t
  return 1 - Math.pow(-2 * t + 2, 3) / 2
}
