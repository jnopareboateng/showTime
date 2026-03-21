import type { ReactNode } from 'react'
import { useAppStore } from '../../stores/app-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import type { DisplayInfo, OutputAssignment } from '@shared/types'

function pickBestLiveDisplay(displays: DisplayInfo[]): DisplayInfo | null {
  if (!displays.length) return null
  const external = displays.find(d => !d.isPrimary)
  return external ?? displays[0] ?? null
}

function formatDisplayLabel(display: DisplayInfo | null): string {
  if (!display) return 'No display assigned'
  return `${display.isPrimary ? 'Primary' : 'External'} ${display.width}x${display.height}`
}

function Group({
  title,
  children,
}: {
  title: string
  children: ReactNode
}): JSX.Element {
  return (
    <div
      className="flex items-center gap-2 px-3 py-2 rounded-2xl"
      style={{
        background: 'rgba(10,19,36,0.92)',
        border: '1px solid rgba(55,77,114,0.44)',
      }}
    >
      <span className="text-[10px] tracking-[0.24em]" style={{ color: '#7691bb' }}>
        {title}
      </span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

function ActionButton({
  label,
  active = false,
  disabled = false,
  tone = 'default',
  onClick,
}: {
  label: string
  active?: boolean
  disabled?: boolean
  tone?: 'default' | 'primary' | 'warning' | 'danger'
  onClick: () => void | Promise<void>
}): JSX.Element {
  const styleMap = {
    default: active
      ? { background: '#14294f', color: '#f5f9ff', border: '1px solid rgba(81,129,207,0.72)' }
      : { background: '#0d1628', color: '#f5f9ff', border: '1px solid rgba(64,87,124,0.72)' },
    primary: active
      ? { background: '#15408a', color: '#ffffff', border: '1px solid rgba(85,148,255,0.82)' }
      : { background: '#123067', color: '#ffffff', border: '1px solid rgba(61,107,186,0.84)' },
    warning: active
      ? { background: '#513208', color: '#ffdb79', border: '1px solid rgba(240,184,56,0.72)' }
      : { background: '#332410', color: '#ffdb79', border: '1px solid rgba(155,113,31,0.72)' },
    danger: active
      ? { background: '#9d2d24', color: '#fff1f0', border: '1px solid rgba(255,131,122,0.68)' }
      : { background: '#61241f', color: '#ffd0cd', border: '1px solid rgba(151,82,76,0.72)' },
  }[tone]

  return (
    <button
      onClick={() => void onClick()}
      disabled={disabled}
      className="px-4 py-2 rounded-xl text-[13px] leading-none whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45"
      style={styleMap}
    >
      {label}
    </button>
  )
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
  const activeLiveDisplayId = useDisplayStore(s => s.activeLiveDisplayId)
  const setActiveLiveDisplay = useDisplayStore(s => s.setActiveLiveDisplay)

  const displays = useDisplayStore(s => s.displays)

  const isLive = mode === 'LIVE'
  const hasTrackedLiveDisplay = activeLiveDisplayId != null
  const activeLiveDisplay = activeLiveDisplayId == null
    ? (isLive ? pickBestLiveDisplay(displays) : null)
    : (displays.find(display => display.id === activeLiveDisplayId) ?? null)
  const displaySummary = isLive
    ? (hasTrackedLiveDisplay && !activeLiveDisplay
        ? 'Assigned display is unavailable'
        : formatDisplayLabel(activeLiveDisplay))
    : `${displays.length} display${displays.length === 1 ? '' : 's'} ready`

  const handleNew = async (): Promise<void> => {
    const playlist = await window.api.playlist.new()
    setPlaylist(playlist)
  }

  const handleOpen = async (): Promise<void> => {
    const playlist = await window.api.playlist.open()
    if (playlist) setPlaylist(playlist)
  }

  const handleOutputAction = async (action: 'blackout' | 'white' | 'logo' | 'clear'): Promise<void> => {
    if (!isLive) return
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
        setActiveLiveDisplay(target.id)
      } else {
        setActiveLiveDisplay(null)
      }
      setOutput('live')
    }

    if (isLive) {
      await window.api.display.assign({
        displayId: activeLiveDisplayId ?? displays[0]?.id ?? 'unassigned',
        role: 'unassigned',
        rotation: 0,
        resolution: null,
      })
      setActiveLiveDisplay(null)
      setOutput('clear')
    }

    toggleMode()
  }

  return (
    <div
      className="h-full flex items-center gap-3 px-4 overflow-x-auto"
      style={{
        background: 'linear-gradient(180deg, rgba(7,14,28,0.98) 0%, rgba(6,11,22,0.98) 100%)',
      }}
    >
      <Group title="SERVICE">
        <ActionButton label="New Service" onClick={handleNew} />
        <ActionButton label="Open Service" onClick={handleOpen} />
      </Group>

      <Group title="PLAYBACK">
        <ActionButton label="Previous" onClick={previous} />
        <ActionButton label="Next" tone="primary" onClick={advance} />
      </Group>

      <Group title="OUTPUT">
        <ActionButton label="Blackout" active={outputState === 'blackout'} disabled={!isLive} onClick={() => handleOutputAction('blackout')} />
        <ActionButton label="White" active={outputState === 'white'} disabled={!isLive} onClick={() => handleOutputAction('white')} />
        <ActionButton label="Logo" tone="warning" active={outputState === 'logo'} disabled={!isLive} onClick={() => handleOutputAction('logo')} />
        <ActionButton label="Clear" tone="danger" active={outputState === 'clear'} disabled={!isLive} onClick={() => handleOutputAction('clear')} />
      </Group>

      <div className="flex-1 min-w-[24px]" />

      <div
        className="flex items-center gap-3 px-4 py-2 rounded-2xl"
        style={{
          background: 'rgba(10,19,36,0.92)',
          border: '1px solid rgba(55,77,114,0.44)',
        }}
      >
        <div className="text-right">
          <p className="text-[10px] tracking-[0.24em]" style={{ color: '#7691bb' }}>
            WORKSPACE
          </p>
          <p className="text-[13px]" style={{ color: '#f5f9ff' }}>
            {isLive ? 'Live control' : 'Prep control'}
          </p>
          <p className="mt-1 text-[11px]" style={{ color: '#8fb0df' }}>
            {displaySummary}
          </p>
        </div>
        <button
          onClick={() => void handleToggleLive()}
          className="px-5 py-2.5 rounded-xl text-[13px] font-semibold whitespace-nowrap"
          style={
            isLive
              ? { background: '#0c4338', border: '1px solid rgba(34,197,94,0.64)', color: '#d5fff0' }
              : { background: '#054431', border: '1px solid rgba(16,185,129,0.74)', color: '#d5fff0' }
          }
        >
          {isLive ? 'Exit Live' : 'Go Live'}
        </button>
      </div>
    </div>
  )
}
