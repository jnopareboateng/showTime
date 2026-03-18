import { useAppStore } from '../../stores/app-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import AudioPlayer from './AudioPlayer'
import { applyOperatorUiPreset } from '../../utils/theme-ui'


const DIVIDER = (
  <div
    className="flex-shrink-0 self-stretch"
    style={{ width: '1px', background: '#1e1e2c', margin: '8px 0' }}
  />
)

/** Shared button base — broadcast deck style */
const btnBase =
  'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-all duration-100 select-none flex-shrink-0 min-h-btn'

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
  const neutralBg = 'var(--ui-btn-bg)'
  const neutralBorder = 'var(--ui-btn-border)'
  const neutralText = 'var(--ui-btn-text)'
  const neutralHoverBg = 'var(--ui-btn-hover-bg)'
  const neutralHoverText = 'var(--ui-btn-hover-text)'

  return (
    <div
      className="flex items-center gap-2.5 px-4 py-2 flex-shrink-0"
      style={{
        background: 'var(--ui-toolbar)',
        borderBottom: '1px solid var(--ui-border)',
        minHeight: '48px',
      }}
    >
      {/* ── File ops ─────────────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={handleNew}
          className={btnBase}
          style={{
            background: neutralBg,
            border: `1px solid ${neutralBorder}`,
            color: neutralText,
          }}
          title="New playlist (Ctrl+N)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralHoverBg; (e.currentTarget as HTMLButtonElement).style.color = neutralHoverText }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralBg; (e.currentTarget as HTMLButtonElement).style.color = neutralText }}
        >
          New
        </button>
        <button
          onClick={handleOpen}
          className={btnBase}
          style={{
            background: neutralBg,
            border: `1px solid ${neutralBorder}`,
            color: neutralText,
          }}
          title="Open playlist (Ctrl+O)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralHoverBg; (e.currentTarget as HTMLButtonElement).style.color = neutralHoverText }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralBg; (e.currentTarget as HTMLButtonElement).style.color = neutralText }}
        >
          Open
        </button>
        <button
          onClick={() => void handleSave()}
          className={btnBase}
          style={{
            background: neutralBg,
            border: `1px solid ${neutralBorder}`,
            color: neutralText,
          }}
          title="Save playlist (Ctrl+S)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralHoverBg; (e.currentTarget as HTMLButtonElement).style.color = neutralHoverText }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralBg; (e.currentTarget as HTMLButtonElement).style.color = neutralText }}
        >
          Save
        </button>
      </div>

      {DIVIDER}

      {/* ── Transport ─────────────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => { clearAdHoc(); previous() }}
          className={btnBase}
          style={{
            background: neutralBg,
            border: `1px solid ${neutralBorder}`,
            color: neutralText,
            fontFamily: "'SF Mono', Menlo, monospace",
          }}
          title="Previous slide (Backspace)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralHoverBg; (e.currentTarget as HTMLButtonElement).style.color = neutralHoverText }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralBg; (e.currentTarget as HTMLButtonElement).style.color = neutralText }}
        >
          <span style={{ opacity: 0.5, fontSize: '10px' }}>◄</span>
          <span>Prev</span>
        </button>
        <button
          onClick={() => { clearAdHoc(); advance() }}
          className={btnBase}
          style={{
            background: '#1a3a7a',
            border: '1px solid #2563EB',
            color: '#ffffff',
            fontFamily: "'SF Mono', Menlo, monospace",
            boxShadow: '0 0 8px rgba(37,99,235,0.2)',
          }}
          title="Next slide (Space / Enter)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#2563EB'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 12px rgba(37,99,235,0.4)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = '#1a3a7a'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 8px rgba(37,99,235,0.2)' }}
        >
          <span>Next</span>
          <span style={{ opacity: 0.6, fontSize: '10px' }}>►</span>
        </button>
      </div>

      {DIVIDER}

      {/* ── Output controls ───────────────────────────────── */}
      <div className="flex items-center gap-1.5">
        {/* Blackout */}
        <button
          onClick={handleBlackout}
          className={btnBase}
          style={{
            background: outputState === 'blackout' ? '#111' : '#0d0d0d',
            border: `1px solid ${outputState === 'blackout' ? '#555' : '#2a2a2a'}`,
            color: outputState === 'blackout' ? '#e0e0e0' : '#666',
          }}
          title="Blackout (B)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#555'; (e.currentTarget as HTMLButtonElement).style.color = '#ccc' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = outputState === 'blackout' ? '#555' : '#2a2a2a'; (e.currentTarget as HTMLButtonElement).style.color = outputState === 'blackout' ? '#e0e0e0' : '#666' }}
        >
          Blackout
        </button>

        {/* White */}
        <button
          onClick={handleWhite}
          className={btnBase}
          style={{
            background: outputState === 'white' ? '#fff' : 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            color: outputState === 'white' ? '#111' : 'rgba(255,255,255,0.45)',
          }}
          title="White (W)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.15)'; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.8)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = outputState === 'white' ? '#fff' : 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLButtonElement).style.color = outputState === 'white' ? '#111' : 'rgba(255,255,255,0.45)' }}
        >
          White
        </button>

        {/* Logo */}
        <button
          onClick={handleLogo}
          className={btnBase}
          style={{
            background: outputState === 'logo' ? 'rgba(245,158,11,0.15)' : '#18182a',
            border: `1px solid ${outputState === 'logo' ? '#F59E0B' : neutralBorder}`,
            color: outputState === 'logo' ? '#F59E0B' : neutralText,
          }}
          title="Logo (L)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#F59E0B'; (e.currentTarget as HTMLButtonElement).style.color = '#F59E0B' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = outputState === 'logo' ? '#F59E0B' : neutralBorder; (e.currentTarget as HTMLButtonElement).style.color = outputState === 'logo' ? '#F59E0B' : neutralText }}
        >
          Logo
        </button>

        {/* Clear */}
        <button
          onClick={handleClear}
          className={btnBase}
          style={{
            background: outputState === 'clear' ? 'rgba(239,68,68,0.12)' : '#18182a',
            border: `1px solid ${outputState === 'clear' ? '#EF4444' : neutralBorder}`,
            color: outputState === 'clear' ? '#EF4444' : neutralText,
          }}
          title="Clear output (Esc)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#EF4444'; (e.currentTarget as HTMLButtonElement).style.color = '#EF4444' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = outputState === 'clear' ? '#EF4444' : neutralBorder; (e.currentTarget as HTMLButtonElement).style.color = outputState === 'clear' ? '#EF4444' : neutralText }}
        >
          Clear
        </button>
        <button
          onClick={() => void handleFullscreen()}
          className={btnBase}
          style={{
            background: neutralBg,
            border: `1px solid ${neutralBorder}`,
            color: neutralText,
          }}
          title="Toggle output fullscreen (F11)"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralHoverBg; (e.currentTarget as HTMLButtonElement).style.color = neutralHoverText }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = neutralBg; (e.currentTarget as HTMLButtonElement).style.color = neutralText }}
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
            className={btnBase}
            style={{
              background: 'rgba(245,158,11,0.12)',
              border: '1px solid rgba(245,158,11,0.5)',
              color: '#F59E0B',
              animation: 'livePulse 2s ease-in-out infinite',
            }}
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
        className={`${btnBase} font-semibold`}
        style={
          isLive
            ? {
                background: '#10B981',
                border: '1px solid #10B981',
                color: '#fff',
                boxShadow: '0 0 12px rgba(16,185,129,0.3)',
                animation: 'livePulse 2s ease-in-out infinite',
                paddingLeft: '16px',
                paddingRight: '16px',
              }
            : {
                background: 'transparent',
                border: '1px solid rgba(16,185,129,0.4)',
                color: '#10B981',
                paddingLeft: '16px',
                paddingRight: '16px',
              }
        }
        title="Toggle Prep / Live mode (Ctrl+Shift+P)"
        onMouseEnter={e => {
          if (!isLive) {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(16,185,129,0.1)'
          }
        }}
        onMouseLeave={e => {
          if (!isLive) {
            (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
          }
        }}
      >
        {isLive ? (
          'Exit Live'
        ) : (
          'Go Live'
        )}
      </button>
    </div>
  )
}
