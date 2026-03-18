import { useDisplayStore } from '../../stores/display-store'
import TransportBar from '../transport/TransportBar'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import ContentPanel from '../content-panel/ContentPanel'

/**
 * LIVE MODE layout — operator-optimised.
 *
 * ┌────────────────────────────────────────────────────────────────────┐
 * │  [● STATE badge] + TransportBar (full width)                       │
 * ├──────────────┬─────────────────────────────────────────────────────┤
 * │              │  PROGRAM (xl)        NEXT (sm)    ← ~60%           │
 * │  SERVICE     │                                                    │
 * │  ORDER       ├─────────────────────────────────────────────────────┤
 * │  (compact)   │  CONTENT PANEL  [Slides|Scripture|Songs]  ← ~40%   │
 * └──────────────┴─────────────────────────────────────────────────────┘
 */
export default function LiveLayout(): JSX.Element {
  const outputState = useDisplayStore(s => s.outputState)

  const STATE_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
    live:    { label: 'LIVE',     color: '#10B981', dot: 'bg-live live-dot-pulse' },
    blackout:{ label: 'BLACKOUT', color: '#6b7280', dot: 'bg-gray-500' },
    white:   { label: 'WHITE',    color: '#e5e7eb', dot: 'bg-gray-200' },
    logo:    { label: 'LOGO',     color: '#F59E0B', dot: 'bg-preview' },
    clear:   { label: 'CLEAR',    color: '#4b5563', dot: 'bg-gray-600' },
  }

  const cfg = STATE_CONFIG[outputState] ?? STATE_CONFIG['live']!

  return (
    <div className="h-full flex flex-col" style={{ background: 'var(--ui-bg)' }}>

      {/* Transport bar with live state badge */}
      <div
        className="flex-shrink-0 flex items-stretch"
        style={{ borderBottom: '1px solid var(--ui-border)' }}
      >
        {/* State badge */}
        <div
          className="flex items-center gap-2 flex-shrink-0 px-4"
          style={{
            borderRight: '1px solid var(--ui-border)',
            background: 'var(--ui-toolbar)',
            minWidth: '100px',
          }}
        >
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
          <span
            className="text-[10px] font-semibold tracking-[0.2em]"
            style={{ color: cfg.color, fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            {cfg.label}
          </span>
        </div>
        <div className="flex-1">
          <TransportBar />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left: compact service order */}
        <div
          className="w-64 flex-shrink-0 flex flex-col overflow-hidden"
          style={{ borderRight: '1px solid var(--ui-border)', background: 'var(--ui-panel)' }}
        >
          <PlaylistPanel compact />
        </div>

        {/* Center: preview (top) + content panel (bottom) */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div
            className="flex-1 flex items-center justify-center overflow-hidden"
            style={{ background: 'var(--ui-bg)', padding: '16px', minHeight: 0 }}
          >
            <OperatorPreview />
          </div>
          <ContentPanel />
        </div>

      </div>
    </div>
  )
}
