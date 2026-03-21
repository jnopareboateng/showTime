import { useEffect, useRef } from 'react'
import { useAppStore } from './stores/app-store'
import { useBibleStore } from './stores/bible-store'
import { useDisplayStore } from './stores/display-store'
import { usePlaylistStore } from './stores/playlist-store'
import { useKeyboard } from './hooks/use-keyboard'
import PrepLayout from './components/layout/PrepLayout'
import LiveLayout from './components/layout/LiveLayout'
import BibleSearchOverlay from './components/bible-search/BibleSearchOverlay'
import SettingsModal from './components/settings/SettingsModal'
import { AUTOSAVE_INTERVAL_MS } from '@shared/constants'
import { applyAppTheme } from './utils/theme-ui'

export default function App(): JSX.Element {
  const mode       = useAppStore(s => s.mode)
  const setSettings = useAppStore(s => s.setSettings)
  const setTranslations = useBibleStore(s => s.setTranslations)
  const setDisplays = useDisplayStore(s => s.setDisplays)
  const overlayMode = useBibleStore(s => s.overlayMode)
  const settingsOpen = useAppStore(s => s.settingsOpen)
  const autosaveInFlightRef = useRef(false)

  // Mount global keyboard handler
  useKeyboard()

  // Load settings and initial data on mount
  useEffect(() => {
    async function init(): Promise<void> {
      try {
        const [settings, translations, displays] = await Promise.all([
          window.api.settings.getAll(),
          window.api.bible.listTranslations(),
          window.api.display.list(),
        ])
        setSettings(settings)
        setTranslations(translations)
        setDisplays(displays)
        applyAppTheme(settings.theme)

        // Sync active translation from settings, but recover from stale numeric IDs.
        const hasConfiguredTranslation = translations.some(t => t.id === settings.defaultTranslation)
        const translationToUse = hasConfiguredTranslation
          ? settings.defaultTranslation
          : (translations[0]?.id ?? settings.defaultTranslation)
        useBibleStore.getState().setActiveTranslation(translationToUse)
      } catch (err) {
        console.error('[App] init failed:', err)
      }
    }
    init()

    // Subscribe to display change events (screen attach/detach)
    const unsubDisplay = window.api.display.onChanged(async () => {
      const displays = await window.api.display.list()
      setDisplays(displays)
    })

    // Auto-exit LIVE mode when output window is closed externally
    const unsubOutputClosed = window.api.output.onWindowClosed((payload) => {
      const { mode } = useAppStore.getState()
      if (mode === 'LIVE' && payload.role === 'live') {
        useAppStore.getState().setMode('PREP')
      }
    })

    // Nav commands from output window arrows
    const unsubNavAdvance = window.api.output.onNavAdvance(() => {
      usePlaylistStore.getState().advance()
    })
    const unsubNavPrevious = window.api.output.onNavPrevious(() => {
      usePlaylistStore.getState().previous()
    })

    return () => { unsubDisplay(); unsubOutputClosed(); unsubNavAdvance(); unsubNavPrevious() }
  }, [])

  useEffect(() => {
    const id = window.setInterval(async () => {
      if (autosaveInFlightRef.current) return
      const state = usePlaylistStore.getState()
      if (!state.playlist || !state.filePath || !state.isDirty) return

      autosaveInFlightRef.current = true
      try {
        const savedPath = await window.api.playlist.save(state.playlist, state.filePath)
        if (savedPath) {
          usePlaylistStore.getState().setFilePath(savedPath)
          usePlaylistStore.getState().markClean()
        }
      } catch (err) {
        console.error('[autosave] failed:', err)
      } finally {
        autosaveInFlightRef.current = false
      }
    }, AUTOSAVE_INTERVAL_MS)

    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden" style={{ background: 'var(--ui-bg)' }}>
      {/* Live mode indicator bar */}
      {mode === 'LIVE' && (
        <div className="flex-shrink-0 h-1 bg-live live-pulse" role="status" aria-label="Live mode active" />
      )}

      {/* Main layout */}
      <div className="flex-1 overflow-hidden">
        {mode === 'PREP' ? <PrepLayout /> : <LiveLayout />}
      </div>

      {/* Bible search overlay — rendered above both layouts */}
      {overlayMode !== 'closed' && <BibleSearchOverlay />}

      {/* Settings modal */}
      {settingsOpen && <SettingsModal />}
    </div>
  )
}
