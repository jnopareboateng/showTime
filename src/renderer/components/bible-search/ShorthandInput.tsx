/**
 * ShorthandInput — state machine for keyboard-efficient Bible reference entry.
 *
 * User flow:
 *   BOOK phase:  Type "Joh" → autocomplete fires → select or Tab/Space to confirm
 *   CHAPTER phase: Type "3" → Tab/Space to advance
 *   VERSE phase:  Type "16" (or "16-20" for range) → Enter to send to output
 *
 * Space: advances phase only when book is unambiguously resolved.
 * Tab:   always advances phase if any resolution exists.
 * Escape: resets to BOOK phase.
 * Enter:  fires current verse/passage to output.
 */

import { useRef, useEffect, useCallback } from 'react'
import { useAppStore } from '../../stores/app-store'
import { useBibleStore } from '../../stores/bible-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useDisplayStore } from '../../stores/display-store'
import { BIBLE_SEARCH_DEBOUNCE_MS, BIBLE_AUTOCOMPLETE_MIN_CHARS } from '@shared/constants'
import type { BookAutocompleteResult, BiblePassage, Slide, BibleVerse } from '@shared/types'
import { createVerseSlides } from '../../utils/slide-factory'

interface Props {
  onClose: () => void
}

export default function ShorthandInput({ onClose }: Props): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const shorthand = useBibleStore(s => s.shorthand)
  const autocompleteResults = useBibleStore(s => s.autocompleteResults)
  const activeTranslation = useBibleStore(s => s.activeTranslation)
  const settings = useAppStore(s => s.settings)
  const setShorthand = useBibleStore(s => s.setShorthand)
  const resetShorthand = useBibleStore(s => s.resetShorthand)
  const setAutocompleteResults = useBibleStore(s => s.setAutocompleteResults)
  const setLastPassage = useBibleStore(s => s.setLastPassage)

  const setOutputState = useDisplayStore(s => s.setOutputState)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)

  useEffect(() => {
    inputRef.current?.focus()
  }, [shorthand.phase])

  // Debounced autocomplete for BOOK phase
  const triggerAutocomplete = useCallback((input: string): void => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (input.length < BIBLE_AUTOCOMPLETE_MIN_CHARS) {
      setAutocompleteResults([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      const results = await window.api.bible.bookAutocomplete(input)
      setAutocompleteResults(results)
    }, BIBLE_SEARCH_DEBOUNCE_MS)
  }, [setAutocompleteResults])

  const resolveBook = useCallback((result: BookAutocompleteResult): void => {
    setShorthand({ resolvedBook: result.book, phase: 'CHAPTER', bookInput: result.book.name })
    setAutocompleteResults([])
    inputRef.current?.focus()
  }, [setShorthand, setAutocompleteResults])

  const sendToOutput = useCallback(async (): Promise<void> => {
    const { resolvedBook, chapter, verse, verseEnd } = shorthand
    if (!resolvedBook || !chapter || !verse) return

    const end = verseEnd ?? verse
    let passage: BiblePassage | null

    if (end > verse) {
      passage = await window.api.bible.getPassage(activeTranslation, resolvedBook.id, chapter, verse, end)
    } else {
      const single = await window.api.bible.getVerse(activeTranslation, resolvedBook.id, chapter, verse)
      if (!single) return
      passage = {
        translation: activeTranslation,
        book: resolvedBook.name,
        bookId: resolvedBook.id,
        chapter,
        verseStart: verse,
        verseEnd: verse,
        verses: [single],
      }
    }

    if (!passage) return

    setLastPassage(passage)
    setOutputState('live')

    // Convert passage → slides and send first one immediately
    const slides = createVerseSlides(passage, null, {
      bodyFontScale: settings.projectionBodyFontScale,
      referenceFontScale: settings.projectionReferenceFontScale,
    })
    if (slides.length === 0) return
    setLiveSlide(slides[0]!)

    await window.api.output.showSlide({
      slideJson: JSON.stringify(slides[0]),
      transitionMs: 300,
      role: 'live',
    })

    onClose()
  }, [shorthand, activeTranslation, settings, setLastPassage, setOutputState, setLiveSlide, onClose])

  const handleKeyDown = useCallback(
    async (e: React.KeyboardEvent<HTMLInputElement>): Promise<void> => {
      const { phase, resolvedBook, chapter } = shorthand
      const value = (e.target as HTMLInputElement).value.trim()
      const isDelimiter = e.key === 'Tab' || (e.key === ' ' && phase !== 'VERSE')

      if (e.key === 'Escape') {
        e.preventDefault()
        resetShorthand()
        onClose()
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        if (phase === 'VERSE') {
          await sendToOutput()
        } else if (phase === 'CHAPTER' && value) {
          const ch = parseInt(value, 10)
          if (!isNaN(ch)) {
            setShorthand({ chapter: ch, phase: 'VERSE' })
            ;(e.target as HTMLInputElement).value = ''
          }
        }
        return
      }

      if (isDelimiter) {
        e.preventDefault()

        if (phase === 'BOOK') {
          // Try to advance with first autocomplete result
          const first = autocompleteResults[0]
          if (first) resolveBook(first)
          return
        }

        if (phase === 'CHAPTER') {
          const ch = parseInt(value, 10)
          if (!isNaN(ch) && resolvedBook) {
            setShorthand({ chapter: ch, phase: 'VERSE' })
            ;(e.target as HTMLInputElement).value = ''
          }
          return
        }

        // Space in VERSE phase — no action (allow normal typing)
        return
      }
    },
    [shorthand, autocompleteResults, resolveBook, resetShorthand, sendToOutput, setShorthand, onClose],
  )

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      const value = e.target.value
      const { phase } = shorthand

      if (phase === 'BOOK') {
        setShorthand({ bookInput: value, resolvedBook: null })
        triggerAutocomplete(value)
        return
      }

      if (phase === 'CHAPTER') {
        const ch = parseInt(value, 10)
        if (!isNaN(ch)) setShorthand({ chapter: ch })
        return
      }

      if (phase === 'VERSE') {
        // Support range: "16" or "16-20"
        const rangeMatch = value.match(/^(\d+)(?:-(\d+))?$/)
        if (rangeMatch) {
          const v = parseInt(rangeMatch[1]!, 10)
          const vEnd = rangeMatch[2] ? parseInt(rangeMatch[2], 10) : null
          setShorthand({ verse: v, verseEnd: vEnd })
        }
      }
    },
    [shorthand.phase, setShorthand, triggerAutocomplete],
  )

  const phaseLabel: Record<string, string> = {
    BOOK:    'Book',
    CHAPTER: 'Chapter',
    VERSE:   'Verse',
  }

  const placeholder: Record<string, string> = {
    BOOK:    'Type book name (e.g. Joh, Mat, Rom)',
    CHAPTER: 'Chapter number',
    VERSE:   'Verse (or range: 5-9)',
  }

  return (
    <div data-shorthand-overlay className="flex flex-col gap-2">
      {/* Phase breadcrumb */}
      <div className="flex items-center gap-1 text-xs text-gray-400">
        {(['BOOK', 'CHAPTER', 'VERSE'] as const).map((p, i) => (
          <span key={p} className="flex items-center gap-1">
            {i > 0 && <span className="text-gray-600">›</span>}
            <span className={shorthand.phase === p ? 'text-white font-semibold' : 'text-gray-500'}>
              {phaseLabel[p]}
              {p === 'BOOK' && shorthand.resolvedBook && (
                <span className="ml-1 text-live">{shorthand.resolvedBook.name}</span>
              )}
              {p === 'CHAPTER' && shorthand.chapter && (
                <span className="ml-1 text-live">{shorthand.chapter}</span>
              )}
            </span>
          </span>
        ))}
        <span className="ml-2 text-gray-500 font-mono text-xs">[{activeTranslation}]</span>
      </div>

      {/* Main input */}
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder[shorthand.phase]}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        className="w-full px-4 py-3 bg-gray-800 text-white text-lg rounded border border-gray-600
                   focus:border-trust focus:ring-1 focus:ring-trust transition-colors
                   placeholder-gray-500 font-mono"
      />

      {/* Book autocomplete dropdown */}
      {shorthand.phase === 'BOOK' && autocompleteResults.length > 0 && (
        <ul className="bg-gray-800 border border-gray-600 rounded overflow-hidden shadow-lg">
          {autocompleteResults.map((result, i) => (
            <li key={result.book.id}>
              <button
                onClick={() => resolveBook(result)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm text-left
                            hover:bg-gray-700 transition-colors
                            ${i === 0 ? 'bg-gray-750' : ''}`}
              >
                <span className="font-medium">{result.book.name}</span>
                <span className="text-gray-400 text-xs">
                  {result.book.testament} · {result.book.chapterCount} ch
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Hint */}
      <p className="text-xs text-gray-500">
        <kbd className="bg-gray-700 px-1 rounded">Tab</kbd> or{' '}
        <kbd className="bg-gray-700 px-1 rounded">Space</kbd> to advance ·{' '}
        <kbd className="bg-gray-700 px-1 rounded">Enter</kbd> to send ·{' '}
        <kbd className="bg-gray-700 px-1 rounded">Esc</kbd> to close
      </p>
    </div>
  )
}
