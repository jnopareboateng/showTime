import { useEffect } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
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

  // Fire output IPC whenever active slide changes
  useEffect(() => {
    if (!activeSlide) return
    setOutputState('live')
    setLiveSlide(activeSlide)
    window.api.output.showSlide({
      slideJson: JSON.stringify(activeSlide),
      transitionMs: activeSlide.transitionMs,
      role: 'live',
    }).catch(console.error)
  }, [activeItemIndex, activeSlideIndex, activeSlide, setOutputState, setLiveSlide])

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
