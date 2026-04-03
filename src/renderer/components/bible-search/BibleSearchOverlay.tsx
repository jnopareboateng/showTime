import { useEffect, useRef } from 'react'
import { useAppStore } from '../../stores/app-store'
import { useBibleStore } from '../../stores/bible-store'
import { useDisplayStore } from '../../stores/display-store'
import { createVerseSlides } from '../../utils/slide-factory'
import ShorthandInput from './ShorthandInput'

/**
 * Full-screen modal overlay for Bible search.
 * Sits above both PrepLayout and LiveLayout via App.tsx portal.
 *
 * Click outside or Escape closes it.
 * In LIVE mode it auto-focuses on open.
 */
export default function BibleSearchOverlay(): JSX.Element {
  const closeOverlay = useBibleStore(s => s.closeOverlay)
  const lastPassage  = useBibleStore(s => s.lastPassage)
  const activeTranslation = useBibleStore(s => s.activeTranslation)
  const settings = useAppStore(s => s.settings)
  const setOutputState = useDisplayStore(s => s.setOutputState)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)
  const overlayRef = useRef<HTMLDivElement>(null)

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent): void => {
    if (e.target === overlayRef.current) closeOverlay()
  }

  // Trap focus inside overlay
  useEffect(() => {
    const handle = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') closeOverlay()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [closeOverlay])

  return (
    <div
      ref={overlayRef}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]
                 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Bible verse search"
    >
      <div
        className="w-full max-w-xl mx-4 bg-gray-900 rounded-lg shadow-2xl border border-gray-700
                   overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
          <div className="flex items-center gap-2">
            <span className="text-trust font-semibold text-sm">Bible Search</span>
            <span className="text-xs text-gray-400">
              Shorthand: <code className="font-mono text-gray-300">Joh[Tab]3[Tab]16[Enter]</code>
            </span>
          </div>
          <button
            onClick={closeOverlay}
            className="text-gray-400 hover:text-white text-lg leading-none px-1"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Shorthand input */}
        <div className="p-4">
          <ShorthandInput onClose={closeOverlay} />
        </div>

        {/* Last sent passage — quick resend */}
        {lastPassage && (
          <div className="px-4 pb-4 border-t border-gray-800 pt-3">
            <p className="text-xs text-gray-400 mb-1">Last sent</p>
            <div className="bg-gray-800 rounded px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-sm font-mono text-white">
                {lastPassage.book} {lastPassage.chapter}:{lastPassage.verseStart}
                {lastPassage.verseEnd !== lastPassage.verseStart && `–${lastPassage.verseEnd}`}
                <span className="ml-2 text-gray-400">[{activeTranslation}]</span>
              </span>
              <button
                onClick={async () => {
                  const slides = createVerseSlides(lastPassage, null, {
                    bodyFontScale: settings.projectionBodyFontScale,
                    referenceFontScale: settings.projectionReferenceFontScale,
                  })
                  const slide = slides[0]
                  if (!slide) return
                  setOutputState('live')
                  setLiveSlide(slide)
                  await window.api.output.showSlide({
                    slideJson: JSON.stringify(slide),
                    transitionMs: 300,
                    role: 'live',
                  })
                  closeOverlay()
                }}
                className="text-xs px-2.5 py-1 bg-trust hover:bg-blue-500 text-white rounded transition-colors"
              >
                Re-send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
