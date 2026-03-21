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
  private activeVideoSrc: string | null = null
  private pendingVideo: HTMLVideoElement | null = null
  private pendingVideoSrc: string | null = null
  private videoRequestId = 0
  private unsupportedVideoSources = new Set<string>()
  private unsupportedVideoWarned = new Set<string>()
  private currentSlide: Slide | null = null

  // Image background cache — stores ImageBitmap for OffscreenCanvas compatibility
  private bgImageCache = new Map<string, ImageBitmap>()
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
    const requestId = ++this.videoRequestId

    this.currentSlide = slide

    // Resize offscreen to match current output resolution
    const canvas = this.glRenderer['gl'].canvas as HTMLCanvasElement
    this.offscreen.width  = canvas.clientWidth  || 1920
    this.offscreen.height = canvas.clientHeight || 1080

    // Handle video background.
    // Important: don't immediately stop current video here, because repeated
    // showSlide() calls for the same video slide can otherwise cause restart loops.
    if (slide.background.type === 'video' && this.resolveMediaPath) {
      const path = await this.resolveMediaPath(slide.background.assetId)
      if (path && requestId === this.videoRequestId) {
        const sameAsActive =
          this.activeVideo !== null &&
          this.activeVideoSrc === path &&
          this.activeVideo.loop === slide.background.loop &&
          this.activeVideo.muted === slide.background.muted

        const sameAsPending =
          this.pendingVideo !== null &&
          this.pendingVideoSrc === path

        if (this.unsupportedVideoSources.has(path)) {
          if (!this.unsupportedVideoWarned.has(path)) {
            this.unsupportedVideoWarned.add(path)
            console.warn('[SlideRenderer] Skipping unsupported video source', path)
          }
        } else if (!sameAsActive && !sameAsPending) {
          // Switching to a different video source: tear down previous video first.
          this.stopActiveVideo()
          void this.startVideo(path, slide.background.loop, slide.background.muted, requestId).then(ok => {
            if (!ok) {
              console.warn('[SlideRenderer] Video could not be played, using fallback background')
            }
          })
        }
      }
    } else {
      // Non-video slide: make sure any previous video is stopped.
      this.stopActiveVideo()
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
    this.videoRequestId += 1
    this.stopActiveVideo()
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
    this.videoRequestId += 1
    this.stopActiveVideo()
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
    // When no transition is active, keep the last rendered frame.
    // This avoids unnecessary per-frame WebGL work and helps video smoothness.
    if (this.transitionStart === null) {
      this.animationId = requestAnimationFrame(this.loop)
      return
    }

    const now = performance.now()
    let progress = Math.min((now - this.transitionStart) / Math.max(this.transitionDuration, 1), 1.0)

    if (progress >= 1.0) {
      // Transition complete: swap textures, then render stable slot A once.
      this.glRenderer.swapTextures()
      this.transitionStart = null
      progress = 0.0
    }

    this.glRenderer.render(progress)
    this.animationId = requestAnimationFrame(this.loop)
  }

  private async startVideo(src: string, loop: boolean, muted: boolean, requestId: number): Promise<boolean> {
    const video = document.createElement('video')
    this.pendingVideo = video
    this.pendingVideoSrc = src
    video.src = src
    video.loop = loop
    video.muted = muted
    if (muted) video.setAttribute('muted', '')
    video.autoplay = true
    video.preload = 'auto'
    video.playsInline = true
    // Render the video behind the WebGL canvas (which has alpha: true)
    video.style.position = 'absolute'
    video.style.inset = '0'
    video.style.width = '100%'
    video.style.height = '100%'
    video.style.objectFit = 'cover'
    video.style.zIndex = '0'
    video.style.background = '#000'

    // Insert before the canvas so it renders behind
    const stage = document.getElementById('stage')
    const canvas = document.getElementById('output-canvas')
    if (stage && canvas) {
      stage.insertBefore(video, canvas)
    } else {
      document.body.appendChild(video)
    }

    if (requestId !== this.videoRequestId) {
      if (this.pendingVideo === video) {
        this.pendingVideo = null
        this.pendingVideoSrc = null
      }
      video.pause()
      video.src = ''
      video.remove()
      return false
    }

    try {
      // Try to start immediately; browsers can begin once enough data arrives.
      await video.play()
      if (requestId !== this.videoRequestId) {
        video.pause()
        video.src = ''
        video.remove()
        if (this.pendingVideo === video) {
          this.pendingVideo = null
          this.pendingVideoSrc = null
        }
        return false
      }
      this.activeVideo = video
      this.activeVideoSrc = src
      this.pendingVideo = null
      this.pendingVideoSrc = null
      return true
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ''

      // Autoplay policy can block unmuted media. Retry muted once so video still shows.
      if (name === 'NotAllowedError' && !video.muted) {
        try {
          video.muted = true
          video.setAttribute('muted', '')
          await video.play()
          if (requestId !== this.videoRequestId) {
            video.pause()
            video.src = ''
            video.remove()
            if (this.pendingVideo === video) {
              this.pendingVideo = null
              this.pendingVideoSrc = null
            }
            return false
          }
          this.activeVideo = video
          this.activeVideoSrc = src
          this.pendingVideo = null
          this.pendingVideoSrc = null
          console.warn('[SlideRenderer] Autoplay blocked unmuted video, started muted instead', src)
          return true
        } catch (retryErr) {
          console.error('[SlideRenderer] video muted retry failed', src, retryErr)
        }
      }

      // Only mark as unsupported when decode/container is invalid.
      if (
        name === 'NotSupportedError' ||
        name === 'AbortError' ||
        /decode|codec|format|unsupported/i.test(String(err))
      ) {
        this.unsupportedVideoSources.add(src)
      }
      console.error('[SlideRenderer] video play failed', src, err)
      if (this.pendingVideo === video) {
        this.pendingVideo = null
        this.pendingVideoSrc = null
      }
      video.pause()
      video.src = ''
      video.remove()
      return false
    }
  }

  private stopActiveVideo(): void {
    if (this.pendingVideo) {
      this.pendingVideo.pause()
      this.pendingVideo.src = ''
      this.pendingVideo.remove()
      this.pendingVideo = null
      this.pendingVideoSrc = null
    }
    if (this.activeVideo) {
      this.activeVideo.pause()
      this.activeVideo.src = ''
      this.activeVideo.remove()
      this.activeVideo = null
      this.activeVideoSrc = null
    }
  }

  private async loadBgImage(src: string): Promise<void> {
    if (this.bgImageCache.has(src)) return
    try {
      const resp = await fetch(src)
      const blob = await resp.blob()
      const bitmap = await createImageBitmap(blob)
      this.bgImageCache.set(src, bitmap)
    } catch (err) {
      console.error('[SlideRenderer] loadBgImage failed', src, err)
    }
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
      // Draw cached ImageBitmap as background (cover fit)
      const bmp = this._currentBgImageSrc ? this.bgImageCache.get(this._currentBgImageSrc) : null
      if (bmp) {
        const scale = Math.max(W / bmp.width, H / bmp.height)
        const dw = bmp.width * scale
        const dh = bmp.height * scale
        ctx.drawImage(bmp, (W - dw) / 2, (H - dh) / 2, dw, dh)
      }
    } else if (bg.type === 'video') {
      // Keep transparent — the DOM <video> element renders behind the canvas
      ctx.clearRect(0, 0, W, H)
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
