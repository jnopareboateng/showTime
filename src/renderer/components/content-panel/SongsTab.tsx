import { useState, useEffect, useRef, useCallback } from 'react'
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

  // Load full library on mount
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
    <div className="h-full flex" style={{ overflow: 'hidden' }}>

      {/* ── Left: library search ─────────────────────────────────────────── */}
      <div
        className="flex flex-col"
        style={{ width: '360px', flexShrink: 0, borderRight: '1px solid #1a1a26', overflow: 'hidden' }}
      >
        {/* Search + import */}
        <div style={{ padding: '12px 12px 8px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input
            type="text"
            placeholder="Search songs…"
            value={query}
            onChange={e => handleQueryChange(e.target.value)}
            className="w-full px-3 py-2 rounded text-sm"
            style={{ background: 'var(--ui-input-bg)', border: '1px solid var(--ui-input-border)', color: 'var(--ui-input-text)', outline: 'none' }}
            onFocus={e => { (e.target as HTMLInputElement).style.borderColor = 'var(--ui-input-focus)' }}
            onBlur={e  => { (e.target as HTMLInputElement).style.borderColor = 'var(--ui-input-border)' }}
          />
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="flex-1 py-1" onClick={() => void handleImport()}>
              Import…
            </Button>
            <label
              className="flex items-center gap-1 px-2 py-1 rounded"
              style={{ border: '1px solid var(--ui-input-border)', background: 'var(--ui-input-bg)' }}
              title="Song lines per slide"
            >
              <span style={{ fontSize: '9px', color: 'var(--ui-input-placeholder)', fontFamily: "'SF Mono', Menlo, monospace" }}>
                LPS
              </span>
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
                className="w-10 text-center text-xs"
                style={{ background: 'var(--ui-input-bg)', border: '1px solid var(--ui-input-border)', color: 'var(--ui-input-text)', borderRadius: '4px' }}
              />
            </label>
            {importMsg && (
              <span style={{ fontSize: '10px', color: '#10B981', fontFamily: "'SF Mono', Menlo, monospace" }}>
                {importMsg}
              </span>
            )}
          </div>
        </div>

        {/* Library label + count */}
        <div className="flex items-center gap-2 px-3 pb-2" style={{ flexShrink: 0 }}>
          <span className="text-[9px] uppercase tracking-widest" style={{ color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}>
            Song Library
          </span>
          <div style={{ flex: 1, height: '1px', background: '#1a1a26' }} />
          <span style={{ fontSize: '9px', color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}>
            {results.length}
          </span>
        </div>

        {/* Song list */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <p style={{ fontSize: '11px', color: '#3a3a52', textAlign: 'center', padding: '16px 0' }}>Loading…</p>
          )}
          {!loading && results.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-4">
              <span style={{ fontSize: '28px', color: '#1e1e2e' }}>♪</span>
              <p style={{ fontSize: '11px', color: '#2e2e40', textAlign: 'center' }}>
                No songs yet. Use Import… to add songs.
              </p>
            </div>
          )}
          {!loading && results.map(song => {
            const isSelected = song.id === selected?.id
            return (
              <button
                key={song.id}
                onClick={() => setSelected(isSelected ? null : song)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-all"
                style={{
                  borderLeft: `2px solid ${isSelected ? 'rgba(147,51,234,0.7)' : 'transparent'}`,
                  background: isSelected ? 'rgba(147,51,234,0.08)' : 'transparent',
                }}
                onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.02)' }}
                onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
              >
                <span style={{ fontSize: '11px', color: '#9333ea', flexShrink: 0 }}>♪</span>
                <div className="flex-1 min-w-0">
                  <p className="truncate" style={{ fontSize: '13px', color: isSelected ? '#e0d0f0' : '#8080a0', fontWeight: isSelected ? 500 : 400 }}>
                    {song.title}
                  </p>
                  {song.artist && (
                    <p className="truncate" style={{ fontSize: '10px', color: '#3a3a52' }}>{song.artist}</p>
                  )}
                </div>
                <span style={{ fontSize: '9px', color: '#2e2e42', fontFamily: "'SF Mono', Menlo, monospace", flexShrink: 0 }}>
                  {song.arrangement.length}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Right: song preview ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6">
            <span style={{ fontSize: '32px', color: '#1e1e2e' }}>♪</span>
            <p style={{ fontSize: '12px', color: '#2e2e40', textAlign: 'center' }}>
              Select a song to preview
            </p>
          </div>
        ) : (
          <>
            {/* Song header */}
            <div style={{ padding: '16px', borderBottom: '1px solid #1a1a26', flexShrink: 0 }}>
              <p style={{ fontSize: '16px', color: '#c0c0d8', fontWeight: 600, marginBottom: '2px' }}>
                {selected.title}
              </p>
              {selected.artist && (
                <p style={{ fontSize: '12px', color: '#4a4a62' }}>{selected.artist}</p>
              )}
              {selected.ccliNumber && (
                <p style={{ fontSize: '10px', color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace", marginTop: '2px' }}>
                  CCLI #{selected.ccliNumber}
                </p>
              )}
              {/* Backing track */}
              <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '10px', color: selected.audioAssetId ? '#10B981' : '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}>
                  {selected.audioAssetId ? '♫ Backing track linked' : '♫ No backing track'}
                </span>
                {selected.audioAssetId ? (
                  <button
                    onClick={() => void handleUnlinkTrack()}
                    style={{ fontSize: '9px', color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    title="Remove backing track link"
                  >
                    unlink
                  </button>
                ) : (
                  <button
                    onClick={() => void openTrackPicker()}
                    style={{ fontSize: '9px', color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    title="Link an audio file from media library"
                  >
                    link…
                  </button>
                )}
              </div>

              {/* Audio picker modal */}
              {showPicker && (
                <div
                  style={{
                    position: 'fixed', inset: 0, zIndex: 9999,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                  onClick={() => setShowPicker(false)}
                >
                  <div
                    style={{ background: '#0d0d1a', border: '1px solid #2a2a3e', borderRadius: '8px', width: '340px', maxHeight: '400px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                    onClick={e => e.stopPropagation()}
                  >
                    <div style={{ padding: '12px 16px', borderBottom: '1px solid #1a1a26', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', color: '#c0c0d8', fontWeight: 600 }}>Link Backing Track</span>
                      <button onClick={() => setShowPicker(false)} style={{ background: 'none', border: 'none', color: '#4a4a62', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
                      {audioAssets.length === 0 ? (
                        <p style={{ fontSize: '11px', color: '#3a3a52', textAlign: 'center', padding: '24px 0' }}>
                          No audio files in media library.<br />Import MP3s from the Media tab first.
                        </p>
                      ) : (
                        audioAssets.map(asset => (
                          <button
                            key={asset.id}
                            onClick={() => void handleLinkTrack(asset)}
                            className="w-full text-left px-3 py-2.5 rounded flex items-center gap-2"
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                          >
                            <span style={{ fontSize: '14px', color: '#4a4a7a', flexShrink: 0 }}>♫</span>
                            <div className="min-w-0">
                              <p style={{ fontSize: '12px', color: '#9090c0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{asset.name}</p>
                              <p style={{ fontSize: '9px', color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}>{asset.mimeType}</p>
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
                  className="px-3 py-2"
                  onClick={() => void handleDelete(selected)}
                  title="Delete from library"
                  style={{ color: '#EF4444' }}
                >
                  ✕
                </Button>
              </div>
            </div>

            {/* Section breakdown */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {selected.arrangement.length === 0 && (
                <p style={{ fontSize: '11px', color: '#3a3a52', textAlign: 'center', padding: '12px' }}>No sections</p>
              )}
              {selected.arrangement.map(section => {
                const rawLyrics: string = (section as any)._rawLyrics ?? ''
                return (
                  <div key={section.id} className="rounded p-3" style={{ background: 'var(--ui-card-bg)', border: '1px solid var(--ui-card-border)' }}>
                    <p style={{ fontSize: '9px', color: '#5a5a82', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '6px' }}>
                      {section.label}
                    </p>
                    <p style={{ fontSize: '12px', color: '#6060a0', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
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
