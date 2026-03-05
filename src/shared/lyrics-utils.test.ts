import { describe, expect, it } from 'vitest'
import { chunkLyricsLines, normalizeLyrics } from './lyrics-utils'

describe('lyrics-utils', () => {
  it('normalizes CRLF and trims outer whitespace', () => {
    const input = '  Line 1\r\nLine 2\r\n\r\n'
    expect(normalizeLyrics(input)).toBe('Line 1\nLine 2')
  })

  it('chunks lines by requested lines-per-slide', () => {
    const input = 'A\nB\nC\nD\nE'
    expect(chunkLyricsLines(input, 2)).toEqual(['A\nB', 'C\nD', 'E'])
  })

  it('clamps lines-per-slide to safe range', () => {
    const input = 'A\nB\nC'
    expect(chunkLyricsLines(input, 0)).toEqual(['A', 'B', 'C'])
    expect(chunkLyricsLines(input, 99)).toEqual(['A\nB\nC'])
  })
})
