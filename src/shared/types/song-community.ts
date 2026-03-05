export interface CommunityLyricsCandidate {
  id: string
  title: string
  url: string
  snippet: string
  source: string
}

export interface CommunityLyricsDraft {
  title: string
  artist: string
  ccliNumber: string
  copyright: string
  lyrics: string
  sourceUrl: string
}

export interface CommunitySearchResponse {
  ok: boolean
  candidates: CommunityLyricsCandidate[]
  error?: string
}

export interface CommunityFetchResponse {
  ok: boolean
  draft: CommunityLyricsDraft | null
  error?: string
}
