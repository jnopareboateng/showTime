import { useState, useRef, useEffect, useCallback } from 'react'
import { Keyboard, RotateCcw } from 'lucide-react'
import { useAppStore } from '../../stores/app-store'
import type { KeyAction, ShortcutBinding } from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

const ACTION_LABELS: Record<string, string> = {
  advance: 'Next Slide',
  previous: 'Previous Slide',
  'save-playlist': 'Save Playlist',
  blackout: 'Blackout',
  white: 'White',
  logo: 'Logo',
  clear: 'Clear',
  'bible-search': 'Bible Search',
  'media-pick': 'Media Picker',
  undo: 'Undo',
  fullscreen: 'Toggle Fullscreen',
  'cycle-translation': 'Cycle Translation',
  'toggle-mode': 'Toggle Prep/Live',
}

function actionLabel(action: KeyAction): string {
  if (action.startsWith('jump-')) return `Jump to Item ${action.slice(5)}`
  return ACTION_LABELS[action] ?? action
}

function buildKeyString(e: KeyboardEvent): string {
  const parts: string[] = []
  if (e.ctrlKey || e.metaKey) parts.push('ctrl')
  if (e.altKey) parts.push('alt')
  if (e.shiftKey) parts.push('shift')
  parts.push(e.key.toLowerCase())
  return parts.join('+')
}

function formatKey(key: string): string {
  return key
    .split('+')
    .map(p => p === 'ctrl' ? 'Ctrl' : p === 'alt' ? 'Alt' : p === 'shift' ? 'Shift' : p === ' ' ? 'Space' : p.charAt(0).toUpperCase() + p.slice(1))
    .join(' + ')
}

export default function ShortcutsTab(): JSX.Element {
  const settings = useAppStore(s => s.settings)
  const updateSettings = useAppStore(s => s.updateSettings)
  const [recording, setRecording] = useState<KeyAction | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)
  const recordingRef = useRef<KeyAction | null>(null)

  useEffect(() => {
    recordingRef.current = recording
  }, [recording])

  const handleRecord = useCallback((e: KeyboardEvent) => {
    if (!recordingRef.current) return
    if (e.key === 'Escape') { setRecording(null); setConflict(null); return }

    e.preventDefault()
    e.stopPropagation()

    const key = buildKeyString(e)
    const action = recordingRef.current

    // Check for conflicts
    const existing = settings.shortcuts.find(b => b.key === key && b.action !== action)
    if (existing) {
      setConflict(`"${formatKey(key)}" is already bound to "${actionLabel(existing.action)}"`)
      return
    }

    // Update the binding
    const updated = settings.shortcuts.map(b => b.action === action ? { ...b, key } : b)
    // If action doesn't exist yet, add it
    if (!updated.find(b => b.action === action)) {
      updated.push({ key, action })
    }
    updateSettings({ shortcuts: updated })
    setRecording(null)
    setConflict(null)
  }, [settings.shortcuts, updateSettings])

  useEffect(() => {
    if (!recording) return
    window.addEventListener('keydown', handleRecord, true)
    return () => window.removeEventListener('keydown', handleRecord, true)
  }, [recording, handleRecord])

  const handleReset = (): void => {
    updateSettings({ shortcuts: [...DEFAULT_SETTINGS.shortcuts] })
    setRecording(null)
    setConflict(null)
  }

  // Group shortcuts: main actions first, then jumps
  const mainShortcuts = settings.shortcuts.filter(b => !b.action.startsWith('jump-'))
  const jumpShortcuts = settings.shortcuts.filter(b => b.action.startsWith('jump-'))

  return (
    <div className="flex flex-col gap-4 p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-[var(--ui-card-text)] flex items-center gap-2">
          <Keyboard size={14} /> Keyboard Shortcuts
        </h3>
        <button onClick={handleReset} className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-[var(--ui-card-muted)] hover:text-[var(--ui-card-text)] hover:bg-[var(--ui-btn-hover-bg)] transition-colors">
          <RotateCcw size={11} /> Reset to Defaults
        </button>
      </div>

      {conflict && (
        <div className="px-3 py-2 rounded border border-yellow-500/30 bg-yellow-500/10 text-yellow-300 text-xs">
          {conflict} — press a different key or Escape to cancel.
        </div>
      )}

      <div className="flex flex-col gap-0.5">
        <div className="flex items-center px-3 py-1.5 text-[9px] uppercase tracking-[0.12em] text-[var(--ui-card-muted)] font-mono">
          <span className="flex-1">Action</span>
          <span className="w-40 text-center">Key</span>
          <span className="w-16" />
        </div>

        {mainShortcuts.map(binding => (
          <ShortcutRow
            key={binding.action}
            binding={binding}
            isRecording={recording === binding.action}
            onStartRecord={() => { setConflict(null); setRecording(binding.action) }}
          />
        ))}

        {jumpShortcuts.length > 0 && (
          <>
            <div className="mt-3 mb-1 text-[9px] uppercase tracking-[0.15em] text-[var(--ui-card-muted)] font-mono px-3">
              Item Jump Shortcuts
            </div>
            {jumpShortcuts.map(binding => (
              <ShortcutRow
                key={binding.action}
                binding={binding}
                isRecording={recording === binding.action}
                onStartRecord={() => { setConflict(null); setRecording(binding.action) }}
              />
            ))}
          </>
        )}
      </div>
    </div>
  )
}

function ShortcutRow({
  binding,
  isRecording,
  onStartRecord,
}: {
  binding: ShortcutBinding
  isRecording: boolean
  onStartRecord: () => void
}): JSX.Element {
  return (
    <div className={`flex items-center px-3 py-2 rounded ${isRecording ? 'bg-[var(--ui-accent-bg)] border border-[var(--ui-accent-border)]' : 'hover:bg-[var(--ui-card-bg)]'}`}>
      <span className="flex-1 text-xs text-[var(--ui-card-text)]">
        {actionLabel(binding.action)}
      </span>
      <span className="w-40 text-center">
        {isRecording ? (
          <span className="text-xs text-[var(--ui-accent-text)] animate-pulse">Press a key…</span>
        ) : (
          <kbd className="px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--ui-btn-bg)] border border-[var(--ui-btn-border)] text-[var(--ui-btn-text)]">
            {formatKey(binding.key)}
          </kbd>
        )}
      </span>
      <span className="w-16 text-right">
        <button
          onClick={onStartRecord}
          className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
            isRecording
              ? 'text-[var(--ui-accent-text)]'
              : 'text-[var(--ui-card-muted)] hover:text-[var(--ui-card-text)]'
          }`}
        >
          {isRecording ? 'Cancel' : 'Record'}
        </button>
      </span>
    </div>
  )
}
