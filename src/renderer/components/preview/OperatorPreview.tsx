import { useEffect, useState, useRef } from 'react'
import { useAppStore } from '../../stores/app-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import SlideThumbnail from './SlideThumbnail'
import ResizeHandle from '../layout/ResizeHandle'

function RailButton({
  side,
  label,
  collapsed,
  onClick,
}: {
  side: 'left' | 'right'
  label: string
  collapsed: boolean
  onClick: () => void
}): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-9 px-4 rounded-lg text-[11px] font-bold uppercase tracking-widest transition-all ${
        collapsed 
          ? 'bg-blue-600/10 text-blue-400 border border-blue-500/30 shadow-[0_0_15px_-3px_rgba(59,130,246,0.2)]' 
          : 'bg-slate-900/50 text-slate-500 border border-slate-800'
      }`}
      title={`${collapsed ? 'Show' : 'Hide'} ${label}`}
    >
      {side === 'left' ? (collapsed ? 'Playlist' : 'Hide') : collapsed ? 'Media' : 'Hide'}
    </button>
  )
}

export default function OperatorPreview({
  leftRailCollapsed,
  rightRailCollapsed,
  onToggleLeftRail,
  onToggleRightRail,
}: {
  leftRailCollapsed?: boolean
  rightRailCollapsed?: boolean
  onToggleLeftRail?: () => void
  onToggleRightRail?: () => void
}): JSX.Element {
  const mode = useAppStore(s => s.mode)
  const activeSlide = usePlaylistStore(s => s.activeSlide())
  const nextSlide = usePlaylistStore(s => s.nextSlide())
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const liveSlide = useDisplayStore(s => s.liveSlide)
  const setOutputState = useDisplayStore(s => s.setOutputState)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)

  const [leftWidth, setLeftWidth] = useState(50)
  const containerRef = useRef<HTMLDivElement>(null)
  const isLiveMode = mode === 'LIVE'
  const outputLabel = isLiveMode ? 'Live Output' : 'Program Preview'
  const outputStatusLabel = liveSlide ? (isLiveMode ? 'Live' : 'Prepared') : (isLiveMode ? 'Stopped' : 'Idle')
  const outputStatusTone = liveSlide
    ? (isLiveMode ? 'text-emerald-400' : 'text-blue-400')
    : 'text-slate-500'
  const outputDotTone = liveSlide
    ? (isLiveMode ? 'live-dot-pulse bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.35)]')
    : 'bg-slate-700'
  const outputFrameTone = liveSlide
    ? (isLiveMode ? 'monitor-frame-live' : 'border-blue-500/60 ring-4 ring-blue-500/10')
    : 'border-slate-800'

  useEffect(() => {
    if (!activeSlide) return
    setLiveSlide(activeSlide)
    if (!isLiveMode) return
    setOutputState('live')
    window.api.output.showSlide({
      slideJson: JSON.stringify(activeSlide),
      transitionMs: activeSlide.transitionMs,
      role: 'live',
    }).catch(console.error)
  }, [activeItemIndex, activeSlideIndex, activeSlide, isLiveMode, setOutputState, setLiveSlide])

  return (
    <section className="h-full flex flex-col min-h-0">
      <div className="flex items-end justify-between gap-4 pb-2">
        <div>
          <p className="text-[13px] font-semibold tracking-wide" style={{ color: '#edf5ff' }}>
            Output Console
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onToggleLeftRail && (
            <RailButton
              side="left"
              label="Playlist"
              collapsed={Boolean(leftRailCollapsed)}
              onClick={onToggleLeftRail}
            />
          )}
          {onToggleRightRail && (
            <RailButton
              side="right"
              label="Media"
              collapsed={Boolean(rightRailCollapsed)}
              onClick={onToggleRightRail}
            />
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 flex min-h-0 mt-3 relative"
      >
        <div style={{ flex: `0 0 ${leftWidth}%` }} className="flex flex-col min-h-0 pr-4">
          <div className="flex-1 min-h-0 relative flex flex-col justify-center items-center opacity-90 transition-opacity hover:opacity-100">
            <div className="w-full text-left text-[11px] text-slate-500 font-black uppercase tracking-[0.2em] mb-3">Wait / Preview</div>
            <div 
              className="w-full monitor-frame border border-slate-800 aspect-video max-h-full max-w-full"
            >
              <SlideThumbnail slide={nextSlide} size="stage" label={nextSlide ? undefined : 'No items queued'} />
            </div>
            <div className={`w-full text-left text-[11px] mt-3 font-bold uppercase tracking-widest transition-colors ${nextSlide ? 'text-blue-400' : 'text-slate-600'}`}>
               {nextSlide ? 'Queued Ready' : 'End of show'}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center items-center z-10" style={{ margin: '0 -5px' }}>
          <ResizeHandle
            orientation="vertical"
            onDrag={(delta) => {
              if (!containerRef.current) return
              const total = containerRef.current.clientWidth
              const pct = (delta / total) * 100
              setLeftWidth(prev => Math.min(Math.max(prev + pct, 20), 80))
            }}
          />
        </div>

        <div className="flex-1 flex flex-col min-h-0 pl-4">
          <div className="flex-1 min-h-0 relative flex flex-col justify-center items-center">
            <div className="w-full text-left text-[11px] text-slate-500 font-black uppercase tracking-[0.2em] mb-3 flex items-center justify-between">
              <span>{outputLabel}</span>
              <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-[#030712] border border-[#1e293b]">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${outputDotTone}`}
                />
                <span className={`text-[10px] uppercase tracking-widest font-black ${outputStatusTone}`}>
                   {outputStatusLabel}
                </span>
              </div>
            </div>
            <div
              className={`w-full monitor-frame border-2 ${outputFrameTone} aspect-video max-w-full max-h-full transition-all duration-300`}
            >
              <SlideThumbnail slide={liveSlide} size="stage" label={liveSlide ? undefined : 'Output Idle'} />
            </div>
            <div className="w-full text-[11px] mt-3 invisible">Placeholder</div>
          </div>
        </div>
      </div>
    </section>
  )
}
