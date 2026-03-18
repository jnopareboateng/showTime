import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, PanelBottomClose, PanelBottomOpen } from 'lucide-react'
import { useAppStore } from '../../stores/app-store'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import MediaLibrary from '../media-library/MediaLibrary'
import TransportBar from '../transport/TransportBar'
import ContentPanel from '../content-panel/ContentPanel'

export default function PrepLayout(): JSX.Element {
  const panels = useAppStore(s => s.panels)
  const togglePanel = useAppStore(s => s.togglePanel)

  return (
    <div className="h-full flex flex-col bg-ui-bg">
      <TransportBar />

      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left: SERVICE ORDER */}
        {panels.playlist ? (
          <div className="w-72 shrink-0 flex flex-col overflow-hidden border-r border-ui-border bg-ui-panel relative">
            <button
              onClick={() => togglePanel('playlist')}
              className="absolute top-2 right-2 z-10 p-1 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
              title="Collapse playlist panel"
            >
              <PanelLeftClose size={14} />
            </button>
            <PlaylistPanel />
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

        {/* Center: preview / content panel */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 flex items-center justify-center overflow-hidden bg-ui-bg p-5 min-h-0 relative">
            <OperatorPreview />
            {/* Content panel toggle */}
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

        {/* Right: MEDIA ASSETS */}
        {panels.media ? (
          <div className="w-64 shrink-0 flex flex-col overflow-hidden border-l border-ui-border bg-ui-panel relative">
            <button
              onClick={() => togglePanel('media')}
              className="absolute top-2 left-2 z-10 p-1 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
              title="Collapse media panel"
            >
              <PanelRightClose size={14} />
            </button>
            <MediaLibrary />
          </div>
        ) : (
          <div className="shrink-0 flex flex-col items-center py-3 border-l border-ui-border bg-ui-panel">
            <button
              onClick={() => togglePanel('media')}
              className="p-1.5 rounded bg-ui-panel-2 text-obs-600 hover:text-obs-100 transition-colors"
              title="Expand media panel"
            >
              <PanelRightOpen size={14} />
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
