import { useState } from 'react'
import PlaylistPanel from '../playlist/PlaylistPanel'
import OperatorPreview from '../preview/OperatorPreview'
import MediaLibrary from '../media-library/MediaLibrary'
import TransportBar from '../transport/TransportBar'
import ContentPanel from '../content-panel/ContentPanel'
import ResizeHandle from './ResizeHandle'

const LEFT_MIN = 240
const LEFT_MAX = 520
const RIGHT_MIN = 220
const RIGHT_MAX = 460
const BOTTOM_MIN = 220
const BOTTOM_MAX = 520

export default function PrepLayout(): JSX.Element {
  const [leftWidth, setLeftWidth] = useState(300)
  const [rightWidth, setRightWidth] = useState(280)
  const [bottomHeight, setBottomHeight] = useState(280)

  return (
    <div className="h-full flex flex-col" style={{ background: '#070a14' }}>
      <TransportBar />

      <div className="flex-1 flex overflow-hidden min-h-0">
        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{ width: leftWidth, borderRight: '1px solid #10182f', background: '#0b1020' }}
        >
          <PlaylistPanel />
        </div>

        <ResizeHandle
          orientation="vertical"
          onDrag={delta => setLeftWidth(prev => Math.max(LEFT_MIN, Math.min(LEFT_MAX, prev + delta)))}
        />

        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div
            className="flex-1 flex items-center justify-center overflow-hidden"
            style={{ background: '#070a14', padding: '16px', minHeight: 160 }}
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

        <ResizeHandle
          orientation="vertical"
          onDrag={delta => setRightWidth(prev => Math.max(RIGHT_MIN, Math.min(RIGHT_MAX, prev - delta)))}
        />

        <div
          className="flex-shrink-0 flex flex-col overflow-hidden"
          style={{ width: rightWidth, borderLeft: '1px solid #10182f', background: '#0b1020' }}
        >
          <MediaLibrary />
        </div>
      </div>
    </div>
  )
}
