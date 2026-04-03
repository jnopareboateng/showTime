import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: {
    isPackaged: true,
    getAppPath: () => 'C:\\fake-app',
  },
}))

vi.mock('child_process', () => ({
  spawn: vi.fn(),
}))

describe('crawl4ai-service packaged guard', () => {
  it('rejects community search in packaged builds', async () => {
    const { communitySearchLyrics, communityFetchLyrics } = await import('./crawl4ai-service')

    await expect(communitySearchLyrics('love')).rejects.toThrow(
      'Community lyrics import is unavailable in packaged builds.',
    )
    await expect(communityFetchLyrics('https://example.org', 'Song')).rejects.toThrow(
      'Community lyrics import is unavailable in packaged builds.',
    )
  })
})
