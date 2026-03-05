export function chunkLyricsLines(input: string, linesPerSlide: number): string[] {
  const lines = input
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)

  const safeLinesPerSlide = Math.max(1, Math.min(12, linesPerSlide))
  const chunks: string[] = []
  for (let i = 0; i < lines.length; i += safeLinesPerSlide) {
    chunks.push(lines.slice(i, i + safeLinesPerSlide).join('\n'))
  }
  return chunks
}

export function normalizeLyrics(input: string): string {
  return input
    .replace(/\r/g, '')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n')
    .trim()
}
