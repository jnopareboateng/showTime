import { useEffect, useRef } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import { useAppStore } from '../../stores/app-store'
import SlideThumbnail from './SlideThumbnail'

/**
 * Operator Preview — dual-monitor layout (ProPresenter style).
 */
export default function OperatorPreview(): JSX.Element {
  const activeSlide      = usePlaylistStore(s => s.activeSlide())
  const nextSlide        = usePlaylistStore(s => s.nextSlide())
  const activeItemIndex  = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const playlist         = usePlaylistStore(s => s.playlist)
  const liveSlide        = useDisplayStore(s => s.liveSlide)
  const setOutputState   = useDisplayStore(s => s.setOutputState)
  const setLiveSlide     = useDisplayStore(s => s.setLiveSlide)
  const mode             = useAppStore(s => s.mode)

  // Track the last slide+item we sent so we don't double-send on mode change
  const lastSentRef = useRef<string | null>(null)

  // Always update local preview state
  useEffect(() => {
    if (activeSlide) setLiveSlide(activeSlide)
  }, [activeItemIndex, activeSlideIndex, activeSlide, setLiveSlide])

  // Send to output when slide changes in LIVE mode
  useEffect(() => {
    if (!activeSlide || mode !== 'LIVE') return

    // Build a key for this specific slide position
    const key = `${activeItemIndex}:${activeSlideIndex}`
    // Skip if we already sent this exact slide (e.g. mode just changed but slide didn't)
    if (lastSentRef.current === key) return
    lastSentRef.current = key

    setOutputState('live')
    const item = usePlaylistStore.getState().activeItem()
    const next = usePlaylistStore.getState().nextSlide()
    window.api.output.showSlide({
      slideJson: JSON.stringify(activeSlide),
      transitionMs: activeSlide.transitionMs,
      role: 'live',
      slideIndex: activeSlideIndex,
      totalSlides: item?.slides.length ?? 0,
      itemLabel: item?.label ?? '',
      nextSlideJson: next ? JSON.stringify(next) : undefined,
      notes: activeSlide.notes ?? undefined,
    }).catch(console.error)
  }, [activeItemIndex, activeSlideIndex, activeSlide, setOutputState, mode])

  // Reset sent tracking when leaving LIVE
  useEffect(() => {
    if (mode !== 'LIVE') lastSentRef.current = null
  }, [mode])

  const activeItem = playlist?.items[activeItemIndex] ?? null
  const isLive = Boolean(liveSlide)

  return (
    <div className="flex items-start gap-6">

      {/* ── PROGRAM monitor (xl) ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        {/* Label row */}
        <div className="flex items-center gap-2 h-5">
          <div className={`w-2 h-2 rounded-full shrink-0 ${isLive ? 'bg-live live-dot-pulse' : 'bg-obs-800'}`} />
          <span className={`text-[10px] font-semibold tracking-[0.15em] uppercase font-system-mono ${isLive ? 'text-live' : 'text-obs-700'}`}>
            Live Output
          </span>
          {activeItem && (
            <span className="text-[10px] text-obs-500 truncate max-w-[220px]">
              {activeItem.label}
            </span>
          )}
        </div>

        {/* Monitor */}
        <div className={`monitor-frame ${isLive ? 'monitor-frame-live' : ''}`}>
          <SlideThumbnail
            slide={liveSlide}
            size="xl"
            label={liveSlide ? undefined : 'No slide selected'}
          />
        </div>

        {/* Position readout */}
        <div className="flex items-center gap-2 h-4">
          {activeItem ? (
            <>
              <span className="text-[9px] text-obs-700 font-system-mono">
                ITEM {String(activeItemIndex + 1).padStart(2, '0')}
              </span>
              <span className="text-obs-900 text-[9px]">·</span>
              <span className="text-[9px] text-obs-700 font-system-mono">
                SLIDE {String(activeSlideIndex + 1).padStart(2, '0')}
                {activeItem.slides.length > 0 && ` / ${activeItem.slides.length}`}
              </span>
            </>
          ) : (
            <span className="text-[9px] text-obs-800 font-system-mono">
              — —
            </span>
          )}
        </div>
      </div>

      {/* ── NEXT monitor (sm) ────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 mt-7">
        {/* Label */}
        <div className="flex items-center gap-2 h-5">
          <span className="text-[10px] font-semibold tracking-[0.15em] uppercase text-obs-700 font-system-mono">
            Preview (Next)
          </span>
        </div>

        {/* Monitor */}
        <div className="monitor-frame">
          <SlideThumbnail
            slide={nextSlide}
            size="sm"
            label={nextSlide ? undefined : 'End of show'}
          />
        </div>

        {/* Next readout */}
        <div className="h-4 flex items-center">
          <span className="text-[9px] text-obs-800 font-system-mono">
            {nextSlide ? 'UP NEXT' : 'END OF SHOW'}
          </span>
        </div>
      </div>

    </div>
  )
}
