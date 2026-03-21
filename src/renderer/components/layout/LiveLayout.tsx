import { useState } from 'react'
import { useDisplayStore } from '../../stores/display-store'
import TransportBar from '../transport/TransportBar'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import ContentPanel from '../content-panel/ContentPanel'
import ResizeHandle from './ResizeHandle'

const LEFT_MIN = 280
const LEFT_MAX = 430
const BOTTOM_MIN = 280
const BOTTOM_MAX = 800

export default function LiveLayout(): JSX.Element {
  const outputState = useDisplayStore(s => s.outputState)
  const [leftWidth, setLeftWidth] = useState(308)
  const [bottomHeight, setBottomHeight] = useState(450)

  const stateConfig = {
    live: {
      label: 'LIVE',
      color: '#10b981',
      summary: 'Program output is active on the assigned display.',
    },
    blackout: {
      label: 'BLACKOUT',
      color: '#cbd5e1',
      summary: 'Audience output is forced to black.',
    },
    white: {
      label: 'WHITE',
      color: '#f8fafc',
      summary: 'Audience output is forced to white.',
    },
    logo: {
      label: 'LOGO',
      color: '#fbbf24',
      summary: 'Logo slate is currently on air.',
    },
    clear: {
      label: 'CLEAR',
      color: '#fca5a5',
      summary: 'Output is cleared and awaiting the next send.',
    },
  } as Record<string, { label: string; color: string; summary: string } | undefined>

  const currentState = stateConfig[outputState] ?? stateConfig.live!

  return (
    <div
      className="h-full flex flex-col"
      style={{ background: 'linear-gradient(180deg, #060912 0%, #05070d 100%)' }}
    >
      <div
        className="flex items-stretch flex-shrink-0 min-h-[72px]"
        style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}
      >
        <div
          className="flex flex-col justify-center px-4 py-3 min-w-[292px] max-w-[340px]"
          style={{
            background: '#08101d',
            borderRight: '1px solid rgba(148,163,184,0.12)',
          }}
        >
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${outputState === 'live' ? 'live-dot-pulse' : ''}`}
              style={{ background: currentState.color }}
            />
            <span
              className="text-[11px] font-semibold tracking-[0.26em]"
              style={{ color: currentState.color }}
            >
              {currentState.label}
            </span>
          </div>
          <span className="text-[12px] mt-2" style={{ color: '#bfd0ea' }}>
            {currentState.summary}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <TransportBar />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{
            width: leftWidth,
            borderRight: '1px solid rgba(148,163,184,0.12)',
            background: '#040b18',
          }}
        >
          <PlaylistPanel compact />
        </div>

        <ResizeHandle
          orientation="vertical"
          onDrag={delta => setLeftWidth(prev => Math.max(LEFT_MIN, Math.min(LEFT_MAX, prev + delta)))}
        />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div
            className="flex-1 min-h-0 overflow-hidden"
            style={{
              padding: '14px 18px 12px',
              background: '#040811',
            }}
          >
            <OperatorPreview />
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
      </div>
    </div>
  )
}
