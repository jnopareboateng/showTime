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

  private animationId: number | null = null
  private transitionStart: number | null = null
  private transitionDuration = 300

  // Video background state
  private activeVideo: HTMLVideoElement | null = null
  private currentSlide: Slide | null = null

  // Image background cache
  private bgImageCache = new Map<string, HTMLImageElement>()
  private _currentBgImageSrc: string | null = null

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

  /**
   * Provide a resolver function so the renderer can turn asset IDs into
   * media:// URLs.  Called once from output/main.ts at init.
   */
  resolveMediaPath: ((id: string) => Promise<string | null>) | null = null

  /** Show a new slide with crossfade. */
  async showSlide(slide: Slide): Promise<void> {
    const start = performance.now()

    // Stop any previous video
    this.stopActiveVideo()
    this.currentSlide = slide

    // Resize offscreen to match current output resolution
    const canvas = this.glRenderer['gl'].canvas as HTMLCanvasElement
    this.offscreen.width  = canvas.clientWidth  || 1920
    this.offscreen.height = canvas.clientHeight || 1080

    // Handle video background — start video, first frame will be uploaded in loop()
    if (slide.background.type === 'video' && this.resolveMediaPath) {
      const path = await this.resolveMediaPath(slide.background.assetId)
      if (path) {
        await this.startVideo(path, slide.background.loop, slide.background.muted)
      }
    }

    // Handle image background — preload and cache
    if (slide.background.type === 'image' && this.resolveMediaPath) {
      const path = await this.resolveMediaPath(slide.background.assetId)
      if (path) {
        this._currentBgImageSrc = path
        await this.loadBgImage(path)
      }
    } else {
      this._currentBgImageSrc = null
    }

    // Render slide content (text + non-media backgrounds) to OffscreenCanvas
    this.renderSlideToCanvas(slide)

    // Upload to GPU texture slot B
    const bitmap = await createImageBitmap(this.offscreen)
    this.glRenderer.uploadToB(bitmap)
    bitmap.close()

    const elapsed = performance.now() - start
    if (elapsed > OUTPUT_FRAME_BUDGET_MS) {
      console.warn(`[SlideRenderer] Slide prep took ${elapsed.toFixed(1)}ms — target < ${OUTPUT_FRAME_BUDGET_MS}ms`)
    }

    // Start crossfade
    this.transitionDuration = slide.transitionMs ?? 300
    this.transitionStart = performance.now()
  }

  showBlack(): void {
    this.ctx.fillStyle = '#000000'
    this.ctx.fillRect(0, 0, this.offscreen.width, this.offscreen.height)
    createImageBitmap(this.offscreen).then(bitmap => {
      this.glRenderer.uploadToB(bitmap)
      bitmap.close()
      this.transitionDuration = 300
      this.transitionStart = performance.now()
    })
  }

  showWhite(): void {
    this.ctx.fillStyle = '#FFFFFF'
    this.ctx.fillRect(0, 0, this.offscreen.width, this.offscreen.height)
    createImageBitmap(this.offscreen).then(bitmap => {
      this.glRenderer.uploadToB(bitmap)
      bitmap.close()
      this.transitionDuration = 300
      this.transitionStart = performance.now()
    })
  }

  destroy(): void {
    if (this.animationId !== null) cancelAnimationFrame(this.animationId)
    this.stopActiveVideo()
    this.glRenderer.destroy()
  }

  // ─── Private ──────────────────────────────────────────────────────────

  private loop = (): void => {
    const now = performance.now()
    // Stable state should render slot A (the current slide) with no blend.
    let progress = 0.0

    if (this.transitionStart !== null) {
      const elapsed = now - this.transitionStart
      progress = Math.min(elapsed / Math.max(this.transitionDuration, 1), 1.0)

      if (progress >= 1.0) {
        // Transition complete: swap textures, no more animation needed
        this.glRenderer.swapTextures()
        this.transitionStart = null
        // After swap, current slide is in slot A again.
        progress = 0.0
      }
    }

    // Upload live video frame to texture A every tick (after transition settles)
    if (this.activeVideo && this.transitionStart === null && this.currentSlide) {
      if (this.activeVideo.readyState >= 2) {
        // Re-render: video frame as background + text overlay into slot A
        this.renderVideoFrame()
      }
    }

    this.glRenderer.render(progress)
    this.animationId = requestAnimationFrame(this.loop)
  }

  /** Upload current video frame + text overlay into texture A (live slot). */
  private renderVideoFrame(): void {
    if (!this.activeVideo || !this.currentSlide) return
    const canvas = this.glRenderer['gl'].canvas as HTMLCanvasElement
    const W = canvas.clientWidth  || 1920
    const H = canvas.clientHeight || 1080

    // Only resize if dimensions changed
    if (this.offscreen.width !== W || this.offscreen.height !== H) {
      this.offscreen.width  = W
      this.offscreen.height = H
    }

    const { ctx, offscreen } = this

    // Draw video frame as background (cover fit)
    ctx.clearRect(0, 0, W, H)
    const vw = this.activeVideo.videoWidth || W
    const vh = this.activeVideo.videoHeight || H
    const scale = Math.max(W / vw, H / vh)
    const dw = vw * scale
    const dh = vh * scale
    ctx.drawImage(this.activeVideo, (W - dw) / 2, (H - dh) / 2, dw, dh)

    // Draw text blocks on top of video
    for (const block of this.currentSlide.textBlocks) {
      this.renderTextBlock(block, W, H)
    }

    // Upload composited frame directly to texture slot A
    const gl = this.glRenderer['gl']
    gl.bindTexture(gl.TEXTURE_2D, this.glRenderer['slotA'])
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, offscreen)
  }

  private async startVideo(src: string, loop: boolean, muted: boolean): Promise<void> {
    const video = document.createElement('video')
    video.src = src
    video.loop = loop
    video.muted = muted
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    video.style.display = 'none'
    document.body.appendChild(video)

    await new Promise<void>((resolve) => {
      video.addEventListener('canplay', () => resolve(), { once: true })
      video.load()
    })

    await video.play().catch(err => console.error('[SlideRenderer] video play failed', err))
    this.activeVideo = video
  }

  private stopActiveVideo(): void {
    if (this.activeVideo) {
      this.activeVideo.pause()
      this.activeVideo.src = ''
      this.activeVideo.remove()
      this.activeVideo = null
    }
  }

  private async loadBgImage(src: string): Promise<void> {
    if (this.bgImageCache.has(src)) return
    return new Promise<void>((resolve) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => { this.bgImageCache.set(src, img); resolve() }
      img.onerror = () => resolve()
      img.src = src
    })
  }

  private renderSlideToCanvas(slide: Slide): void {
    const { ctx, offscreen } = this
    const W = offscreen.width
    const H = offscreen.height

    // Background
    this.renderBackground(slide, W, H)

    // Text blocks
    for (const block of slide.textBlocks) {
      this.renderTextBlock(block, W, H)
    }
  }

  private renderBackground(slide: Slide, W: number, H: number): void {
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
      // Draw cached image as background (cover fit)
      const img = this._currentBgImageSrc ? this.bgImageCache.get(this._currentBgImageSrc) : null
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight)
        const dw = img.naturalWidth * scale
        const dh = img.naturalHeight * scale
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
      }
    } else if (bg.type === 'video') {
      // Video background: first frame drawn black; live frames handled by renderVideoFrame()
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, W, H)
    }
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
    const fontSize = fp.size * ptToPx

    ctx.save()
    ctx.font = `${fp.weight} ${fontSize}px ${fp.family}`
    ctx.fillStyle = fp.color
    ctx.textAlign = fp.alignment
    ctx.textBaseline = 'middle'

    if (fp.shadow) {
      ctx.shadowColor   = fp.shadowColor
      ctx.shadowBlur    = 8
      ctx.shadowOffsetX = 2
      ctx.shadowOffsetY = 2
    }

    // Word wrap
    const lines = this.wrapText(ctx, block.content, w)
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
