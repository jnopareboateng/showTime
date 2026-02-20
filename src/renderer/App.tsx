import { useEffect } from 'react'
import { useAppStore } from './stores/app-store'
import { useBibleStore } from './stores/bible-store'
import { useDisplayStore } from './stores/display-store'
import { useKeyboard } from './hooks/use-keyboard'
import PrepLayout from './components/layout/PrepLayout'
import LiveLayout from './components/layout/LiveLayout'
import BibleSearchOverlay from './components/bible-search/BibleSearchOverlay'

export default function App(): JSX.Element {
  const mode       = useAppStore(s => s.mode)
  const setSettings = useAppStore(s => s.setSettings)
  const setTranslations = useBibleStore(s => s.setTranslations)
  const setDisplays = useDisplayStore(s => s.setDisplays)
  const overlayMode = useBibleStore(s => s.overlayMode)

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
    const unsubscribe = window.api.display.onChanged(async () => {
      const displays = await window.api.display.list()
      setDisplays(displays)
    })
    return unsubscribe
  }, [])

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden" style={{ background: '#0c0c14' }}>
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
    </div>
  )
}
