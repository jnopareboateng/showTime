import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import MediaLibrary from '../media-library/MediaLibrary'
import TransportBar from '../transport/TransportBar'
import ContentPanel from '../content-panel/ContentPanel'

/**
 * PREP MODE layout — full editing UI.
 *
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │  TransportBar (full width)                                          │
 * ├────────────────┬────────────────────────────────────────┬───────────┤
 * │                │  PROGRAM (xl)        NEXT (sm)          │           │
 * │  SERVICE       │                            ← ~60% tall │   MEDIA   │
 * │  ORDER         │                                        │   ASSETS  │
 * │  (full height) ├────────────────────────────────────────┤           │
 * │                │  CONTENT PANEL  [Slides|Scripture|Songs]← ~40% tall│
 * └────────────────┴────────────────────────────────────────┴───────────┘
 */
export default function PrepLayout(): JSX.Element {
  return (
    <div className="h-full flex flex-col" style={{ background: 'var(--ui-bg)' }}>
      <TransportBar />

      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left: SERVICE ORDER (full height) */}
        <div
          className="w-72 flex-shrink-0 flex flex-col overflow-hidden"
          style={{ borderRight: '1px solid var(--ui-border)', background: 'var(--ui-panel)' }}
        >
          <PlaylistPanel />
        </div>

        {/* Center: 60% preview / 40% content panel */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Top section — dual monitors (takes remaining space above ContentPanel) */}
          <div
            className="flex-1 flex items-center justify-center overflow-hidden"
            style={{ background: 'var(--ui-bg)', padding: '20px', minHeight: 0 }}
          >
            <OperatorPreview />
          </div>

          {/* Bottom section — ContentPanel (fixed ~40% height) */}
          <ContentPanel />
        </div>

        {/* Right: MEDIA ASSETS (full height) */}
        <div
          className="w-64 flex-shrink-0 flex flex-col overflow-hidden"
          style={{ borderLeft: '1px solid var(--ui-border)', background: 'var(--ui-panel)' }}
        >
          <MediaLibrary />
        </div>

      </div>
    </div>
  )
}
