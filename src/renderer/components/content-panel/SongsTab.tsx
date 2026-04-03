import { useEffect, useMemo, useState } from 'react'
import { chunkLyricsLines, normalizeLyrics } from '@shared/lyrics-utils'
import type { CommunityLyricsCandidate, CommunityLyricsDraft, Slide, Song, SongItem, SongSection } from '@shared/types'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { Input } from '../ui/input'
import { RichTextEditor } from '../ui/rich-text-editor'
import { Select } from '../ui/select'

type BusyStage = 'search' | 'fetch' | 'save' | null
type WorkspaceMode = 'community' | 'manual'

interface ManualSongDraft {
  title: string
  artist: string
  ccliNumber: string
  copyright: string
  lyrics: string
}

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

function createEmptyManualDraft(): ManualSongDraft {
  return {
    title: '',
    artist: '',
    ccliNumber: '',
    copyright: '',
    lyrics: '',
  }
}

function SectionLabel({ label }: { label: string }): JSX.Element {
  return (
    <p className="text-[10px] tracking-[0.2em] font-black uppercase text-slate-400">
      {label}
    </p>
  )
}

function createSongSlides(lyrics: string, linesPerSlide: number, bodyFontScale: number): Slide[] {
  const normalized = normalizeLyrics(lyrics)
  const chunks = chunkLyricsLines(normalized, linesPerSlide)

  return chunks.map((content, index) => ({
    id: `song-${index + 1}-${crypto.randomUUID()}`,
    background: { type: 'color', color: '#000000' },
    textBlocks: [
      {
        content,
        purpose: 'body',
        fontPreset: {
          id: 'default-body',
          name: 'Default Body',
          family: 'Open Sans, Arial, sans-serif',
          size: Math.round(72 * bodyFontScale),
          weight: 400,
          color: '#FFFFFF',
          shadow: true,
          shadowColor: '#00000088',
          lineHeight: 1.3,
          letterSpacing: 0,
          alignment: 'center',
        },
        position: { x: 5, y: 15, width: 90, height: 70 },
      },
    ],
    notes: '',
    transition: 'fade',
    transitionMs: 300,
  }))
}

