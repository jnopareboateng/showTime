import { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Undo2, FilePlus, FolderOpen, Save, Radio, Settings } from 'lucide-react'
import { useAppStore } from '../../stores/app-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import AudioPlayer from './AudioPlayer'
import CountdownTimer from '../slide-editor/CountdownTimer'


const DIVIDER = <div className="shrink-0 self-stretch w-px bg-obs-950 my-2" />

/** Shared button base — broadcast deck style */
const btnBase =
  'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-all duration-100 select-none shrink-0 min-h-btn'

export default function TransportBar(): JSX.Element {
  const mode = useAppStore(s => s.mode)
  const setMode = useAppStore(s => s.setMode)
  const advance = usePlaylistStore(s => s.advance)
  const previous = usePlaylistStore(s => s.previous)
  const setPlaylist = usePlaylistStore(s => s.setPlaylist)
  const setFilePath = usePlaylistStore(s => s.setFilePath)
  const markClean = usePlaylistStore(s => s.markClean)
  const playlist = usePlaylistStore(s => s.playlist)
  const filePath = usePlaylistStore(s => s.filePath)
  const outputState = useDisplayStore(s => s.outputState)
  const setOutput = useDisplayStore(s => s.setOutputState)
  const adHocScripture = useDisplayStore(s => s.adHocScripture)
  const setAdHocScripture = useDisplayStore(s => s.setAdHocScripture)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)

  const [countdown, setCountdown] = useState<number | null>(null)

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

  const handleReturnToPlaylist = async (): Promise<void> => {
    const state = usePlaylistStore.getState()
    const slide = state.activeSlide()
    const item = state.activeItem()
    const next = state.nextSlide()
    if (!slide) return
    setOutput('live')
    setLiveSlide(slide)
    setAdHocScripture(false)
    await window.api.output.showSlide({
      slideJson: JSON.stringify(slide),
      transitionMs: 300,
      role: 'live',
      slideIndex: state.activeSlideIndex,
      totalSlides: item?.slides.length ?? 0,
      itemLabel: item?.label ?? '',
      nextSlideJson: next ? JSON.stringify(next) : undefined,
      notes: slide.notes ?? undefined,
    })
  }

  const runOutputCommand = async (
    nextState: 'blackout' | 'white' | 'logo' | 'clear',
    command: () => Promise<boolean>,
  ): Promise<void> => {
    setOutput(nextState)
    try {
      await command()
    } catch (err) {
      console.warn(`[TransportBar] output ${nextState} failed`, err)
    }
  }

  const handleBlackout = (): void => { void runOutputCommand('blackout', () => window.api.output.blackout()) }
  const handleWhite = (): void => { void runOutputCommand('white', () => window.api.output.white()) }
  const handleLogo = (): void => { void runOutputCommand('logo', () => window.api.output.logo()) }
  const handleClear = (): void => { void runOutputCommand('clear', () => window.api.output.clear()) }

  // Go Live: start 3-second countdown, then open output + switch to LIVE
  const handleGoLive = useCallback(() => {
    if (countdown !== null) return // already counting
    setCountdown(3)
  }, [countdown])

  // Exit Live: close output window + switch to PREP
  const handleExitLive = useCallback(() => {
    setMode('PREP')
    setOutput('clear')
    void window.api.output.closeWindow()
  }, [setMode, setOutput])

  // Countdown tick
  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) {
      // Countdown finished — go live
      setCountdown(null)
      void (async () => {
        // openWindow waits until the output page is loaded (did-finish-load + 300ms)
        await window.api.output.openWindow()
        // Stability mode: do not auto-open stage window here.
        // Stage can be opened explicitly from dedicated controls later.
        setMode('LIVE')
        // Send current active slide to output
        const state = usePlaylistStore.getState()
        const slide = state.activeSlide()
        const item = state.activeItem()
        const next = state.nextSlide()
        if (slide) {
          setOutput('live')
          setLiveSlide(slide)
          await window.api.output.showSlide({
            slideJson: JSON.stringify(slide),
            transitionMs: 0, // no fade on initial send — show immediately
            role: 'live',
            slideIndex: state.activeSlideIndex,
            totalSlides: item?.slides.length ?? 0,
            itemLabel: item?.label ?? '',
            nextSlideJson: next ? JSON.stringify(next) : undefined,
            notes: slide.notes ?? undefined,
          })
        }
      })()
      return
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown, setMode, setOutput, setLiveSlide])

  const isLive = mode === 'LIVE'
  const isCounting = countdown !== null

  return (
    <>
      {/* ── Countdown overlay ─────────────────────────────────── */}
      {isCounting && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <div className="text-[120px] font-bold text-live tabular-nums leading-none drop-shadow-[0_0_40px_rgba(16,185,129,0.5)]">
              {countdown}
            </div>
            <p className="text-obs-100 text-lg font-semibold tracking-wide">Going Live…</p>
            <button
              onClick={() => setCountdown(null)}
              className="text-sm text-obs-600 hover:text-obs-100 transition-colors mt-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2.5 px-4 py-2 shrink-0 bg-ui-toolbar border-b border-ui-border min-h-[48px]">
        {/* ── File ops ─────────────────────────────────────── */}
        <div className="flex items-center gap-1.5">
          <button onClick={handleNew} className={`${btnBase} btn-neutral`} title="New playlist (Ctrl+N)">
            <FilePlus size={13} /> New
          </button>
          <button onClick={handleOpen} className={`${btnBase} btn-neutral`} title="Open playlist (Ctrl+O)">
            <FolderOpen size={13} /> Open
          </button>
          <button onClick={() => void handleSave()} className={`${btnBase} btn-neutral`} title="Save playlist (Ctrl+S)">
            <Save size={13} /> Save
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
            <ChevronLeft size={14} className="opacity-50" />
            <span>Prev</span>
          </button>
          <button
            onClick={() => { clearAdHoc(); advance() }}
            className={`${btnBase} btn-next font-system-mono`}
            title="Next slide (Space / Enter)"
          >
            <span>Next</span>
            <ChevronRight size={14} className="opacity-60" />
          </button>
        </div>

        {DIVIDER}
        <div className="flex items-center gap-1.5">
          <button onClick={handleBlackout} className={`${btnBase} btn-blackout ${outputState === 'blackout' ? 'active' : ''}`} title="Blackout (B)">Blackout</button>
          <button onClick={handleWhite} className={`${btnBase} btn-white-out ${outputState === 'white' ? 'active' : ''}`} title="White (W)">White</button>
          <button onClick={handleLogo} className={`${btnBase} btn-logo ${outputState === 'logo' ? 'active' : ''}`} title="Logo (L)">Logo</button>
          <button onClick={handleClear} className={`${btnBase} btn-clear ${outputState === 'clear' ? 'active' : ''}`} title="Clear output (Esc)">Clear</button>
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
              <Undo2 size={13} /> Return to Playlist
            </button>
          </>
        )}

        {/* ── Audio player (visible only when active song has a backing track) ── */}
        <AudioPlayer />

        {/* ── Countdown timer ── */}
        <CountdownTimer />

        {/* ── Spacer ─────────────────────────────────────────── */}
        <div className="flex-1" />

        {/* ── Settings ─────────────────────────────────────── */}
        <button
          onClick={() => useAppStore.getState().openSettings()}
          className={`${btnBase} btn-neutral`}
          title="Settings"
        >
          <Settings size={13} />
        </button>

        {/* ── Go Live / Exit Live ─────────────────────────────── */}
        <button
          onClick={isLive ? handleExitLive : handleGoLive}
          className={`${btnBase} font-semibold px-4 ${isLive ? 'btn-exit-live live-pulse' : 'btn-go-live'}`}
          title={isLive ? 'Stop live output and return to Prep' : 'Start 3-second countdown then go live'}
          disabled={isCounting}
        >
          <Radio size={14} />
          {isLive ? 'Exit Live' : 'Go Live'}
        </button>
      </div>
    </>
  )
}

