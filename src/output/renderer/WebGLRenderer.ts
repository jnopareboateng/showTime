/**
 * WebGLRenderer — initialises the GL context and shader program.
 * Owns the canvas, compiles shaders, manages texture slots A and B.
 *
 * No dependencies on React, Electron, or any framework.
 * Pure WebGL — designed to run at 60fps with < 1ms paint time per frame.
 */

import VERT_SRC from './shaders/slide.vert?raw'
import FRAG_SRC from './shaders/fade.frag?raw'

export interface TextureSlot {
  texture: WebGLTexture
  width: number
  height: number
}

export class WebGLRenderer {
  private gl: WebGLRenderingContext
  private program: WebGLProgram
  private quadBuffer: WebGLBuffer
  private texCoordBuffer: WebGLBuffer

  // Uniform locations
  private uTexA: WebGLUniformLocation
  private uTexB: WebGLUniformLocation
  private uProgress: WebGLUniformLocation

  // Attribute locations
  private aPosition: number
  private aTexCoord: number

  // Texture slots
  private slotA: WebGLTexture
  private slotB: WebGLTexture

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    })
    if (!gl) throw new Error('WebGL not supported — cannot create output renderer')

    this.gl = gl
    gl.clearColor(0, 0, 0, 0)

    // Compile shader program
    this.program = this.createProgram(VERT_SRC, FRAG_SRC)
    gl.useProgram(this.program)

    // Full-screen quad vertices (NDC)
    this.quadBuffer = this.createBuffer(new Float32Array([
      -1, -1,   1, -1,   -1,  1,
      -1,  1,   1, -1,    1,  1,
    ]))

    // UV coordinates (flip Y: WebGL origin is bottom-left, textures are top-left)
    this.texCoordBuffer = this.createBuffer(new Float32Array([
      0, 1,   1, 1,   0, 0,
      0, 0,   1, 1,   1, 0,
    ]))

    // Attribute / uniform handles
    this.aPosition = gl.getAttribLocation(this.program, 'a_position')
    this.aTexCoord = gl.getAttribLocation(this.program, 'a_texCoord')
    this.uTexA     = this.requireUniform('u_texA')
    this.uTexB     = this.requireUniform('u_texB')
    this.uProgress = this.requireUniform('u_progress')

    // Create two empty 1×1 black textures
    this.slotA = this.createBlackTexture()
    this.slotB = this.createBlackTexture()

    // Initial render — fully black
    this.render(1.0)
  }

  /** Upload an ImageBitmap (or OffscreenCanvas) to the B slot. */
  uploadToB(image: ImageBitmap | HTMLCanvasElement): void {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, this.slotB)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    this.setTextureParams()
  }

  /**
   * Upload a video frame directly to texture slot A (the current/live slot).
   * Called every rAF while a video background is active.
   * Uses UNPACK_FLIP_Y_WEBGL=true because HTMLVideoElement is top-left origin.
   */
  uploadVideoFrameToA(video: HTMLVideoElement): void {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, this.slotA)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
    this.setTextureParams()
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  }

  /** Swap A and B — called after transition completes. */
  swapTextures(): void {
    const tmp = this.slotA
    this.slotA = this.slotB
    this.slotB = tmp
  }

  /**
   * Render a single frame.
   * @param progress 0.0 = show A, 1.0 = show B
   */
  render(progress: number): void {
    const gl = this.gl
    const canvas = gl.canvas as HTMLCanvasElement

    // Resize if needed
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width  = canvas.clientWidth
      canvas.height = canvas.clientHeight
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    gl.clear(gl.COLOR_BUFFER_BIT)

    // Bind textures
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.slotA)
    gl.uniform1i(this.uTexA, 0)

    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.slotB)
    gl.uniform1i(this.uTexB, 1)

    gl.uniform1f(this.uProgress, Math.max(0, Math.min(1, progress)))

    // Draw quad
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(this.aPosition)
    gl.vertexAttribPointer(this.aPosition, 2, gl.FLOAT, false, 0, 0)

    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer)
    gl.enableVertexAttribArray(this.aTexCoord)
    gl.vertexAttribPointer(this.aTexCoord, 2, gl.FLOAT, false, 0, 0)

    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  destroy(): void {
    const gl = this.gl
    gl.deleteProgram(this.program)
    gl.deleteBuffer(this.quadBuffer)
    gl.deleteBuffer(this.texCoordBuffer)
    gl.deleteTexture(this.slotA)
    gl.deleteTexture(this.slotB)
  }

  // ─── Private helpers ────────────────────────────────────────────────────

  private createProgram(vertSrc: string, fragSrc: string): WebGLProgram {
    const gl = this.gl
    const vert = this.compileShader(gl.VERTEX_SHADER, vertSrc)
    const frag = this.compileShader(gl.FRAGMENT_SHADER, fragSrc)
    const prog = gl.createProgram()!
    gl.attachShader(prog, vert)
    gl.attachShader(prog, frag)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(`Shader link failed: ${gl.getProgramInfoLog(prog)}`)
    }
    gl.deleteShader(vert)
    gl.deleteShader(frag)
    return prog
  }

  private compileShader(type: number, src: string): WebGLShader {
    const gl = this.gl
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`Shader compile error: ${gl.getShaderInfoLog(shader)}`)
    }
    return shader
  }

  private createBuffer(data: Float32Array): WebGLBuffer {
    const gl = this.gl
    const buf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    return buf
  }

  private createBlackTexture(): WebGLTexture {
    const gl = this.gl
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 255]))
    this.setTextureParams()
    return tex
  }

  private setTextureParams(): void {
    const gl = this.gl
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  }

  private requireUniform(name: string): WebGLUniformLocation {
    const loc = this.gl.getUniformLocation(this.program, name)
    if (!loc) throw new Error(`Uniform ${name} not found in shader program`)
    return loc
  }
}