function buildSongFromDraft(draft: ManualSongDraft, linesPerSlide: number, bodyFontScale: number): Song {
  const now = Date.now()
  const slides = createSongSlides(draft.lyrics, linesPerSlide, bodyFontScale)
  const section: SongSection = {
    id: crypto.randomUUID(),
    type: 'verse',
    label: 'Verse 1',
    slides,
  }

  return {
    id: crypto.randomUUID(),
    title: draft.title.trim(),
    artist: draft.artist.trim(),
    ccliNumber: draft.ccliNumber.trim(),
    copyright: draft.copyright.trim(),
    arrangement: [section],
    importSource: 'manual',
    createdAt: now,
    updatedAt: now,
  }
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
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('community')

  const [communityQuery, setCommunityQuery] = useState('')
  const [communityResults, setCommunityResults] = useState<CommunityLyricsCandidate[]>([])
  const [selectedDraft, setSelectedDraft] = useState<CommunityLyricsDraft | null>(null)
  const [manualDraft, setManualDraft] = useState<ManualSongDraft>(createEmptyManualDraft)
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
  const headerShellClassName = 'flex min-h-[164px] flex-col justify-between border-b border-[#1f2937] bg-[#0c111c]'

  useEffect(() => {
    let active = true
    setIsLoadingSongs(true)
    window.api.songs.list(query, 60)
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

  const refreshSongs = async (): Promise<void> => {
    setSongs(await window.api.songs.list(query, 60))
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

  const grantConsent = (): void => {
    updateSettings({ communityImportConsent: true })
    setMessage('Community import enabled for this device.')
  }

  const runCommunitySearch = async (): Promise<void> => {
    if (!communityQuery.trim()) {
      setMessage('Enter a song title or lyrics fragment to search.')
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

  const saveCommunityDraft = async (): Promise<void> => {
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
      await refreshSongs()
      setMessage(`Saved: ${result.song.title}`)
    } finally {
      setBusyStage(null)
    }
  }

  const saveManualSong = async (addToServiceAfterSave: boolean): Promise<void> => {
    if (!manualDraft.title.trim()) {
      setMessage('Manual song title is required.')
      return
    }
    if (!normalizeLyrics(manualDraft.lyrics)) {
      setMessage('Manual song lyrics are empty.')
      return
    }

    setBusyStage('save')
    setMessage('')

    try {
      const song = buildSongFromDraft(manualDraft, linesPerSlide, settings.projectionBodyFontScale)
      const saved = await window.api.songs.save(song)
      if (!saved) {
        setMessage('Unable to save manual song.')
        return
      }

      await refreshSongs()
      setManualDraft(createEmptyManualDraft())
      setMessage(`Saved: ${saved.title}`)

      if (addToServiceAfterSave) {
        await addSongToService(saved)
      }
    } finally {
      setBusyStage(null)
    }
  }

  return (
    <div className="h-full grid relative min-h-0 bg-[#04060b]" style={{ gridTemplateColumns: 'minmax(260px, 300px) minmax(0, 1fr)', overflow: 'hidden' }}>
      {isBusy && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-md transition-all">
          <div className="px-8 py-6 rounded-3xl bg-[#0a0e17]/90 border border-slate-700/50 shadow-2xl text-center">
            <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mx-auto mb-4 relative shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)]" />
            <div className="text-[13px] text-[#e6eefc] font-bold tracking-tight">{busyLabel}</div>
            <div className="text-[11px] mt-2 text-[#7691bb] font-medium tracking-wide">Please wait...</div>
          </div>
        </div>
      )}

      <aside className="flex flex-col min-h-0 border-r border-[#1f2937] bg-[#070b13]">
        <div className={`${headerShellClassName} relative overflow-hidden bg-gradient-to-b from-[#0c111c] to-[#070b13] px-4 sm:px-5 py-4 sm:py-5`}>
          <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-500/5 rounded-full blur-[40px] pointer-events-none" />
          <div>
            <SectionLabel label="Local Library" />
            <h3 className="text-[14px] sm:text-[16px] mt-2 font-black text-white tracking-tight">Songs on machine</h3>
          </div>
          <div className="relative">
            <Input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search title, artist, or lyrics..."
              className="h-10 rounded-xl border-[#1e293b] bg-[#010307] pl-9 pr-3 text-[12px] font-medium text-slate-200 placeholder:text-slate-600"
            />
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-slate-300">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-thin">
          {isLoadingSongs && <p className="text-[11px] font-medium text-[#7691bb] text-center mt-10">Loading songs...</p>}
          {!isLoadingSongs && songs.length === 0 && (
            <div className="flex flex-col items-center justify-center mt-10 opacity-60">
              <div className="w-12 h-12 rounded-full border border-dashed border-slate-600 flex items-center justify-center mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-slate-400"><path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.396a2.25 2.25 0 01-2.34-1.296V14.25m3.296-1.571v2.152m0-2.15l-10.5 3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.396a2.25 2.25 0 01-2.34-1.296V19.25m3.296-1.571v2.152m0-2.15l-10.5 3" /></svg>
              </div>
              <p className="text-[11px] font-semibold text-[#9ab0d2]">No local songs found.</p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {songs.map(song => {
              const alreadyInService = serviceSongIds.has(song.id)
              return (
                <article key={song.id} className="group p-3 rounded-xl bg-transparent hover:bg-[#121826] border border-transparent hover:border-[#1f2937] transition-all flex items-center gap-3 cursor-default relative overflow-hidden">
                  <div className="flex-1 min-w-0 pr-10">
                    <div className="text-[12px] font-bold text-[#f5f9ff] truncate group-hover:text-blue-100 transition-colors">
                      {song.title.replace(/^#+\s*/, '')}
                    </div>
                    <div className="text-[10px] mt-0.5 text-[#7691bb] font-medium truncate">
                      {song.artist || 'Unknown Artist'}
                    </div>
                  </div>
                  <button
                    onClick={() => void addSongToService(song)}
                    disabled={alreadyInService}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed opacity-0 group-hover:opacity-100 disabled:opacity-100"
                    style={{
                      background: alreadyInService ? 'rgba(16,185,129,0.1)' : '#2563eb',
                      color: alreadyInService ? '#34d399' : '#ffffff',
                    }}
                    title={alreadyInService ? 'Already in service' : 'Add to service'}
                  >
                    {alreadyInService ? (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" /></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" /></svg>
                    )}
                  </button>
                </article>
              )
            })}
          </div>
        </div>
      </aside>

      <section className="flex flex-col min-w-0 bg-[#070b12] relative">
        <div className={`${headerShellClassName} px-6 py-4 shadow-sm shrink-0`}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <SectionLabel label="Song Workflow" />
              <h3 className="text-[16px] text-white font-black tracking-tight drop-shadow-sm">Library-first add flow</h3>
            </div>
            {!consentGiven && workspaceMode === 'community' && (
              <button
                onClick={grantConsent}
                className="px-4 py-1.5 rounded-full border border-amber-500/30 text-[10px] font-bold tracking-widest uppercase bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 transition-colors"
                title="Enable community imports for this device"
              >
                Enable Import
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(['community', 'manual'] as WorkspaceMode[]).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setWorkspaceMode(mode)}
                className={`rounded-full px-4 py-2 text-[11px] font-black uppercase tracking-[0.18em] transition-colors ${
                  workspaceMode === mode
                    ? 'bg-blue-600/20 text-blue-200 border border-blue-500/30'
                    : 'bg-transparent text-slate-400 border border-[#1f2937] hover:text-slate-200'
                }`}
              >
                {mode === 'community' ? 'Community Import' : 'Manual Authoring'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Lines / Slide</span>
            <Select
              value={String(linesPerSlide)}
              onChange={event => setLinesPerSlide(Number(event.target.value) || 4)}
              className="h-9 min-w-[84px] rounded-xl border-[#1e293b] bg-[#010307] px-3 text-[12px] text-slate-200"
            >
              {[2, 3, 4, 5, 6, 7, 8].map(value => (
                <option key={value} value={value}>{value}</option>
              ))}
            </Select>
            <Badge variant="info">Body scale {Math.round(settings.projectionBodyFontScale * 100)}%</Badge>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6">
          {workspaceMode === 'community' ? (
            <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
              <Card className="min-h-[420px]">
                <CardHeader>
                  <CardTitle>Search external sources</CardTitle>
                  <CardDescription>Find lyrics by song title or lyric fragment, then clean them before saving locally.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="relative">
                    <Input
                      type="text"
                      value={communityQuery}
                      onChange={e => setCommunityQuery(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && runCommunitySearch()}
                      placeholder="Search by song title or lyrics across the web..."
                      className="h-12 rounded-xl border-[#1e293b] bg-[#010307] pl-11 pr-[108px] text-[13px] font-medium text-slate-200 placeholder:text-slate-600"
                    />
                    <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-50 text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
                    </div>
                    <Button
                      onClick={() => void runCommunitySearch()}
                      disabled={isBusy || !consentGiven}
                      className={`absolute right-1 top-1/2 h-10 -translate-y-1/2 rounded-lg px-5 text-[11px] font-bold uppercase tracking-wider ${consentGiven ? '' : 'border-transparent bg-transparent text-[#475569] shadow-none hover:bg-transparent'}`}
                    >
                      Search
                    </Button>
                  </div>

                  <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
                    {communityResults.length === 0 && (
                      <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#1f2937] bg-[#04060b] px-4 py-10 text-center text-[12px] text-slate-500">
                        Search results will appear here.
                      </div>
                    )}
                    {communityResults.map(candidate => (
                      <button
                        key={candidate.id}
                        onClick={() => void fetchCandidate(candidate)}
                        disabled={isBusy}
                        className="w-full text-left p-3 rounded-xl border border-[#1f2937] bg-gradient-to-b from-[#121826] to-[#0a0e17] hover:border-blue-500/40 transition-all"
                      >
                        <div className="text-[13px] font-bold text-[#f5f9ff] truncate">{candidate.title.replace(/^#+\s*/, '')}</div>
                        <div className="text-[11px] mt-2 leading-relaxed font-medium text-[#7691bb] line-clamp-2">
                          {candidate.snippet.replace(/!+\[[^\]]*\]\([^)]*\)/g, '').replace(/\[[^\]]*\]\([^)]*\)/g, '').replace(/^[#*_-\s]+/, '').trim()}
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="min-h-[420px]">
                <CardHeader>
                  <CardTitle>Draft editor</CardTitle>
                  <CardDescription>Review imported metadata, fix the lyrics, then save the song into the local library for reuse.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {!selectedDraft && (
                    <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-dashed border-[#1f2937] bg-[#04060b] px-4 text-center text-[12px] text-slate-500">
                      Select a search result to start editing an imported draft.
                    </div>
                  )}

                  {selectedDraft && (
                    <>
                      <div className="grid gap-4 md:grid-cols-2">
                        <Input value={selectedDraft.title} onChange={e => setSelectedDraft({ ...selectedDraft, title: e.target.value })} placeholder="Song title" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                        <Input value={selectedDraft.artist} onChange={e => setSelectedDraft({ ...selectedDraft, artist: e.target.value })} placeholder="Artist" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                        <Input value={selectedDraft.ccliNumber} onChange={e => setSelectedDraft({ ...selectedDraft, ccliNumber: e.target.value })} placeholder="CCLI Number" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                        <Input value={selectedDraft.copyright} onChange={e => setSelectedDraft({ ...selectedDraft, copyright: e.target.value })} placeholder="Copyright" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                      </div>

                      <RichTextEditor
                        value={selectedDraft.lyrics}
                        onChange={value => setSelectedDraft({ ...selectedDraft, lyrics: value })}
                        placeholder="Paste or refine lyrics here..."
                      />

                      <div className="flex items-center justify-between gap-3">
                        <Badge variant="success">{selectedDraft.sourceUrl.replace(/^https?:\/\//, '')}</Badge>
                        <div className="flex gap-2">
                          <Button variant="secondary" onClick={() => setSelectedDraft(null)}>Discard</Button>
                          <Button onClick={() => void saveCommunityDraft()}>Save to Library</Button>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
              <Card className="min-h-[520px]">
                <CardHeader>
                  <CardTitle>Manual song builder</CardTitle>
                  <CardDescription>Paste or type lyrics, structure the metadata, and save the song for future services.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Input value={manualDraft.title} onChange={e => setManualDraft(prev => ({ ...prev, title: e.target.value }))} placeholder="Song title" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                    <Input value={manualDraft.artist} onChange={e => setManualDraft(prev => ({ ...prev, artist: e.target.value }))} placeholder="Artist" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                    <Input value={manualDraft.ccliNumber} onChange={e => setManualDraft(prev => ({ ...prev, ccliNumber: e.target.value }))} placeholder="CCLI Number" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                    <Input value={manualDraft.copyright} onChange={e => setManualDraft(prev => ({ ...prev, copyright: e.target.value }))} placeholder="Copyright" className="h-11 rounded-xl border-[#1e293b] bg-[#04060b]" />
                  </div>

                  <RichTextEditor
                    key={`${manualDraft.title}-${manualDraft.artist}`}
                    value={manualDraft.lyrics}
                    onChange={value => setManualDraft(prev => ({ ...prev, lyrics: value }))}
                    placeholder="Paste lyrics, add line breaks, and use the toolbar for quick drafting emphasis."
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Save actions</CardTitle>
                  <CardDescription>Build once, save locally, then reuse like a real operator library instead of retyping every service.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <Badge variant="info">Future-ready library</Badge>
                  <p className="text-[12px] leading-6 text-slate-300">
                    Manual songs are saved into the same local song library as imported songs, so they show up on the left and can be reused later.
                  </p>
                  <Button className="h-11 rounded-xl" onClick={() => void saveManualSong(false)}>
                    Save to Library
                  </Button>
                  <Button variant="secondary" className="h-11 rounded-xl" onClick={() => void saveManualSong(true)}>
                    Save and Add to Service
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {message && (
          <div
            className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full text-[12px] font-bold tracking-wide border shadow-2xl animate-in slide-in-from-top-4 fade-in duration-300"
            style={{
              background: message.toLowerCase().includes('failed') ? '#450a0a' : '#123067',
              borderColor: message.toLowerCase().includes('failed') ? '#7f1d1d' : '#2563eb',
              color: message.toLowerCase().includes('failed') ? '#fecaca' : '#dce8ff',
            }}
          >
            {message}
          </div>
        )}
      </section>
    </div>
  )
}
