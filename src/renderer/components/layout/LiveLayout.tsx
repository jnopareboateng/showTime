import { PanelLeftClose, PanelLeftOpen, PanelBottomClose, PanelBottomOpen } from 'lucide-react'
import { useDisplayStore } from '../../stores/display-store'
import { useAppStore } from '../../stores/app-store'
import TransportBar from '../transport/TransportBar'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import ContentPanel from '../content-panel/ContentPanel'

export default function LiveLayout(): JSX.Element {
  const outputState = useDisplayStore(s => s.outputState)
  const panels = useAppStore(s => s.panels)
  const togglePanel = useAppStore(s => s.togglePanel)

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
        {panels.playlist ? (
          <div className="w-64 shrink-0 flex flex-col overflow-hidden border-r border-ui-border bg-ui-panel relative">
            <button
              onClick={() => togglePanel('playlist')}
              className="absolute top-2 right-2 z-10 p-1 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
              title="Collapse playlist panel"
            >
              <PanelLeftClose size={14} />
            </button>
            <PlaylistPanel compact />
          </div>
        ) : (
          <div className="shrink-0 flex flex-col items-center py-3 border-r border-ui-border bg-ui-panel">
            <button
              onClick={() => togglePanel('playlist')}
              className="p-1.5 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
              title="Expand playlist panel"
            >
              <PanelLeftOpen size={14} />
            </button>
          </div>
        )}

        {/* Center: preview (top) + content panel (bottom) */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 flex items-center justify-center overflow-hidden bg-ui-bg p-4 min-h-0 relative">
            <OperatorPreview />
            {!panels.content && (
              <button
                onClick={() => togglePanel('content')}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 p-1.5 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
                title="Expand content panel"
              >
                <PanelBottomOpen size={14} />
              </button>
            )}
          </div>
          {panels.content && (
            <div className="relative">
              <button
                onClick={() => togglePanel('content')}
                className="absolute top-2 right-2 z-10 p-1 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
                title="Collapse content panel"
              >
                <PanelBottomClose size={14} />
              </button>
              <ContentPanel />
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
