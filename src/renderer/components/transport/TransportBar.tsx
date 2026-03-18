import { useAppStore } from '../../stores/app-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import AudioPlayer from './AudioPlayer'
import { applyOperatorUiPreset } from '../../utils/theme-ui'

const DIVIDER = <div className="shrink-0 self-stretch w-px bg-obs-950 my-2" />

/** Shared button base — broadcast deck style */
const btnBase =
  'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-all duration-100 select-none shrink-0 min-h-btn'

export default function TransportBar(): JSX.Element {
  const mode             = useAppStore(s => s.mode)
  const toggleMode       = useAppStore(s => s.toggleMode)
  const advance          = usePlaylistStore(s => s.advance)
  const previous         = usePlaylistStore(s => s.previous)
  const setPlaylist      = usePlaylistStore(s => s.setPlaylist)
  const setFilePath      = usePlaylistStore(s => s.setFilePath)
  const markClean        = usePlaylistStore(s => s.markClean)
  const playlist         = usePlaylistStore(s => s.playlist)
  const filePath         = usePlaylistStore(s => s.filePath)
  const outputState      = useDisplayStore(s => s.outputState)
  const setOutput        = useDisplayStore(s => s.setOutputState)
  const adHocScripture   = useDisplayStore(s => s.adHocScripture)
  const setAdHocScripture = useDisplayStore(s => s.setAdHocScripture)
  const setLiveSlide     = useDisplayStore(s => s.setLiveSlide)

  const clearAdHoc = (): void => { if (adHocScripture) setAdHocScripture(false) }

  const handleNew = async (): Promise<void> => {
    const p = await window.api.playlist.new()
    setPlaylist(p)
  }

  const handleOpen = async (): Promise<void> => {
    const p = await window.api.playlist.open()
    if (p) setPlaylist(p)
  }

  const handleSave = async (): Promise<void> => {
    if (!playlist) return
    const path = await window.api.playlist.save(playlist, filePath ?? undefined)
    if (!path) return
    setFilePath(path)
    markClean()
  }

  const handleBlackout = async (): Promise<void> => {
    applyOperatorUiPreset('blackout')
    setOutput('blackout')
  }
  const handleWhite = async (): Promise<void> => {
    applyOperatorUiPreset('white')
    setOutput('white')
  }
  const handleLogo = async (): Promise<void> => {
    applyOperatorUiPreset('logo')
    setOutput('logo')
  }
  const handleClear = async (): Promise<void> => {
    setOutput('clear')
  }
  const handleFullscreen = async (): Promise<void> => {
    await window.api.output.toggleFullscreen()
  }

  const handleReturnToPlaylist = async (): Promise<void> => {
    const slide = usePlaylistStore.getState().activeSlide()
    if (!slide) return
    setOutput('live')
    setLiveSlide(slide)
    setAdHocScripture(false)
    await window.api.output.showSlide({ slideJson: JSON.stringify(slide), transitionMs: 300, role: 'live' })
  }

  const isLive = mode === 'LIVE'

  return (
    <div className="flex items-center gap-2.5 px-4 py-2 shrink-0 bg-ui-toolbar border-b border-ui-border min-h-[48px]">
      {/* ── File ops ─────────────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        <button onClick={handleNew} className={`${btnBase} btn-neutral`} title="New playlist (Ctrl+N)">
          New
        </button>
        <button onClick={handleOpen} className={`${btnBase} btn-neutral`} title="Open playlist (Ctrl+O)">
          Open
        </button>
        <button onClick={() => void handleSave()} className={`${btnBase} btn-neutral`} title="Save playlist (Ctrl+S)">
          Save
        </button>
      </div>

      {DIVIDER}

      {/* ── Transport ─────────────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => { clearAdHoc(); previous() }}
          className={`${btnBase} btn-neutral font-system-mono`}
          title="Previous slide (Backspace)"
        >
          <span className="opacity-50 text-[10px]">◄</span>
          <span>Prev</span>
        </button>
        <button
          onClick={() => { clearAdHoc(); advance() }}
          className={`${btnBase} btn-next font-system-mono`}
          title="Next slide (Space / Enter)"
        >
          <span>Next</span>
          <span className="opacity-60 text-[10px]">►</span>
        </button>
      </div>

      {DIVIDER}

      {/* ── Output controls ───────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={handleBlackout}
          className={`${btnBase} btn-blackout ${outputState === 'blackout' ? 'active' : ''}`}
          title="Blackout (B)"
        >
          Blackout
        </button>

        <button
          onClick={handleWhite}
          className={`${btnBase} btn-white-out ${outputState === 'white' ? 'active' : ''}`}
          title="White (W)"
        >
          White
        </button>

        <button
          onClick={handleLogo}
          className={`${btnBase} btn-logo ${outputState === 'logo' ? 'active' : ''}`}
          title="Logo (L)"
        >
          Logo
        </button>

        <button
          onClick={handleClear}
          className={`${btnBase} btn-clear ${outputState === 'clear' ? 'active' : ''}`}
          title="Clear output (Esc)"
        >
          Clear
        </button>

        <button
          onClick={() => void handleFullscreen()}
          className={`${btnBase} btn-neutral`}
          title="Toggle output fullscreen (F11)"
        >
          Fullscreen
        </button>
      </div>

      {/* ── Ad-hoc scripture indicator ────────────────────── */}
      {adHocScripture && playlist && (
        <>
          {DIVIDER}
          <button
            onClick={() => void handleReturnToPlaylist()}
            className={`${btnBase} btn-return live-pulse`}
            title="Scripture sent ad-hoc — click to return output to current playlist slide"
          >
            ↩ Return to Playlist
          </button>
        </>
      )}

      {/* ── Audio player (visible only when active song has a backing track) ── */}
      <AudioPlayer />

      {/* ── Spacer ─────────────────────────────────────────── */}
      <div className="flex-1" />

      {/* ── Mode toggle ───────────────────────────────────── */}
      <button
        onClick={toggleMode}
        className={`${btnBase} font-semibold px-4 ${isLive ? 'btn-exit-live live-pulse' : 'btn-go-live'}`}
        title="Toggle Prep / Live mode (Ctrl+Shift+P)"
      >
        {isLive ? 'Exit Live' : 'Go Live'}
      </button>
    </div>
  )
}
