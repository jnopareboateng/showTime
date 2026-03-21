import { useEffect, useState } from 'react'
import { Monitor, Save, Trash2, Upload, RotateCw } from 'lucide-react'
import { useDisplayStore } from '../../stores/display-store'
import { useAppStore } from '../../stores/app-store'
import type { DisplayInfo, DisplayProfile, OutputAssignment, OutputRole } from '@shared/types'

const ROLES: { id: OutputRole; label: string }[] = [
  { id: 'live', label: 'Live Output' },
  { id: 'stage', label: 'Stage Monitor' },
  { id: 'stream', label: 'Stream' },
  { id: 'unassigned', label: 'Unassigned' },
]

const ROTATIONS: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270]

const btnCls = 'px-2.5 py-1.5 rounded text-xs border bg-[var(--ui-btn-bg)] border-[var(--ui-btn-border)] text-[var(--ui-btn-text)] hover:bg-[var(--ui-btn-hover-bg)] hover:text-[var(--ui-btn-hover-text)] transition-colors'

export default function DisplaysTab(): JSX.Element {
  const displays = useDisplayStore(s => s.displays)
  const settings = useAppStore(s => s.settings)
  const updateSettings = useAppStore(s => s.updateSettings)

  const [assignments, setAssignments] = useState<Map<string, { role: OutputRole; rotation: 0 | 90 | 180 | 270 }>>(new Map())
  const [profiles, setProfiles] = useState<DisplayProfile[]>([])
  const [newProfileName, setNewProfileName] = useState('')

  useEffect(() => {
    void loadProfiles()
    // Initialize assignments from displays
    const map = new Map<string, { role: OutputRole; rotation: 0 | 90 | 180 | 270 }>()
    for (const d of displays) {
      map.set(d.id, { role: 'unassigned', rotation: 0 })
    }
    setAssignments(map)
  }, [displays])

  const loadProfiles = async (): Promise<void> => {
    const list = await window.api.display.listProfiles()
    setProfiles(list)
  }

  const handleAssign = async (displayId: string, role: OutputRole): Promise<void> => {
    setAssignments(prev => {
      const next = new Map(prev)
      const current = next.get(displayId) ?? { role: 'unassigned', rotation: 0 }
      next.set(displayId, { ...current, role })
      return next
    })
    const rotation = assignments.get(displayId)?.rotation ?? 0
    await window.api.display.assign({ displayId, role, rotation, resolution: null })
  }

  const handleRotation = (displayId: string, rotation: 0 | 90 | 180 | 270): void => {
    setAssignments(prev => {
      const next = new Map(prev)
      const current = next.get(displayId) ?? { role: 'unassigned', rotation: 0 }
      next.set(displayId, { ...current, rotation })
      return next
    })
  }

  const handleSaveProfile = async (): Promise<void> => {
    if (!newProfileName.trim()) return
    const profileAssignments: OutputAssignment[] = Array.from(assignments.entries()).map(([displayId, a]) => ({
      displayId,
      role: a.role,
      rotation: a.rotation,
      resolution: null,
    }))
    const profile: DisplayProfile = {
      id: `profile-${Date.now()}`,
      name: newProfileName.trim(),
      assignments: profileAssignments,
      createdAt: Date.now(),
    }
    await window.api.display.saveProfile(profile)
    setNewProfileName('')
    await loadProfiles()
  }

  const handleLoadProfile = async (id: string): Promise<void> => {
    const profile = await window.api.display.loadProfile(id)
    if (profile) {
      updateSettings({ activeDisplayProfileId: id })
      // Update local assignments from profile
      const map = new Map<string, { role: OutputRole; rotation: 0 | 90 | 180 | 270 }>()
      for (const a of profile.assignments) {
        map.set(a.displayId, { role: a.role, rotation: a.rotation })
      }
      setAssignments(map)
    }
  }

  const handleDeleteProfile = async (id: string): Promise<void> => {
    await window.api.display.deleteProfile(id)
    if (settings.activeDisplayProfileId === id) {
      updateSettings({ activeDisplayProfileId: null })
    }
    await loadProfiles()
  }

  return (
    <div className="flex flex-col gap-6 p-6 overflow-y-auto h-full">
      {/* Connected Displays */}
      <div>
        <h3 className="text-xs font-semibold text-[var(--ui-card-text)] mb-3 flex items-center gap-2">
          <Monitor size={14} /> Connected Displays
        </h3>
        <div className="flex flex-col gap-2">
          {displays.length === 0 && (
            <p className="text-xs text-[var(--ui-card-muted)]">No displays detected</p>
          )}
          {displays.map(d => (
            <DisplayCard
              key={d.id}
              display={d}
              assignment={assignments.get(d.id) ?? { role: 'unassigned', rotation: 0 }}
              onAssign={role => void handleAssign(d.id, role)}
              onRotate={rot => handleRotation(d.id, rot)}
            />
          ))}
        </div>
      </div>

      {/* Display Profiles */}
      <div>
        <h3 className="text-xs font-semibold text-[var(--ui-card-text)] mb-3 flex items-center gap-2">
          <Save size={14} /> Display Profiles
        </h3>

        {/* Save new profile */}
        <div className="flex items-center gap-2 mb-3">
          <input
            type="text"
            placeholder="Profile name…"
            value={newProfileName}
            onChange={e => setNewProfileName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') void handleSaveProfile() }}
            className="h-8 flex-1 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-3 text-xs text-[var(--ui-input-text)] outline-none focus:border-[var(--ui-input-focus)]"
          />
          <button onClick={() => void handleSaveProfile()} className={btnCls} disabled={!newProfileName.trim()}>
            <Save size={12} /> Save
          </button>
        </div>

        {/* Profile list */}
        <div className="flex flex-col gap-1.5">
          {profiles.length === 0 && (
            <p className="text-xs text-[var(--ui-card-muted)]">No saved profiles</p>
          )}
          {profiles.map(p => {
            const isActive = settings.activeDisplayProfileId === p.id
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2 px-3 py-2 rounded border ${
                  isActive
                    ? 'bg-[var(--ui-accent-bg)] border-[var(--ui-accent-border)]'
                    : 'bg-[var(--ui-card-bg)] border-[var(--ui-card-border)]'
                }`}
              >
                <span className={`text-xs flex-1 ${isActive ? 'text-[var(--ui-accent-text)] font-medium' : 'text-[var(--ui-card-text)]'}`}>
                  {p.name}
                </span>
                <span className="text-[9px] text-[var(--ui-card-muted)] font-mono">
                  {p.assignments.length} displays
                </span>
                <button onClick={() => void handleLoadProfile(p.id)} className={btnCls} title="Load profile">
                  <Upload size={11} />
                </button>
                <button
                  onClick={() => void handleDeleteProfile(p.id)}
                  className="px-1.5 py-1 rounded text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-colors"
                  title="Delete profile"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function DisplayCard({
  display,
  assignment,
  onAssign,
  onRotate,
}: {
  display: DisplayInfo
  assignment: { role: OutputRole; rotation: 0 | 90 | 180 | 270 }
  onAssign: (role: OutputRole) => void
  onRotate: (rot: 0 | 90 | 180 | 270) => void
}): JSX.Element {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded border bg-[var(--ui-card-bg)] border-[var(--ui-card-border)]">
      <Monitor size={16} className="text-[var(--ui-card-muted)] shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-[var(--ui-card-text)] font-medium truncate">
          {display.label}
          {display.isPrimary && <span className="ml-1.5 text-[9px] text-[var(--ui-accent-text)] font-mono">(Primary)</span>}
        </p>
        <p className="text-[9px] text-[var(--ui-card-muted)] font-mono">
          {display.width}×{display.height} · {display.scaleFactor}x
        </p>
      </div>

      {/* Role selector */}
      <select
        value={assignment.role}
        onChange={e => onAssign(e.target.value as OutputRole)}
        className="h-7 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
      >
        {ROLES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
      </select>

      {/* Rotation selector */}
      <div className="flex items-center gap-1">
        <RotateCw size={11} className="text-[var(--ui-card-muted)]" />
        <select
          value={assignment.rotation}
          onChange={e => onRotate(Number(e.target.value) as 0 | 90 | 180 | 270)}
          className="h-7 w-16 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-1 text-[10px] text-[var(--ui-input-text)]"
        >
          {ROTATIONS.map(r => <option key={r} value={r}>{r}°</option>)}
        </select>
      </div>
    </div>
  )
}
