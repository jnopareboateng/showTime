import { useState } from 'react'
import { useDisplayStore } from '../../stores/display-store'
import TransportBar from '../transport/TransportBar'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import ContentPanel from '../content-panel/ContentPanel'
import ResizeHandle from './ResizeHandle'

const LEFT_MIN = 220
const LEFT_MAX = 420
const BOTTOM_MIN = 220
const BOTTOM_MAX = 520

export default function LiveLayout(): JSX.Element {
  const outputState = useDisplayStore(s => s.outputState)
  const [leftWidth, setLeftWidth] = useState(260)
  const [bottomHeight, setBottomHeight] = useState(280)

  const STATE_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
    live: { label: 'LIVE', color: '#10B981', dot: 'bg-live live-dot-pulse' },
    blackout: { label: 'BLACKOUT', color: '#9ca3af', dot: 'bg-gray-500' },
    white: { label: 'WHITE', color: '#e5e7eb', dot: 'bg-gray-200' },
    logo: { label: 'LOGO', color: '#f59e0b', dot: 'bg-preview' },
    clear: { label: 'CLEAR', color: '#6b7280', dot: 'bg-gray-600' },
  }

  const cfg = STATE_CONFIG[outputState] ?? STATE_CONFIG.live

  return (
    <div className="h-full flex flex-col" style={{ background: '#070a14' }}>
      <div className="flex-shrink-0 flex items-stretch" style={{ borderBottom: '1px solid #10182f' }}>
        <div
          className="flex items-center gap-2 flex-shrink-0 px-4"
          style={{ borderRight: '1px solid #10182f', background: '#080f1f', minWidth: '112px' }}
        >
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
          <span className="text-[10px] font-semibold tracking-[0.2em]" style={{ color: cfg.color }}>
            {cfg.label}
          </span>
        </div>
        <div className="flex-1">
          <TransportBar />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{ width: leftWidth, borderRight: '1px solid #10182f', background: '#0b1020' }}
        >
          <PlaylistPanel compact />
        </div>

        <ResizeHandle
          orientation="vertical"
          onDrag={delta => setLeftWidth(prev => Math.max(LEFT_MIN, Math.min(LEFT_MAX, prev + delta)))}
        />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div
            className="flex-1 flex items-center justify-center overflow-hidden"
            style={{ background: '#070a14', padding: '12px', minHeight: 140 }}
          >
            <OperatorPreview />
          </div>

          <ResizeHandle
            orientation="horizontal"
            onDrag={delta => setBottomHeight(prev => Math.max(BOTTOM_MIN, Math.min(BOTTOM_MAX, prev - delta)))}
          />

          <div style={{ height: bottomHeight, minHeight: BOTTOM_MIN, maxHeight: BOTTOM_MAX }}>
            <ContentPanel />
          </div>
        </div>
      </div>
    </div>
  )
}
