import { useAppStore } from '../../stores/app-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import type { DisplayInfo, OutputAssignment } from '@shared/types'

const btn =
  'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors select-none flex-shrink-0'

function pickBestLiveDisplay(displays: DisplayInfo[]): DisplayInfo | null {
  if (!displays.length) return null
  const external = displays.find(d => !d.isPrimary)
  return external ?? displays[0] ?? null
}

export default function TransportBar(): JSX.Element {
  const mode = useAppStore(s => s.mode)
  const toggleMode = useAppStore(s => s.toggleMode)

  const advance = usePlaylistStore(s => s.advance)
  const previous = usePlaylistStore(s => s.previous)
  const setPlaylist = usePlaylistStore(s => s.setPlaylist)

  const outputState = useDisplayStore(s => s.outputState)
  const setOutput = useDisplayStore(s => s.setOutputState)
  const setDisplays = useDisplayStore(s => s.setDisplays)

  const isLive = mode === 'LIVE'

  const handleNew = async (): Promise<void> => {
    const p = await window.api.playlist.new()
    setPlaylist(p)
  }

  const handleOpen = async (): Promise<void> => {
    const p = await window.api.playlist.open()
    if (p) setPlaylist(p)
  }

  const handleOutputAction = async (action: 'blackout' | 'white' | 'logo' | 'clear'): Promise<void> => {
    setOutput(action)
    if (action === 'blackout') await window.api.output.blackout()
    if (action === 'white') await window.api.output.white()
    if (action === 'logo') await window.api.output.logo()
    if (action === 'clear') await window.api.output.clear()
  }

  const handleToggleLive = async (): Promise<void> => {
    if (!isLive) {
      const displays = await window.api.display.list()
      setDisplays(displays)

      const target = pickBestLiveDisplay(displays)
      if (target) {
        const assignment: OutputAssignment = {
          displayId: target.id,
          role: 'live',
          rotation: 0,
          resolution: null,
        }
        await window.api.display.assign(assignment)
      }
      setOutput('live')
    }
    toggleMode()
  }

  return (
    <div
      className="flex items-center gap-2 px-3 py-2 flex-shrink-0"
      style={{ background: '#080f1f', borderBottom: '1px solid #10182f', minHeight: 50 }}
    >
      <div className="flex items-center gap-1">
        <button onClick={() => void handleNew()} className={btn} style={{ background: '#111a30', color: '#c6d0ee' }}>
          New
        </button>
        <button onClick={() => void handleOpen()} className={btn} style={{ background: '#111a30', color: '#c6d0ee' }}>
          Open
        </button>
      </div>

      <div style={{ width: 1, alignSelf: 'stretch', background: '#182241', margin: '4px 2px' }} />

      <div className="flex items-center gap-1">
        <button onClick={previous} className={btn} style={{ background: '#0f172a', color: '#dbeafe' }}>
          Prev
        </button>
        <button onClick={advance} className={btn} style={{ background: '#1d4ed8', color: '#ffffff' }}>
          Next
        </button>
      </div>

      <div style={{ width: 1, alignSelf: 'stretch', background: '#182241', margin: '4px 2px' }} />

      <div className="flex items-center gap-1">
        <button
          onClick={() => void handleOutputAction('blackout')}
          className={btn}
          style={{ background: outputState === 'blackout' ? '#374151' : '#111827', color: '#d1d5db' }}
        >
          Blackout
        </button>
        <button
          onClick={() => void handleOutputAction('white')}
          className={btn}
          style={{ background: outputState === 'white' ? '#f3f4f6' : '#1f2937', color: outputState === 'white' ? '#111827' : '#e5e7eb' }}
        >
          White
        </button>
        <button
          onClick={() => void handleOutputAction('logo')}
          className={btn}
          style={{ background: outputState === 'logo' ? '#78350f' : '#1f2937', color: '#fbbf24' }}
        >
          Logo
        </button>
        <button
          onClick={() => void handleOutputAction('clear')}
          className={btn}
          style={{ background: outputState === 'clear' ? '#7f1d1d' : '#1f2937', color: '#fca5a5' }}
        >
          Clear
        </button>
      </div>

      <div className="flex-1" />

      <button
        onClick={() => void handleToggleLive()}
        className={btn}
        style={
          isLive
            ? { background: '#10b981', color: '#051217', paddingLeft: 16, paddingRight: 16 }
            : { background: '#052e24', border: '1px solid #10b981', color: '#6ee7b7', paddingLeft: 16, paddingRight: 16 }
        }
        title="Go live on external display when available"
      >
        {isLive ? 'Exit Live' : 'Go Live'}
      </button>
    </div>
  )
}
