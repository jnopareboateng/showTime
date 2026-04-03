import type { TranslationId } from './bible'

export type AutocompleteDelimiter = 'space' | 'tab' | 'both'

export interface ShortcutBinding {
  key: string          // e.g. 'b', 'escape', 'ctrl+f'
  action: KeyAction
}

export type KeyAction =
  | 'advance'
  | 'previous'
  | 'blackout'
  | 'white'
  | 'logo'
  | 'clear'
  | 'bible-search'
  | 'media-pick'
  | 'undo'
  | 'fullscreen'
  | 'cycle-translation'
  | 'toggle-mode'
  | `jump-${number}` // jump-1 through jump-9

export interface Settings {
  bibleAutocompleteDelimiter: AutocompleteDelimiter
  defaultTranslation: TranslationId
  projectionBodyFontScale: number
  projectionReferenceFontScale: number
  shortcuts: ShortcutBinding[]
  activeDisplayProfileId: string | null
  mediaStorePath: string | null  // null = default app data path
  undoDepth: number
  projectionLatencyMode: 'quality' | 'low-latency'
  communityImportConsent: boolean
  telemetryOptIn: boolean
  theme: 'dark' | 'light' | 'system'
}

export const DEFAULT_SETTINGS: Settings = {
  bibleAutocompleteDelimiter: 'both',
  defaultTranslation: 'KJV',
  projectionBodyFontScale: 1,
  projectionReferenceFontScale: 1.55,
  shortcuts: [
    { key: 'space', action: 'advance' },
    { key: 'enter', action: 'advance' },
    { key: 'backspace', action: 'previous' },
    { key: 'arrowleft', action: 'previous' },
    { key: 'b', action: 'blackout' },
    { key: 'w', action: 'white' },
    { key: 'l', action: 'logo' },
    { key: 'escape', action: 'clear' },
    { key: 'ctrl+f', action: 'bible-search' },
    { key: '/', action: 'bible-search' },
    { key: 'ctrl+m', action: 'media-pick' },
    { key: 'ctrl+z', action: 'undo' },
    { key: 'f11', action: 'fullscreen' },
    { key: 'ctrl+t', action: 'cycle-translation' },
    { key: 'ctrl+shift+p', action: 'toggle-mode' },
    { key: 'ctrl+1', action: 'jump-1' },
    { key: 'ctrl+2', action: 'jump-2' },
    { key: 'ctrl+3', action: 'jump-3' },
    { key: 'ctrl+4', action: 'jump-4' },
    { key: 'ctrl+5', action: 'jump-5' },
    { key: 'ctrl+6', action: 'jump-6' },
    { key: 'ctrl+7', action: 'jump-7' },
    { key: 'ctrl+8', action: 'jump-8' },
    { key: 'ctrl+9', action: 'jump-9' },
  ],
  activeDisplayProfileId: null,
  mediaStorePath: null,
  undoDepth: 10,
  projectionLatencyMode: 'low-latency',
  communityImportConsent: false,
  telemetryOptIn: false,
  theme: 'dark',
}
