import { useEffect } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import SlideThumbnail from './SlideThumbnail'

function SurfaceLabel({
  title,
  detail,
  active,
}: {
  title: string
  detail: string
  active?: boolean
}): JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-2 h-2 rounded-full ${active ? 'live-dot-pulse' : ''}`}
        style={{ background: active ? '#10b981' : '#425474' }}
      />
      <div>
        <p className="text-[11px] uppercase tracking-[0.26em]" style={{ color: '#7f96be' }}>
          {title}
        </p>
        <p className="mt-1 text-[11px]" style={{ color: '#6b83a8' }}>
          {detail}
        </p>
      </div>
    </div>
  )
}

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
      className="h-9 px-3 rounded-xl text-[11px] uppercase tracking-[0.18em]"
      style={{
        background: collapsed ? 'rgba(22, 48, 96, 0.94)' : 'rgba(10, 18, 33, 0.92)',
        border: collapsed
          ? '1px solid rgba(84, 129, 209, 0.46)'
          : '1px solid rgba(56, 79, 116, 0.34)',
        color: collapsed ? '#eff4ff' : '#7e97be',
      }}
      title={`${collapsed ? 'Show' : 'Hide'} ${label}`}
    >
      {side === 'left' ? (collapsed ? 'Show playlist' : 'Hide playlist') : collapsed ? 'Show media' : 'Hide media'}
    </button>
  )
}

function StatRow({
  label,
  value,
}: {
  label: string
  value: string
}): JSX.Element {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[10px] uppercase tracking-[0.24em]" style={{ color: '#5f7396' }}>
        {label}
      </span>
      <span className="text-[12px]" style={{ color: '#dbe8ff' }}>
        {value}
      </span>
    </div>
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
  const activeSlide = usePlaylistStore(s => s.activeSlide())
  const nextSlide = usePlaylistStore(s => s.nextSlide())
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const playlist = usePlaylistStore(s => s.playlist)
  const liveSlide = useDisplayStore(s => s.liveSlide)
  const outputState = useDisplayStore(s => s.outputState)
  const setOutputState = useDisplayStore(s => s.setOutputState)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)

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
  const activeItemCount = activeItem?.slides.length ?? 0
  const queuedLabel = activeItem?.label ?? 'No service item selected'
  const nextLabel = nextSlide ? 'Queued' : 'End of show'
  const liveLabel = liveSlide ? 'Live output ready' : 'No slide selected'

  return (
    <section className="h-full flex flex-col min-h-0">
      <div className="flex items-center justify-between gap-4 pb-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: '#6d84ab' }}>
            Output Console
          </p>
          <p className="mt-2 text-[15px] font-semibold" style={{ color: '#edf5ff' }}>
            Keep live and next visible while you build below.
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
        className="grid gap-4 flex-1 min-h-0"
        style={{ gridTemplateColumns: 'minmax(0, 1.72fr) minmax(280px, 0.58fr)' }}
      >
        <div
          className="rounded-[20px] p-4 flex flex-col min-h-0"
          style={{
            background: 'linear-gradient(180deg, rgba(8,16,31,0.96) 0%, rgba(6,11,22,0.98) 100%)',
            border: '1px solid rgba(57, 82, 121, 0.28)',
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <SurfaceLabel title="Live Output" detail={liveLabel} active={Boolean(liveSlide)} />
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.24em]" style={{ color: '#5f7396' }}>
                Output State
              </p>
              <p className="mt-1 text-[12px]" style={{ color: '#dbe8ff' }}>
                {outputState.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0 mt-4">
            <div className={`monitor-frame ${liveSlide ? 'monitor-frame-live' : 'monitor-frame-idle'}`}>
              <SlideThumbnail slide={liveSlide} size="lg" label={liveSlide ? undefined : 'No slide selected'} />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-4">
            <span className="text-[11px] truncate" style={{ color: '#7f98bf' }}>
              {queuedLabel}
            </span>
            <span className="text-[11px] whitespace-nowrap" style={{ color: '#5f7396' }}>
              {activeItem ? `Slide ${String(activeSlideIndex + 1).padStart(2, '0')}` : '--'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 min-h-0">
          <div
            className="rounded-[20px] p-4"
            style={{
              background: 'linear-gradient(180deg, rgba(8,16,31,0.96) 0%, rgba(6,11,22,0.98) 100%)',
              border: '1px solid rgba(57, 82, 121, 0.26)',
            }}
          >
            <SurfaceLabel title="Preview (Next)" detail={nextLabel} />
            <div className="mt-4 flex justify-start">
              <div className="monitor-frame">
                <SlideThumbnail slide={nextSlide} size="md" label={nextSlide ? undefined : 'End of show'} />
              </div>
            </div>
            <p className="mt-3 text-[11px] truncate" style={{ color: '#6f87ac' }}>
              {nextSlide ? 'Next slide is armed for output.' : 'No queued slide after the current position.'}
            </p>
          </div>

          <div
            className="rounded-[20px] p-4 flex-1"
            style={{
              background: 'linear-gradient(180deg, rgba(8,16,31,0.96) 0%, rgba(6,11,22,0.98) 100%)',
              border: '1px solid rgba(57, 82, 121, 0.22)',
            }}
          >
            <p className="text-[11px] uppercase tracking-[0.26em]" style={{ color: '#7f96be' }}>
              Status
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <StatRow label="Position" value={activeItem ? `${activeItemIndex + 1}` : '--'} />
              <StatRow
                label="Current"
                value={
                  activeItem ? `${String(activeSlideIndex + 1).padStart(2, '0')} / ${String(activeItemCount).padStart(2, '0')}` : '-- / --'
                }
              />
              <StatRow label="Up Next" value={nextLabel} />
            </div>

            <div
              className="mt-5 rounded-2xl px-4 py-3"
              style={{
                background: 'rgba(7, 14, 27, 0.72)',
                border: '1px solid rgba(49, 72, 108, 0.22)',
              }}
            >
              <p className="text-[10px] uppercase tracking-[0.24em]" style={{ color: '#5f7396' }}>
                Active Item
              </p>
              <p className="mt-2 text-[16px] font-semibold leading-tight" style={{ color: '#edf5ff' }}>
                {activeItem?.label ?? 'Waiting for selection'}
              </p>
              <p className="mt-2 text-[12px] leading-5" style={{ color: '#7f98bf' }}>
                {activeItem
                  ? 'The selected item is ready to advance from the playlist and lower workbench.'
                  : 'Open a service and choose an item to begin the operator flow.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
