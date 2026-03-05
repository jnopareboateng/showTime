import { useState } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import type { SongItem } from '@shared/types'

/**
 * SongsTab — shows songs in the current service order.
 * Full song library search: Sprint 3 (requires songs IPC endpoint).
 */
export default function SongsTab(): JSX.Element {
  const playlist        = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const setActiveItem   = usePlaylistStore(s => s.setActiveItem)

  const [query, setQuery] = useState('')

  // Songs in the current service order
  const serviceSongs = playlist?.items.filter(item => item.type === 'song') as SongItem[] ?? []

  const filteredSongs = query.trim()
    ? serviceSongs.filter(s => s.label.toLowerCase().includes(query.toLowerCase()))
    : serviceSongs

  return (
    <div className="h-full flex" style={{ overflow: 'hidden' }}>

      {/* ── Left: search + list ─────────────────────────────────────────── */}
      <div
        className="flex flex-col"
        style={{ width: '360px', flexShrink: 0, borderRight: '1px solid #1a1a26', overflow: 'hidden' }}
      >
        {/* Search input */}
        <div style={{ padding: '12px 12px 8px', flexShrink: 0 }}>
          <input
            type="text"
            placeholder="Search songs…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full px-3 py-2 rounded text-sm"
            style={{
              background: '#0f0f1a',
              border: '1px solid #2a2a3e',
              color: '#d0d0e8',
              outline: 'none',
            }}
            onFocus={e => { (e.target as HTMLInputElement).style.borderColor = '#2563EB' }}
            onBlur={e =>  { (e.target as HTMLInputElement).style.borderColor = '#2a2a3e' }}
          />
        </div>

        {/* Source toggle label */}
        <div
          className="flex items-center gap-2 px-3 pb-2"
          style={{ flexShrink: 0 }}
        >
          <span
            className="text-[9px] uppercase tracking-widest"
            style={{ color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            In this service
          </span>
          <div style={{ flex: 1, height: '1px', background: '#1a1a26' }} />
        </div>

        {/* Song list */}
        <div className="flex-1 overflow-y-auto">
          {!playlist && (
            <div className="flex flex-col items-center justify-center h-full gap-2 px-4">
              <span style={{ fontSize: '24px', color: '#1e1e2e' }}>♪</span>
              <p style={{ fontSize: '11px', color: '#2e2e40', textAlign: 'center' }}>
                Open a playlist to see songs
              </p>
            </div>
          )}

          {playlist && serviceSongs.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-2 px-4">
              <span style={{ fontSize: '24px', color: '#1e1e2e' }}>♪</span>
              <p style={{ fontSize: '11px', color: '#2e2e40', textAlign: 'center' }}>
                No songs in this service order
              </p>
              <p style={{ fontSize: '10px', color: '#2a2a38', textAlign: 'center' }}>
                Add songs via the service order panel
              </p>
            </div>
          )}

          {filteredSongs.length > 0 && filteredSongs.map((song, i) => {
            // Find this song's index in the full playlist
            const idx = playlist!.items.findIndex(item => item.id === song.id)
            const isActive = idx === activeItemIndex

            return (
              <button
                key={song.id}
                onClick={() => idx >= 0 && setActiveItem(idx)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-all"
                style={{
                  borderLeft: `2px solid ${isActive ? 'rgba(147,51,234,0.7)' : 'transparent'}`,
                  background: isActive ? 'rgba(147,51,234,0.08)' : 'transparent',
                }}
                onMouseEnter={e => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.02)'
                }}
                onMouseLeave={e => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
                }}
              >
                {/* Index badge */}
                <span
                  style={{
                    fontSize: '9px',
                    color: '#2e2e42',
                    fontFamily: "'SF Mono', Menlo, monospace",
                    width: '20px',
                    textAlign: 'right',
                    flexShrink: 0,
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>

                {/* Song icon */}
                <span style={{ fontSize: '11px', color: '#9333ea', flexShrink: 0 }}>♪</span>

                {/* Song label */}
                <span
                  className="truncate flex-1"
                  style={{
                    fontSize: '13px',
                    color: isActive ? '#e0d0f0' : '#8080a0',
                    fontWeight: isActive ? 500 : 400,
                  }}
                >
                  {song.label}
                </span>

                {/* Slide count */}
                <span
                  style={{
                    fontSize: '9px',
                    color: '#2e2e42',
                    fontFamily: "'SF Mono', Menlo, monospace",
                    flexShrink: 0,
                  }}
                >
                  {song.slides.length}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Right: song library placeholder ────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: '#0d0d1a', border: '1px solid #1e1e2c' }}
        >
          <span style={{ fontSize: '28px', color: '#2a2a40' }}>♪</span>
        </div>
        <div className="text-center max-w-[200px]">
          <p className="font-medium mb-1" style={{ fontSize: '13px', color: '#3a3a52' }}>
            Song Library
          </p>
          <p style={{ fontSize: '11px', color: '#2a2a3a', lineHeight: 1.6 }}>
            Search and browse your full song library. Import from SongSelect, OpenLyrics, or create manually.
          </p>
          <div
            className="mt-4 px-3 py-1.5 rounded"
            style={{ background: '#0f0f1a', border: '1px solid #1e1e2c', display: 'inline-block' }}
          >
            <span
              style={{
                fontSize: '9px',
                color: '#2e2e40',
                fontFamily: "'SF Mono', Menlo, monospace",
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}
            >
              Coming in Sprint 3
            </span>
          </div>
        </div>
      </div>

    </div>
  )
}
