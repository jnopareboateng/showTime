import { useState } from 'react'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import MediaLibrary from '../media-library/MediaLibrary'
import TransportBar from '../transport/TransportBar'
import ContentPanel from '../content-panel/ContentPanel'
import ResizeHandle from './ResizeHandle'

const LEFT_MIN = 272
const LEFT_MAX = 500
const LEFT_COLLAPSED = 48
const RIGHT_MIN = 250
const RIGHT_MAX = 420
const RIGHT_COLLAPSED = 48
const BOTTOM_MIN = 280
const BOTTOM_MAX = 800

function PaneToggle({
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
      className="h-full w-full flex items-center justify-center"
      title={collapsed ? `Show ${label}` : `Hide ${label}`}
      style={{
        background: 'linear-gradient(180deg, rgba(7,14,28,0.98) 0%, rgba(6,11,22,0.98) 100%)',
        color: '#88a0c6',
      }}
    >
      <span
        className="text-[10px] uppercase tracking-[0.24em]"
        style={{
          writingMode: side === 'left' ? 'vertical-rl' : 'vertical-lr',
          transform: side === 'left' ? 'rotate(180deg)' : undefined,
        }}
      >
        {collapsed ? `${label} Open` : `${label} Hide`}
      </span>
    </button>
  )
}

export default function PrepLayout(): JSX.Element {
  const [leftWidth, setLeftWidth] = useState(300)
  const [rightWidth, setRightWidth] = useState(290)
  const [bottomHeight, setBottomHeight] = useState(450)
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [rightCollapsed, setRightCollapsed] = useState(true)

  return (
    <div className="h-full flex flex-col" style={{ background: '#060912' }}>
      <div
        className="flex-shrink-0 min-h-[72px]"
        style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}
      >
        <TransportBar />
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{
            width: leftCollapsed ? LEFT_COLLAPSED : leftWidth,
            borderRight: '1px solid #10182f',
            background: '#0a1020',
          }}
        >
          {leftCollapsed ? (
            <PaneToggle
              side="left"
              label="Playlist"
              collapsed
              onClick={() => setLeftCollapsed(false)}
            />
          ) : (
            <PlaylistPanel />
          )}
        </div>

        {!leftCollapsed && (
          <ResizeHandle
            orientation="vertical"
            onDrag={delta => setLeftWidth(prev => Math.max(LEFT_MIN, Math.min(LEFT_MAX, prev + delta)))}
          />
        )}

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 min-h-0 overflow-hidden px-4 pt-4 pb-3" style={{ background: '#060912' }}>
            <OperatorPreview
              leftRailCollapsed={leftCollapsed}
              rightRailCollapsed={rightCollapsed}
              onToggleLeftRail={() => setLeftCollapsed(prev => !prev)}
              onToggleRightRail={() => setRightCollapsed(prev => !prev)}
            />
          </div>

          <ResizeHandle
            orientation="horizontal"
            onDrag={delta =>
              setBottomHeight(prev => Math.max(BOTTOM_MIN, Math.min(BOTTOM_MAX, prev - delta)))
            }
          />

          <div
            className="min-h-0"
            style={{
              height: bottomHeight,
              borderTop: '1px solid rgba(148,163,184,0.08)',
              background: '#050a12',
            }}
          >
            <ContentPanel />
          </div>
        </div>

        {!rightCollapsed && (
          <ResizeHandle
            orientation="vertical"
            onDrag={delta => setRightWidth(prev => Math.max(RIGHT_MIN, Math.min(RIGHT_MAX, prev - delta)))}
          />
        )}

        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{
            width: rightCollapsed ? RIGHT_COLLAPSED : rightWidth,
            borderLeft: '1px solid #10182f',
            background: '#0a1020',
          }}
        >
          {rightCollapsed ? (
            <PaneToggle
              side="right"
              label="Media"
              collapsed
              onClick={() => setRightCollapsed(false)}
            />
          ) : (
            <MediaLibrary />
          )}
        </div>
      </div>
    </div>
  )
}
