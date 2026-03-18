import { useState, useEffect, useRef, useCallback } from 'react'
import { Music, Music2, X, Link, Unlink } from 'lucide-react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import { createSongSlides } from '../../utils/slide-factory'
import { Button } from '../ui/button'
import type { Song, SongItem, MediaAsset } from '@shared/types'

export default function SongsTab(): JSX.Element {
  const playlist       = usePlaylistStore(s => s.playlist)
  const setPlaylist    = usePlaylistStore(s => s.setPlaylist)
  const updatePlaylist = usePlaylistStore(s => s.updatePlaylist)
  const linesPerSlide  = useAppStore(s => s.settings.songLinesPerSlide)
  const updateSettings = useAppStore(s => s.updateSettings)

  const [query,        setQuery]        = useState('')
  const [results,      setResults]      = useState<Song[]>([])
  const [selected,     setSelected]     = useState<Song | null>(null)
  const [loading,      setLoading]      = useState(false)
  const [importMsg,    setImportMsg]    = useState('')
  const [showPicker,   setShowPicker]   = useState(false)
  const [audioAssets,  setAudioAssets]  = useState<MediaAsset[]>([])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = useCallback(async (q: string) => {
    setLoading(true)
    try {
      const songs = await window.api.songs.search(q)
      setResults(songs)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void search('') }, [search])

  const handleQueryChange = (q: string): void => {
    setQuery(q)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => void search(q), 200)
  }

  const addToService = async (song: Song): Promise<void> => {
    let target = playlist
    if (!target) {
      const created = await window.api.playlist.new()
      setPlaylist(created)
      target = created
    }
    const slides = createSongSlides(song, linesPerSlide)
    const item: SongItem = {
      id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'song',
      songId: song.id,
      label: song.artist ? `${song.title} — ${song.artist}` : song.title,
      themeOverride: null,
      slides,
    }
    updatePlaylist({ items: [...target.items, item] })
  }

  const handleImport = async (): Promise<void> => {
    setImportMsg('')
    const result = await window.api.songs.import()
    if (result.imported > 0) {
      setImportMsg(`Imported ${result.imported} song${result.imported > 1 ? 's' : ''}`)
      void search(query)
    } else if (result.skipped > 0) {
      setImportMsg(`${result.skipped} skipped (already exist)`)
    }
    setTimeout(() => setImportMsg(''), 3000)
  }

  const handleDelete = async (song: Song): Promise<void> => {
    await window.api.songs.delete(song.id)
    if (selected?.id === song.id) setSelected(null)
    void search(query)
  }

  const openTrackPicker = async (): Promise<void> => {
    const assets = await window.api.media.list('audio')
    setAudioAssets(assets)
    setShowPicker(true)
  }

  const handleLinkTrack = async (asset: MediaAsset): Promise<void> => {
    if (!selected) return
    const updated = { ...selected, audioAssetId: asset.id }
    const saved = await window.api.songs.update(updated)
    setSelected(saved)
    void search(query)
    setShowPicker(false)
  }

  const handleUnlinkTrack = async (): Promise<void> => {
    if (!selected) return
    const updated = { ...selected, audioAssetId: null }
    const saved = await window.api.songs.update(updated)
    setSelected(saved)
    void search(query)
  }

  return (
    <div className="h-full flex overflow-hidden">

      {/* ── Left: library search ─────────────────────────────────────────── */}
      <div className="flex flex-col w-[360px] shrink-0 border-r border-obs-1000 overflow-hidden">
        {/* Search + import */}
        <div className="px-3 pt-3 pb-2 shrink-0 flex flex-col gap-2">
          <input
            type="text"
            placeholder="Search songs…"
            value={query}
            onChange={e => handleQueryChange(e.target.value)}
            className="w-full px-3 py-2 rounded text-sm bg-ui-input-bg border border-ui-input-border text-ui-input-text outline-none focus:border-ui-input-focus"
          />
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="flex-1 py-1" onClick={() => void handleImport()}>
              Import…
            </Button>
            <label
              className="flex items-center gap-1 px-2 py-1 rounded border border-ui-input-border bg-ui-input-bg"
              title="Song lines per slide"
            >
              <span className="text-[9px] text-ui-input-placeholder font-system-mono">LPS</span>
              <input
                type="number"
                min={1}
                max={12}
                value={linesPerSlide}
                onChange={e => {
                  const parsed = Number.parseInt(e.target.value, 10)
                  if (Number.isNaN(parsed)) return
                  const clamped = Math.max(1, Math.min(12, parsed))
                  updateSettings({ songLinesPerSlide: clamped })
                }}
                className="w-10 text-center text-xs bg-ui-input-bg border border-ui-input-border text-ui-input-text rounded"
              />
            </label>
            {importMsg && (
              <span className="text-[10px] text-live font-system-mono">{importMsg}</span>
            )}
          </div>
        </div>

        {/* Library label + count */}
        <div className="flex items-center gap-2 px-3 pb-2 shrink-0">
          <span className="text-[9px] uppercase tracking-widest text-obs-800 font-system-mono">Song Library</span>
          <div className="flex-1 h-px bg-obs-1000" />
          <span className="text-[9px] text-obs-800 font-system-mono">{results.length}</span>
        </div>

        {/* Song list */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <p className="text-[11px] text-obs-700 text-center py-4">Loading…</p>
          )}
          {!loading && results.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-4">
              <Music size={28} className="text-obs-950" />
              <p className="text-[11px] text-obs-800 text-center">No songs yet. Use Import… to add songs.</p>
            </div>
          )}
          {!loading && results.map(song => {
            const isSelected = song.id === selected?.id
            return (
              <button
                key={song.id}
                onClick={() => setSelected(isSelected ? null : song)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-all border-l-2 ${
                  isSelected ? 'border-l-purple-500/70 bg-purple-500/[0.08]' : 'border-l-transparent hover:bg-white/[0.02]'
                }`}
              >
                <Music size={11} className="text-purple-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className={`truncate text-[13px] ${isSelected ? 'text-[#e0d0f0] font-medium' : 'text-obs-300'}`}>
                    {song.title}
                  </p>
                  {song.artist && (
                    <p className="truncate text-[10px] text-obs-700">{song.artist}</p>
                  )}
                </div>
                <span className="text-[9px] text-obs-800 font-system-mono shrink-0">{song.arrangement.length}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Right: song preview ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6">
            <Music size={32} className="text-obs-950" />
            <p className="text-xs text-obs-800 text-center">Select a song to preview</p>
          </div>
        ) : (
          <>
            {/* Song header */}
            <div className="p-4 border-b border-obs-1000 shrink-0">
              <p className="text-base text-obs-100 font-semibold mb-0.5">{selected.title}</p>
              {selected.artist && <p className="text-xs text-ui-card-muted">{selected.artist}</p>}
              {selected.ccliNumber && (
                <p className="text-[10px] text-obs-800 font-system-mono mt-0.5">CCLI #{selected.ccliNumber}</p>
              )}

              {/* Backing track */}
              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                <Music2 size={10} className={selected.audioAssetId ? 'text-live' : 'text-obs-800'} />
                <span className={`text-[10px] font-system-mono ${selected.audioAssetId ? 'text-live' : 'text-obs-800'}`}>
                  {selected.audioAssetId ? 'Backing track linked' : 'No backing track'}
                </span>
                {selected.audioAssetId ? (
                  <button
                    onClick={() => void handleUnlinkTrack()}
                    className="flex items-center gap-0.5 text-[9px] text-danger bg-transparent border-none cursor-pointer p-0"
                    title="Remove backing track link"
                  >
                    <Unlink size={10} /> unlink
                  </button>
                ) : (
                  <button
                    onClick={() => void openTrackPicker()}
                    className="flex items-center gap-0.5 text-[9px] text-trust bg-transparent border-none cursor-pointer p-0"
                    title="Link an audio file from media library"
                  >
                    <Link size={10} /> link…
                  </button>
                )}
              </div>

              {/* Audio picker modal */}
              {showPicker && (
                <div
                  className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center"
                  onClick={() => setShowPicker(false)}
                >
                  <div
                    className="bg-[#0d0d1a] border border-obs-700 rounded-lg w-[340px] max-h-[400px] flex flex-col overflow-hidden"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="px-4 py-3 border-b border-obs-1000 flex justify-between items-center">
                      <span className="text-xs text-obs-100 font-semibold">Link Backing Track</span>
                      <button onClick={() => setShowPicker(false)} className="bg-transparent border-none text-ui-card-muted cursor-pointer"><X size={14} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2">
                      {audioAssets.length === 0 ? (
                        <p className="text-[11px] text-obs-700 text-center py-6">
                          No audio files in media library.<br />Import MP3s from the Media tab first.
                        </p>
                      ) : (
                        audioAssets.map(asset => (
                          <button
                            key={asset.id}
                            onClick={() => void handleLinkTrack(asset)}
                            className="w-full text-left px-3 py-2.5 rounded flex items-center gap-2 bg-transparent border-none cursor-pointer hover:bg-white/[0.04]"
                          >
                            <Music2 size={14} className="text-obs-600 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs text-obs-200 truncate">{asset.name}</p>
                              <p className="text-[9px] text-obs-800 font-system-mono">{asset.mimeType}</p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2 mt-3">
                <Button onClick={() => void addToService(selected)} className="flex-1 py-2">
                  + Add to Service
                </Button>
                <Button
                  variant="ghost"
                  className="px-3 py-2 text-danger"
                  onClick={() => void handleDelete(selected)}
                  title="Delete from library"
                >
                  <X size={14} />
                </Button>
              </div>
            </div>

            {/* Section breakdown */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {selected.arrangement.length === 0 && (
                <p className="text-[11px] text-obs-700 text-center p-3">No sections</p>
              )}
              {selected.arrangement.map(section => {
                const rawLyrics: string = (section as any)._rawLyrics ?? ''
                return (
                  <div key={section.id} className="rounded p-3 bg-ui-card-bg border border-ui-card-border">
                    <p className="text-[9px] text-obs-400 font-system-mono tracking-[0.12em] uppercase mb-1.5">
                      {section.label}
                    </p>
                    <p className="text-xs text-obs-400 leading-[1.7] whitespace-pre-line">
                      {rawLyrics || '(no lyrics)'}
                    </p>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
