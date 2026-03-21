import { useEffect, useMemo, useState } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import type { Song, SongItem, CommunityLyricsCandidate, CommunityLyricsDraft } from '@shared/types'

type BusyStage = 'search' | 'fetch' | 'save' | null

function createEmptyDraft(sourceUrl = ''): CommunityLyricsDraft {
  return {
    title: '',
    artist: '',
    ccliNumber: '',
    copyright: '',
    lyrics: '',
    sourceUrl,
  }
}

function SectionLabel({ label }: { label: string }): JSX.Element {
  return (
    <p className="text-[10px] tracking-[0.2em] font-black uppercase text-[#334155]">
      {label}
    </p>
  )
}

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
  const [busyStage, setBusyStage] = useState<BusyStage>(null)
  const [message, setMessage] = useState('')

  const consentGiven = settings.communityImportConsent
  const isBusy = busyStage !== null
  const busyLabel =
    busyStage === 'search' ? 'Searching sources...'
      : busyStage === 'fetch' ? 'Fetching and parsing lyrics...'
      : busyStage === 'save' ? 'Saving song to library...'
      : ''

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

    setBusyStage('search')
    setMessage('')
    setSelectedDraft(null)
    try {
      const result = await window.api.songs.communitySearch(communityQuery.trim())
      if (!result.ok) {
        setCommunityResults([])
        setMessage(result.error || 'Community search failed.')
      } else {
        setCommunityResults(result.candidates)
        if (result.candidates.length === 0) setMessage('No candidates found. Try a more specific title.')
      }
    } finally {
      setBusyStage(null)
    }
  }

  const fetchCandidate = async (candidate: CommunityLyricsCandidate): Promise<void> => {
    setBusyStage('fetch')
    setMessage('')
    try {
      const result = await window.api.songs.communityFetch(candidate.url, candidate.title)
      if (!result.ok || !result.draft) {
        setSelectedDraft(createEmptyDraft(candidate.url))
        setMessage(result.error || 'Failed to fetch lyrics from selected source.')
        return
      }

      setSelectedDraft({
        ...createEmptyDraft(candidate.url),
        ...result.draft,
        title: result.draft.title || candidate.title,
        sourceUrl: result.draft.sourceUrl || candidate.url,
      })
    } finally {
      setBusyStage(null)
    }
  }

  const saveDraft = async (): Promise<void> => {
    if (!selectedDraft) return
    if (!selectedDraft.title.trim()) {
      setMessage('Song title is required before saving.')
      return
    }
    if (!selectedDraft.lyrics.trim()) {
      setMessage('Lyrics cannot be empty.')
      return
    }

    setBusyStage('save')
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
      setBusyStage(null)
    }
  }

  const addSongToService = async (song: Song): Promise<void> => {
    const slides = song.arrangement.flatMap(section => section.slides)
    const item: SongItem = {
      id: crypto.randomUUID(),
      type: 'song',
      songId: song.id,
      label: song.artist ? `${song.title} - ${song.artist}` : song.title,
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
    <div className="h-full grid relative min-h-0" style={{ gridTemplateColumns: '360px minmax(0, 1fr)', overflow: 'hidden' }}>
      {isBusy && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="px-6 py-5 rounded-2xl bg-[#0a0e17] border border-[#1f2937] shadow-xl text-center">
            <div className="text-[13px] text-[#dce8ff] font-medium">{busyLabel}</div>
            <div className="text-[11px] mt-2 text-[#7691bb]">Please wait...</div>
          </div>
        </div>
      )}

      <aside className="flex flex-col min-h-0 border-r border-[#1f2937] bg-[#0a0e17]">
        <div className="px-5 py-5 border-b border-[#1f2937]">
          <SectionLabel label="Local Library" />
          <h3 className="text-[15px] mt-3 font-bold text-white tracking-tight">Songs on machine</h3>
          <p className="text-[12px] mt-1 leading-normal text-slate-400 font-medium">
            Search saved songs and add them to the set.
          </p>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search title or artist..."
            className="w-full mt-5 px-3 py-2.5 h-10 rounded-lg text-[13px] bg-[#010307] border border-[#1e293b] text-slate-200 outline-none focus:border-blue-500/50 transition-colors placeholder:text-slate-600"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2 p-4">
          {isLoadingSongs && <p className="text-[12px] text-[#9ab0d2] px-2 py-2">Loading songs...</p>}
          {!isLoadingSongs && songs.length === 0 && (
            <p className="text-[12px] text-[#9ab0d2] px-2 py-2">No songs found in local library.</p>
          )}

          <div className="flex flex-col gap-2">
            {songs.map(song => {
              const alreadyInService = serviceSongIds.has(song.id)
              return (
                <article key={song.id} className="p-3 rounded-xl bg-[#121826] border border-[#1f2937]">
                  <div className="text-[13px] font-semibold text-[#f5f9ff] truncate">{song.title}</div>
                  <div className="text-[11px] mt-1 text-[#c1d2ee] truncate">{song.artist || 'Unknown artist'}</div>
                  <div className="text-[10px] mt-0.5 text-[#7691bb]">
                    {song.importSource}{song.ccliNumber ? ` • CCLI ${song.ccliNumber}` : ''}
                  </div>
                  <button
                    onClick={() => void addSongToService(song)}
                    disabled={alreadyInService}
                    className="mt-3 w-full px-3 py-2 rounded-lg text-[12px] transition-colors font-medium border disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: alreadyInService ? 'transparent' : '#2563eb',
                      color: alreadyInService ? '#9ab0d2' : '#ffffff',
                      borderColor: alreadyInService ? '#1f2937' : 'transparent',
                    }}
                  >
                    {alreadyInService ? 'Added' : 'Add to Service'}
                  </button>
                </article>
              )
            })}
          </div>
        </div>
      </aside>

      <section className="flex flex-col min-w-0 bg-[#070b12]">
        <div className="px-6 py-5 border-b border-[#1f2937]">
          <SectionLabel label="Community Import" />
          <div className="flex items-end justify-between gap-4 mt-3">
            <div>
              <h3 className="text-[15px] text-white font-bold tracking-tight">Bring in new lyrics</h3>
              <p className="text-[12px] mt-1 text-slate-400 font-medium leading-normal">
                Search external sources and save a cleaned local copy.
              </p>
            </div>
            {!consentGiven && (
              <button
                onClick={grantConsent}
                className="px-4 py-2 rounded border border-[#e3b54a]/30 text-[12px] bg-[#7c5a13] text-[#fff2cc] hover:bg-[#8a6515] transition-colors"
              >
                Enable Import
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 mt-5">
            <input
              type="text"
              value={communityQuery}
              onChange={e => setCommunityQuery(e.target.value)}
              placeholder="Search by song title or lyric fragment..."
              className="flex-1 px-3 py-2.5 h-10 rounded-lg text-[13px] bg-[#010307] border border-[#1e293b] text-slate-200 outline-none focus:border-blue-500/50 transition-colors placeholder:text-slate-600"
            />
            <button
              onClick={() => void runCommunitySearch()}
              disabled={isBusy || !consentGiven}
              className={`px-6 h-10 rounded-lg text-[12px] font-bold uppercase tracking-wider transition-all ${
                consentGiven && !isBusy 
                  ? 'bg-[#2563eb] text-white hover:bg-blue-500 shadow-lg shadow-blue-500/10' 
                  : 'bg-[#1f2937] text-[#475569] cursor-not-allowed border border-[#2d3748]'
              }`}
            >
              Search
            </button>
          </div>

          <p className="text-[11px] mt-3" style={{ color: consentGiven ? '#7691bb' : '#f3c26e' }}>
            {consentGiven
              ? 'Community imports are user-initiated and stored locally only.'
              : 'Community import is disabled until consent is granted for this device.'}
          </p>
        </div>

        <div className="flex-1 grid min-h-0" style={{ gridTemplateColumns: 'minmax(250px, 35%) minmax(0, 1fr)' }}>
          <div className="overflow-y-auto border-r border-[#1f2937] p-3 flex flex-col gap-2">
            {communityResults.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 px-4 opacity-40">
                <div className="w-10 h-10 rounded-full border border-dashed border-slate-500 flex items-center justify-center mb-3 text-[14px] text-slate-400">
                   ?
                </div>
                <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest text-center">No Results Yet</p>
              </div>
            )}
            {communityResults.map(candidate => (
              <button
                key={candidate.id}
                onClick={() => void fetchCandidate(candidate)}
                disabled={isBusy}
                className="w-full text-left p-3 rounded-lg border border-[#1f2937] bg-[#121826] hover:bg-[#1f2937] transition-colors"
              >
                <div className="text-[13px] font-semibold text-[#f5f9ff] truncate">{candidate.title}</div>
                <div className="text-[10px] truncate mt-1 text-[#7691bb]">{candidate.url}</div>
                <div className="text-[11px] mt-1.5 leading-5 text-[#9ab0d2] line-clamp-2">{candidate.snippet}</div>
              </button>
            ))}
          </div>

          <div className="p-4 overflow-y-auto min-w-0">
            {!selectedDraft && (
              <div className="h-full flex items-center justify-center p-8">
                <div className="max-w-[320px] w-full rounded-2xl p-10 bg-[#0a0e17] border border-dashed border-[#1e293b] text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 border border-[#1e293b] flex items-center justify-center mb-4">
                     <span className="text-slate-600 text-[18px]">✏️</span>
                  </div>
                  <p className="text-[13px] font-bold text-white tracking-tight">No Draft Selected</p>
                  <p className="text-[11px] mt-2 text-slate-500 leading-normal font-medium">
                    Pick a candidate on the left rail to view lyrics and begin importing this song to your library.
                  </p>
                </div>
              </div>
            )}

            {selectedDraft && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={selectedDraft.title}
                    onChange={e => setSelectedDraft({ ...selectedDraft, title: e.target.value })}
                    placeholder="Song title (required)"
                    className="px-3 py-2 rounded-lg text-[12px] bg-[#121826] border border-[#1f2937] text-[#e6eefc] outline-none"
                  />
                  <input
                    type="text"
                    value={selectedDraft.artist}
                    onChange={e => setSelectedDraft({ ...selectedDraft, artist: e.target.value })}
                    placeholder="Artist"
                    className="px-3 py-2 rounded-lg text-[12px] bg-[#121826] border border-[#1f2937] text-[#e6eefc] outline-none"
                  />
                  <input
                    type="text"
                    value={selectedDraft.ccliNumber}
                    onChange={e => setSelectedDraft({ ...selectedDraft, ccliNumber: e.target.value })}
                    placeholder="CCLI number"
                    className="px-3 py-2 rounded-lg text-[12px] bg-[#121826] border border-[#1f2937] text-[#e6eefc] outline-none"
                  />
                  <input
                    type="text"
                    value={selectedDraft.copyright}
                    onChange={e => setSelectedDraft({ ...selectedDraft, copyright: e.target.value })}
                    placeholder="Copyright"
                    className="px-3 py-2 rounded-lg text-[12px] bg-[#121826] border border-[#1f2937] text-[#e6eefc] outline-none"
                  />
                </div>

                <div className="text-[11px] truncate text-[#7691bb]">{selectedDraft.sourceUrl}</div>

                <div className="flex items-center gap-3 text-[11px] text-[#9ab0d2]">
                  <span>Lines per slide</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={linesPerSlide}
                    onChange={e => setLinesPerSlide(Number(e.target.value) || 4)}
                    className="w-20 px-2 py-1.5 rounded bg-[#121826] border border-[#1f2937] text-[#e6eefc] outline-none"
                  />
                </div>

                <textarea
                  value={selectedDraft.lyrics}
                  onChange={e => setSelectedDraft({ ...selectedDraft, lyrics: e.target.value })}
                  className="w-full p-3 rounded-lg text-[12px] leading-6 bg-[#121826] border border-[#1f2937] text-[#e6eefc] outline-none"
                  rows={14}
                  style={{ resize: 'vertical' }}
                />

                <div className="flex gap-3">
                  <button
                    onClick={() => void saveDraft()}
                    disabled={isBusy}
                    className="px-4 py-2 rounded-lg text-[12px] font-medium bg-[#2563eb] text-white hover:bg-[#3b82f6] transition-colors"
                  >
                    Save to Library
                  </button>
                  <button
                    onClick={() => setSelectedDraft(null)}
                    className="px-4 py-2 rounded-lg text-[12px] font-medium bg-[#1f2937] text-[#dce8ff] hover:bg-[#374151] transition-colors"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {message && (
          <div className="px-4 py-3 text-[12px] text-[#f3c26e] border-t border-[#1f2937] bg-[#121826]">
            {message}
          </div>
        )}
      </section>
    </div>
  )
}
