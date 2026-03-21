import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { Settings, KeyAction, ShortcutBinding } from '@shared/types'
import { DEFAULT_SETTINGS } from '@shared/types'

export type AppMode = 'PREP' | 'LIVE'
export type ContentTab = 'slides' | 'bible' | 'songs' | 'media' | 'editor'

interface PanelVisibility {
  playlist: boolean
  media: boolean
  content: boolean
}

interface AppState {
  mode: AppMode
  contentTab: ContentTab
  settings: Settings
  isLoading: boolean
  panels: PanelVisibility
  settingsOpen: boolean

  // Actions
  setMode: (mode: AppMode) => void
  toggleMode: () => void
  setContentTab: (tab: ContentTab) => void
  setSettings: (settings: Settings) => void
  updateSettings: (partial: Partial<Settings>) => void
  togglePanel: (panel: keyof PanelVisibility) => void
  openSettings: () => void
  closeSettings: () => void

  // Shortcut lookup — O(1) via prebuilt map
  shortcutMap: Map<string, KeyAction>
  rebuildShortcutMap: () => void
}

export const useAppStore = create<AppState>()(
  subscribeWithSelector((set, get) => ({
    mode: 'PREP',
    contentTab: 'slides',
    settings: { ...DEFAULT_SETTINGS },
    isLoading: true,
    panels: { playlist: true, media: true, content: true },
    settingsOpen: false,
    shortcutMap: buildShortcutMap(DEFAULT_SETTINGS.shortcuts),

    setMode: (mode) => set({ mode }),
    toggleMode: () => set(s => ({ mode: s.mode === 'PREP' ? 'LIVE' : 'PREP' })),
    setContentTab: (contentTab) => set({ contentTab }),
    togglePanel: (panel) => set(s => ({ panels: { ...s.panels, [panel]: !s.panels[panel] } })),
    openSettings: () => set({ settingsOpen: true }),
    closeSettings: () => set({ settingsOpen: false }),

    setSettings: (settings) => {
      const map = buildShortcutMap(settings.shortcuts)
      set({ settings, shortcutMap: map, isLoading: false })
    },

    updateSettings: (partial) => {
      const current = get().settings
      const updated = { ...current, ...partial }
      const map = partial.shortcuts ? buildShortcutMap(updated.shortcuts) : get().shortcutMap
      set({ settings: updated, shortcutMap: map })
      // Persist asynchronously — fire and forget
      window.api.settings.set(partial).catch(console.error)
    },

    rebuildShortcutMap: () => {
      set(s => ({ shortcutMap: buildShortcutMap(s.settings.shortcuts) }))
    },
  })),
)

function buildShortcutMap(shortcuts: ShortcutBinding[]): Map<string, KeyAction> {
  const map = new Map<string, KeyAction>()
  for (const binding of shortcuts) {
    map.set(normaliseKey(binding.key), binding.action)
  }
  return map
}

/** Normalise a key string to lowercase for consistent comparison. */
export function normaliseKey(key: string): string {
  return key.toLowerCase().trim()
}
