import { describe, expect, it } from 'vitest'
import { parseCommunityFetchResponse, parseCommunitySearchResponse } from './crawl4ai-service'

describe('crawl4ai-service response parsing', () => {
  it('parses valid community search payload', () => {
    const payload = JSON.stringify({
      ok: true,
      candidates: [{ id: '1', title: 'Song', url: 'https://example.org', snippet: 'sample', source: 'duckduckgo' }],
    })
    const parsed = parseCommunitySearchResponse(payload)
    expect(parsed.ok).toBe(true)
    expect(parsed.candidates).toHaveLength(1)
  })

  it('rejects malformed community search payload', () => {
    expect(() => parseCommunitySearchResponse(JSON.stringify({ ok: true }))).toThrow('Invalid Crawl4AI search response')
  })

  it('parses valid community fetch payload', () => {
    const payload = JSON.stringify({
      ok: true,
      draft: { title: 'Song', artist: '', lyrics: 'line 1', sourceUrl: 'https://example.org' },
    })
    const parsed = parseCommunityFetchResponse(payload)
    expect(parsed.ok).toBe(true)
    expect(parsed.draft?.lyrics).toContain('line')
  })

  it('rejects malformed community fetch payload', () => {
    expect(() => parseCommunityFetchResponse(JSON.stringify({ draft: null }))).toThrow('Invalid Crawl4AI fetch response')
  })
})
