import { useEffect, useMemo, useState } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import type { Song, SongItem, CommunityLyricsCandidate, CommunityLyricsDraft } from '@shared/types'

export default function SongsTab(): JSX.Element {
  const playlist = usePlaylistStore(s => s.playlist)
  const setPlaylist = usePlaylistStore(s => s.setPlaylist)
  const updatePlaylist = usePlaylistStore(s => s.updatePlaylist)
  const markDirty = usePlaylistStore(s => s.markDirty)
  const setActiveItem = usePlaylistStore(s => s.setActiveItem)

  const settings = useAppStore(s => s.settings)
  const updateSettings = useAppStore(s => s.updateSettings)

  const [query, setQuery] = useState('')
  const [songs, setSongs] = useState<Song[]>([])
  const [isLoadingSongs, setIsLoadingSongs] = useState(false)

  const [communityQuery, setCommunityQuery] = useState('')
  const [communityResults, setCommunityResults] = useState<CommunityLyricsCandidate[]>([])
  const [selectedDraft, setSelectedDraft] = useState<CommunityLyricsDraft | null>(null)
  const [linesPerSlide, setLinesPerSlide] = useState(4)
  const [isSearching, setIsSearching] = useState(false)
  const [isFetching, setIsFetching] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')

  const consentGiven = settings.communityImportConsent

  useEffect(() => {
    let active = true
    setIsLoadingSongs(true)
    window.api.songs
      .list(query, 60)
      .then(result => {
        if (!active) return
        setSongs(result)
      })
      .catch(() => {
        if (!active) return
        setMessage('Failed to load songs.')
      })
      .finally(() => {
        if (!active) return
        setIsLoadingSongs(false)
      })

    return () => {
      active = false
    }
  }, [query])

  const serviceSongIds = useMemo(() => {
    if (!playlist) return new Set<string>()
    return new Set(playlist.items.filter(i => i.type === 'song').map(i => (i as SongItem).songId))
  }, [playlist])

  const grantConsent = (): void => {
    updateSettings({ communityImportConsent: true })
    setMessage('Community import enabled for this device.')
  }

  const runCommunitySearch = async (): Promise<void> => {
    if (!communityQuery.trim()) {
      setMessage('Enter a song title to search.')
      return
    }
    if (!consentGiven) {
      setMessage('Consent required before community import.')
      return
    }

    setIsSearching(true)
    setMessage('')
    setSelectedDraft(null)
    try {
      const result = await window.api.songs.communitySearch(communityQuery.trim())
      if (!result.ok) {
        setCommunityResults([])
        setMessage(result.error || 'Community search failed.')
      } else {
        setCommunityResults(result.candidates)
        if (result.candidates.length === 0) {
          setMessage('No candidates found. Try a more specific title.')
        }
      }
    } finally {
      setIsSearching(false)
    }
  }

  const fetchCandidate = async (candidate: CommunityLyricsCandidate): Promise<void> => {
    setIsFetching(true)
    setMessage('')
    try {
      const result = await window.api.songs.communityFetch(candidate.url, candidate.title)
      if (!result.ok || !result.draft) {
        setSelectedDraft(null)
        setMessage(result.error || 'Failed to fetch lyrics from selected source.')
        return
      }
      setSelectedDraft(result.draft)
    } finally {
      setIsFetching(false)
    }
  }

  const saveDraft = async (): Promise<void> => {
    if (!selectedDraft) return
    setIsSaving(true)
    setMessage('')
    try {
      const result = await window.api.songs.communitySave(selectedDraft, linesPerSlide)
      if (!result.ok || !result.song) {
        setMessage(result.error || 'Could not save imported song.')
        return
      }
      setSelectedDraft(null)
      setCommunityResults([])
      setCommunityQuery('')
      const refreshed = await window.api.songs.list(query, 60)
      setSongs(refreshed)
      setMessage(`Saved: ${result.song.title}`)
    } finally {
      setIsSaving(false)
    }
  }

  const addSongToService = async (song: Song): Promise<void> => {
    const slides = song.arrangement.flatMap(section => section.slides)
    const item: SongItem = {
      id: crypto.randomUUID(),
      type: 'song',
      songId: song.id,
      label: song.title,
      themeOverride: null,
      slides,
    }

    if (!playlist) {
      const next = await window.api.playlist.new()
      next.items = [item]
      setPlaylist(next)
      markDirty()
      setActiveItem(0)
      setMessage(`Created service and added ${song.title}`)
      return
    }

    const nextItems = [...playlist.items, item]
    updatePlaylist({ items: nextItems, updatedAt: Date.now() })
    setActiveItem(nextItems.length - 1)
    setMessage(`Added to service: ${song.title}`)
  }

  return (
    <div className="h-full grid" style={{ gridTemplateColumns: '340px 1fr', overflow: 'hidden' }}>
      <div className="flex flex-col" style={{ borderRight: '1px solid #1a1a26' }}>
        <div style={{ padding: '12px' }}>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search local song library"
            className="w-full px-3 py-2 rounded text-sm"
            style={{ background: '#0f0f1a', border: '1px solid #2a2a3e', color: '#d0d0e8', outline: 'none' }}
          />
        </div>

        <div className="px-3 pb-2 text-[10px] uppercase tracking-wider" style={{ color: '#3a3a52' }}>
          Local library
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoadingSongs && <p className="px-3 py-2 text-xs" style={{ color: '#6b7280' }}>Loading songs...</p>}
          {!isLoadingSongs && songs.length === 0 && (
            <p className="px-3 py-3 text-xs" style={{ color: '#6b7280' }}>No songs found in local library.</p>
          )}

          {songs.map(song => {
            const alreadyInService = serviceSongIds.has(song.id)
            return (
              <div key={song.id} className="px-3 py-2" style={{ borderTop: '1px solid #121221' }}>
                <div className="text-sm" style={{ color: '#d1d5db' }}>{song.title}</div>
                <div className="text-[11px]" style={{ color: '#6b7280' }}>
                  {song.artist || 'Unknown artist'} • {song.importSource}
                </div>
                <button
                  onClick={() => void addSongToService(song)}
                  className="mt-2 px-2 py-1 text-xs rounded"
                  style={{
                    background: alreadyInService ? '#334155' : '#2563eb',
                    color: '#f8fafc',
                    border: '1px solid rgba(255,255,255,0.15)',
                  }}
                >
                  {alreadyInService ? 'Add Again' : 'Add to Service'}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col h-full overflow-hidden">
        <div className="p-4" style={{ borderBottom: '1px solid #1a1a26' }}>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="text"
              value={communityQuery}
              onChange={e => setCommunityQuery(e.target.value)}
              placeholder="Community import: search by song title"
              className="flex-1 px-3 py-2 rounded text-sm"
              style={{ background: '#0f0f1a', border: '1px solid #2a2a3e', color: '#d0d0e8', outline: 'none' }}
            />
            <button
              onClick={() => void runCommunitySearch()}
              disabled={isSearching || !consentGiven}
              className="px-3 py-2 text-xs rounded"
              style={{ background: consentGiven ? '#16a34a' : '#475569', color: '#f8fafc' }}
            >
              {isSearching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {!consentGiven && (
            <div className="text-xs" style={{ color: '#fbbf24' }}>
              Community import is disabled until consent is granted.
              <button
                onClick={grantConsent}
                className="ml-2 px-2 py-1 rounded"
                style={{ background: '#ca8a04', color: '#111827' }}
              >
                I Consent
              </button>
            </div>
          )}

          <p className="text-[11px] mt-2" style={{ color: '#6b7280' }}>
            Community imports are user-initiated and stored locally only.
          </p>
        </div>

        <div className="flex-1 grid" style={{ gridTemplateColumns: '320px 1fr', minHeight: 0 }}>
          <div className="overflow-y-auto" style={{ borderRight: '1px solid #1a1a26' }}>
            {communityResults.length === 0 && (
              <p className="px-3 py-3 text-xs" style={{ color: '#6b7280' }}>
                Search results appear here.
              </p>
            )}
            {communityResults.map(candidate => (
              <button
                key={candidate.id}
                onClick={() => void fetchCandidate(candidate)}
                className="w-full text-left px-3 py-3"
                style={{ borderTop: '1px solid #121221', color: '#d1d5db' }}
              >
                <div className="text-sm truncate">{candidate.title}</div>
                <div className="text-[11px] truncate" style={{ color: '#6b7280' }}>{candidate.url}</div>
                <div className="text-[11px] mt-1" style={{ color: '#9ca3af' }}>{candidate.snippet}</div>
              </button>
            ))}
          </div>

          <div className="p-4 overflow-y-auto">
            {!selectedDraft && (
              <p className="text-xs" style={{ color: '#6b7280' }}>
                Select a result to fetch lyrics and review before saving.
              </p>
            )}

            {isFetching && <p className="text-xs" style={{ color: '#93c5fd' }}>Fetching lyrics...</p>}

            {selectedDraft && (
              <>
                <div className="mb-2 text-sm" style={{ color: '#e5e7eb' }}>{selectedDraft.title}</div>
                <div className="mb-2 text-[11px]" style={{ color: '#9ca3af' }}>{selectedDraft.sourceUrl}</div>
                <label className="text-[11px]" style={{ color: '#9ca3af' }}>
                  Lines per slide
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={linesPerSlide}
                    onChange={e => setLinesPerSlide(Number(e.target.value) || 4)}
                    className="ml-2 w-16 px-2 py-1 rounded"
                    style={{ background: '#0f0f1a', border: '1px solid #2a2a3e', color: '#d0d0e8' }}
                  />
                </label>
                <textarea
                  value={selectedDraft.lyrics}
                  onChange={e => setSelectedDraft({ ...selectedDraft, lyrics: e.target.value })}
                  className="w-full mt-2 p-2 rounded text-xs"
                  rows={16}
                  style={{ background: '#0f0f1a', border: '1px solid #2a2a3e', color: '#d0d0e8', resize: 'vertical' }}
                />
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => void saveDraft()}
                    disabled={isSaving}
                    className="px-3 py-2 text-xs rounded"
                    style={{ background: '#2563eb', color: '#f8fafc' }}
                  >
                    {isSaving ? 'Saving...' : 'Save to Library'}
                  </button>
                  <button
                    onClick={() => setSelectedDraft(null)}
                    className="px-3 py-2 text-xs rounded"
                    style={{ background: '#334155', color: '#f8fafc' }}
                  >
                    Discard
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {message && (
          <div className="px-4 py-2 text-xs" style={{ borderTop: '1px solid #1a1a26', color: '#fbbf24' }}>
            {message}
          </div>
        )}
      </div>
    </div>
  )
}
