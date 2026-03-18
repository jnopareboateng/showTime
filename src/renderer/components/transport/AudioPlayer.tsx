import { useEffect, useRef, useState } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import type { SongItem } from '@shared/types'

/**
 * AudioPlayer — invisible component mounted once in the operator layout.
 *
 * Watches the active playlist item. When it becomes a SongItem with an
 * audioAssetId, resolves the file:// path via IPC and starts playback.
 * Stops automatically when the item changes or the song has no track linked.
 */
export default function AudioPlayer(): JSX.Element {
  const audioRef    = useRef<HTMLAudioElement>(null)
  const [src, setSrc]             = useState<string | null>(null)
  const [playing, setPlaying]     = useState(false)
  const [duration, setDuration]   = useState(0)
  const [currentTime, setCurrentTime] = useState(0)

  // Stable song ID to use as dependency
  const activeSongId = usePlaylistStore(s => {
    const item = s.activeItem()
    return item?.type === 'song' ? (item as SongItem).songId : null
  })

  // Resolve audio source when active song changes
  useEffect(() => {
    if (!activeSongId) { setSrc(null); return }

    let cancelled = false
    window.api.songs.get(activeSongId).then(song => {
      if (cancelled) return
      if (!song?.audioAssetId) { setSrc(null); return }
      return window.api.media.resolvePath(song.audioAssetId)
    }).then(path => {
      if (!cancelled) setSrc(path ?? null)
    }).catch(() => { if (!cancelled) setSrc(null) })

    return () => { cancelled = true }
  }, [activeSongId])

  // Play/stop when src changes
  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    if (src) {
      el.src = src
      el.currentTime = 0
      el.play().catch(err => console.warn('[AudioPlayer] play failed', err))
    } else {
      el.pause()
      el.src = ''
      setPlaying(false)
      setCurrentTime(0)
      setDuration(0)
    }
  }, [src])

  const togglePlay = (): void => {
    const el = audioRef.current
    if (!el) return
    if (el.paused) { void el.play() } else { el.pause() }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const el = audioRef.current
    if (!el) return
    el.currentTime = Number(e.target.value)
  }

  const fmt = (s: number): string => {
    if (!isFinite(s) || isNaN(s)) return '--:--'
    const m = Math.floor(s / 60)
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  }

  // Always render the <audio> element so the ref is stable.
  // Hide the controls when there is no backing track.
  return (
    <>
      <audio
        ref={audioRef}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
      />

      {src && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '0 12px',
            height: '100%',
            borderLeft: '1px solid #1a1a26',
          }}
        >
          {/* Play / pause */}
          <button
            onClick={togglePlay}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#10B981', fontSize: '13px', flexShrink: 0, padding: 0,
            }}
            title={playing ? 'Pause backing track' : 'Play backing track'}
          >
            {playing ? '⏸' : '▶'}
          </button>

          {/* Time */}
          <span style={{ fontSize: '9px', color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace", flexShrink: 0 }}>
            {fmt(currentTime)}
          </span>

          {/* Seek bar */}
          <input
            type="range"
            min={0}
            max={isFinite(duration) && duration > 0 ? duration : 1}
            step={0.5}
            value={currentTime}
            onChange={handleSeek}
            style={{ width: '80px', accentColor: '#10B981', cursor: 'pointer' }}
          />

          <span style={{ fontSize: '9px', color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace", flexShrink: 0 }}>
            {fmt(duration)}
          </span>

          <span style={{ fontSize: '9px', color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}>♫</span>
        </div>
      )}
    </>
  )
}
