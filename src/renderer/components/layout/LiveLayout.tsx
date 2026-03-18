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
    live:    { label: 'LIVE',     color: 'text-live',    dot: 'bg-live live-dot-pulse' },
    blackout:{ label: 'BLACKOUT', color: 'text-gray-500', dot: 'bg-gray-500' },
    white:   { label: 'WHITE',    color: 'text-gray-200', dot: 'bg-gray-200' },
    logo:    { label: 'LOGO',     color: 'text-preview', dot: 'bg-preview' },
    clear:   { label: 'CLEAR',    color: 'text-gray-600', dot: 'bg-gray-600' },
  }

  const cfg = STATE_CONFIG[outputState] ?? STATE_CONFIG['live']!

  return (
    <div className="h-full flex flex-col bg-ui-bg">

      {/* Transport bar with live state badge */}
      <div className="shrink-0 flex items-stretch border-b border-ui-border">
        {/* State badge */}
        <div className="flex items-center gap-2 shrink-0 px-4 min-w-[100px] border-r border-ui-border bg-ui-toolbar">
          <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
          <span className={`text-[10px] font-semibold tracking-[0.2em] font-system-mono ${cfg.color}`}>
            {cfg.label}
          </span>
        </div>
        <div className="flex-1">
          <TransportBar />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left: compact service order */}
        <div className="w-64 shrink-0 flex flex-col overflow-hidden border-r border-ui-border bg-ui-panel">
          <PlaylistPanel compact />
        </div>

        {/* Center: preview (top) + content panel (bottom) */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 flex items-center justify-center overflow-hidden bg-ui-bg p-4 min-h-0">
            <OperatorPreview />
          </div>
          <ContentPanel />
        </div>

      </div>
    </div>
  )
}
