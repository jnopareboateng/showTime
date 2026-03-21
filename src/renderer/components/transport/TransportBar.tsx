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
  const baseClasses = "px-4 py-2 rounded-xl text-[13px] font-medium leading-none whitespace-nowrap transition-all disabled:opacity-40 disabled:cursor-not-allowed"
  
  let toneClasses = ""
  if (tone === 'default') {
    toneClasses = active
      ? "bg-blue-600 text-white border border-blue-400 shadow-[0_0_12px_-2px_rgba(59,130,246,0.5)]"
      : "bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 hover:text-white"
  } else if (tone === 'primary') {
    toneClasses = active
      ? "bg-blue-700 text-white border border-blue-500 shadow-[0_0_12px_-2px_rgba(37,99,235,0.5)]"
      : "bg-blue-600 text-white border border-blue-500 hover:bg-blue-500 hover:border-blue-400"
  } else if (tone === 'warning') {
    toneClasses = active
      ? "bg-amber-500 text-stone-900 border border-amber-300 shadow-[0_0_12px_-2px_rgba(245,158,11,0.5)] font-bold"
      : "bg-amber-900/40 text-amber-200 border border-amber-700/50 hover:bg-amber-800/60"
  } else if (tone === 'danger') {
    toneClasses = active
      ? "bg-red-500 text-white border border-red-400 shadow-[0_0_12px_-2px_rgba(239,68,68,0.5)] font-bold"
      : "bg-red-900/40 text-red-200 border border-red-800/50 hover:bg-red-800/60"
  }

  return (
    <button
      onClick={() => void onClick()}
      disabled={disabled}
      className={`${baseClasses} ${toneClasses}`}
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
          className={`px-6 py-2.5 rounded-xl text-[13px] font-bold whitespace-nowrap transition-all shadow-lg ${
            isLive
              ? 'bg-emerald-800 text-emerald-100 border border-emerald-500 hover:bg-emerald-700 shadow-emerald-900/20'
              : 'bg-emerald-600 text-white border border-emerald-400 hover:bg-emerald-500 shadow-emerald-600/20'
          }`}
        >
          {isLive ? 'Exit Live' : 'Go Live'}
        </button>
      </div>
    </div>
  )
}
