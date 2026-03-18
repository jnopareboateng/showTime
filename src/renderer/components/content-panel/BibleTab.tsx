import { useState, useRef, useCallback, useEffect } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useBibleStore } from '../../stores/bible-store'
import { useDisplayStore } from '../../stores/display-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Select } from '../ui/select'
import { createVerseSlides } from '../../utils/slide-factory'
import type { BibleBook, BiblePassage, BibleSearchResult, BookAutocompleteResult } from '@shared/types'
import type { BibleItem } from '@shared/types'
import type { Slide } from '@shared/types'

type SearchMode = 'reference' | 'fulltext'

/**
 * BibleTab — inline Scripture search panel, always visible in the content panel.
 *
 * Reference mode:
 *   Single text field — user types the whole reference freely.
 *   e.g. "Matthew 5:9"  "Joh 3 16"  "1 Cor 13:4-7"
 *   Book name autocomplete uses ghost text while typing the book.
 *   Tab confirms the top suggestion and keeps the cursor in the SAME input —
 *   no field-switching, no phase resets.
 *   Enter sends when chapter + verse are resolved.
 *
 * Fulltext mode:
 *   FTS5 search across all verses. Results shown inline.
 *
 * Both modes share: Send to Output (IPC) + Add to Service (store).
 */
export default function BibleTab(): JSX.Element {
  const activeTranslation    = useBibleStore(s => s.activeTranslation)
  const translations         = useBibleStore(s => s.translations)
  const lastPassage          = useBibleStore(s => s.lastPassage)
  const collection           = useBibleStore(s => s.collection)
  const setActiveTranslation = useBibleStore(s => s.setActiveTranslation)
  const setLastPassage       = useBibleStore(s => s.setLastPassage)
  const addToCollection      = useBibleStore(s => s.addToCollection)
  const removeFromCollection = useBibleStore(s => s.removeFromCollection)
  const reorderCollection    = useBibleStore(s => s.reorderCollection)
  const clearCollection      = useBibleStore(s => s.clearCollection)
  const setOutputState       = useDisplayStore(s => s.setOutputState)
  const setLiveSlide         = useDisplayStore(s => s.setLiveSlide)
  const setAdHocScripture    = useDisplayStore(s => s.setAdHocScripture)
  const playlist             = usePlaylistStore(s => s.playlist)
  const setPlaylist          = usePlaylistStore(s => s.setPlaylist)
  const updatePlaylist       = usePlaylistStore(s => s.updatePlaylist)

  const [mode, setMode] = useState<SearchMode>('reference')
  const prevTranslationRef = useRef(activeTranslation)

  useEffect(() => {
    const previous = prevTranslationRef.current
    prevTranslationRef.current = activeTranslation
    if (previous === activeTranslation) return
    if (!lastPassage) return

    void (async () => {
      const passage = await fetchPassage(
        activeTranslation,
        lastPassage.bookId,
        lastPassage.chapter,
        lastPassage.verseStart,
        lastPassage.verseEnd,
      )
      if (!passage) return
      setLastPassage(passage)
      setOutputState('live')
      const slides = createVerseSlides(passage)
      if (!slides[0]) return
      setLiveSlide(slides[0])
      await window.api.output.showSlide({
        slideJson: JSON.stringify(slides[0]),
        transitionMs: 300,
        role: 'live',
      })
    })()
  }, [activeTranslation, lastPassage, setLastPassage, setOutputState, setLiveSlide])

  return (
    <div className="h-full flex" style={{ overflow: 'hidden' }}>

      {/* ── Left: search panel ────────────────────────────────────────── */}
      <div
        className="flex flex-col"
        style={{
          width: '380px',
          flexShrink: 0,
          borderRight: '1px solid var(--ui-border)',
          padding: '12px',
          gap: '10px',
          overflow: 'hidden',
        }}
      >
        {/* Header row: mode toggle + translation */}
        <div className="flex items-center justify-between gap-2" style={{ flexShrink: 0 }}>
          <div
            className="flex rounded overflow-hidden"
            style={{ border: '1px solid var(--ui-input-border)' }}
          >
            {(['reference', 'fulltext'] as SearchMode[]).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="px-3 py-1 transition-all"
                style={{
                  background: mode === m ? 'var(--ui-accent-bg)' : 'var(--ui-input-bg)',
                  color: mode === m ? 'var(--ui-accent-text)' : 'var(--ui-card-muted)',
                  borderRight: m === 'reference' ? '1px solid var(--ui-input-border)' : 'none',
                  fontSize: '10px',
                  fontWeight: mode === m ? 600 : 400,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                {m === 'reference' ? 'Reference' : 'Search'}
              </button>
            ))}
          </div>

          <Select
            value={activeTranslation}
            onChange={e => setActiveTranslation(e.target.value)}
            className="font-mono"
          >
            {translations.map(t => (
              <option key={t.id} value={t.id}>{t.shortName ?? t.id}</option>
            ))}
          </Select>
        </div>

        {/* Search area */}
        <div className="flex-1 overflow-y-auto">
          {mode === 'reference' ? (
            <ReferenceSearch
              activeTranslation={activeTranslation}
              playlist={playlist}
              setPlaylist={setPlaylist}
              updatePlaylist={updatePlaylist}
              setLastPassage={setLastPassage}
              setOutputState={setOutputState}
              setLiveSlide={setLiveSlide}
              addToCollection={addToCollection}
              setAdHocScripture={setAdHocScripture}
            />
          ) : (
            <FulltextSearch
              activeTranslation={activeTranslation}
              playlist={playlist}
              setPlaylist={setPlaylist}
              updatePlaylist={updatePlaylist}
              setLastPassage={setLastPassage}
              setOutputState={setOutputState}
              setLiveSlide={setLiveSlide}
              addToCollection={addToCollection}
              setAdHocScripture={setAdHocScripture}
            />
          )}
        </div>
      </div>

      {/* ── Right: last-sent panel ───────────────────────────────────── */}
      <ScriptureSidePanel
        activeTranslation={activeTranslation}
        collection={collection}
        playlist={playlist}
        setPlaylist={setPlaylist}
        updatePlaylist={updatePlaylist}
        removeFromCollection={removeFromCollection}
        reorderCollection={reorderCollection}
        clearCollection={clearCollection}
        setOutputState={setOutputState}
        setLiveSlide={setLiveSlide}
      />
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Shared prop types
   ───────────────────────────────────────────────────────────────────────── */

type Playlist = ReturnType<typeof usePlaylistStore.getState>['playlist']

interface SharedProps {
  activeTranslation: string
  playlist: Playlist
  setPlaylist: (playlist: NonNullable<Playlist>, filePath?: string) => void
  updatePlaylist: (p: { items: ReturnType<typeof usePlaylistStore.getState>['playlist'] extends null ? never[] : any[] }) => void
  setLastPassage: (p: BiblePassage | null) => void
  setOutputState: (s: 'live' | 'blackout' | 'white' | 'logo' | 'clear') => void
  setLiveSlide: (s: Slide | null) => void
  addToCollection: (passage: BiblePassage) => void
  setAdHocScripture: (value: boolean) => void
}

/* ─────────────────────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────────────────────── */

/** Extract the part of inputValue AFTER the book name (chapter + verse string). */
function afterBook(inputValue: string, bookName: string): string {
  const prefix = bookName.toLowerCase()
  const lower  = inputValue.toLowerCase()
  if (!lower.startsWith(prefix)) return inputValue
  return inputValue.slice(bookName.length).trimStart()
}

/** Parse chapter + optional verse from a string like "5:9", "5 9", "5:9-12" */
function parseChapterVerse(s: string): { chapter: number | null; verse: number | null; verseEnd: number | null } {
  const m = s.trim().match(/^(\d+)(?:[:\s]+(\d+)(?:\s*[-–]\s*(\d+))?)?$/)
  if (!m) return { chapter: null, verse: null, verseEnd: null }
  return {
    chapter: parseInt(m[1]!, 10),
    verse:   m[2] ? parseInt(m[2], 10) : null,
    verseEnd: m[3] ? parseInt(m[3], 10) : null,
  }
}

async function fetchPassage(
  translation: string,
  bookId: number,
  chapter: number,
  verse: number,
  verseEnd: number | null,
): Promise<BiblePassage | null> {
  const end = verseEnd ?? verse
  if (end > verse) {
    return window.api.bible.getPassage(translation, bookId, chapter, verse, end)
  }
  const single = await window.api.bible.getVerse(translation, bookId, chapter, verse)
  if (!single) return null
  return {
    translation,
    book: single.book,
    bookId: single.bookId,
    chapter,
    verseStart: verse,
    verseEnd: verse,
    verses: [single],
  }
}

function buildBibleItem(passage: BiblePassage, activeTranslation: string): BibleItem {
  const label = `${passage.book} ${passage.chapter}:${passage.verseStart}${
    passage.verseEnd !== passage.verseStart ? `–${passage.verseEnd}` : ''
  } (${passage.translation})`
  return {
    id: `bible-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: 'bible',
    passage,
    translation: activeTranslation,
    label,
    themeOverride: null,
    slides: createVerseSlides(passage),
  }
}

/* ─────────────────────────────────────────────────────────────────────────
   Reference mode — single free-text input
   ───────────────────────────────────────────────────────────────────────── */

/**
 * Sort autocomplete results by prefix-match quality so the most likely
 * book always appears first.
 * Priority: exact alias > exact name > name-starts-with > alias-starts-with > canonical
 */
function rankSuggestions(results: BookAutocompleteResult[], input: string): BookAutocompleteResult[] {
  const lc = input.toLowerCase()
  const score = (r: BookAutocompleteResult): number => {
    const nameLc  = r.book.name.toLowerCase()
    const aliasLc = r.matchedAlias.toLowerCase()
    if (aliasLc === lc)         return 0
    if (nameLc  === lc)         return 1
    if (nameLc.startsWith(lc))  return 2
    if (aliasLc.startsWith(lc)) return 3
    return 100 + r.book.id        // fallback — canonical order
  }
  return [...results].sort((a, b) => {
    const d = score(a) - score(b)
    return d !== 0 ? d : a.book.id - b.book.id
  })
}

function ReferenceSearch({
  activeTranslation, playlist, setPlaylist, updatePlaylist, setLastPassage, setOutputState, setLiveSlide, addToCollection, setAdHocScripture,
}: SharedProps): JSX.Element {
  const inputRef    = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [inputValue,   setInputValue]   = useState('')
  const [resolvedBook, setResolvedBook] = useState<BibleBook | null>(null)
  const [suggestions,  setSuggestions]  = useState<BookAutocompleteResult[]>([])
  const [status,       setStatus]       = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')
  const [errorMsg,     setErrorMsg]     = useState('')

  // Derived: parse chapter/verse from the part of input AFTER the book name
  const tail = resolvedBook ? afterBook(inputValue, resolvedBook.name) : ''
  const { chapter, verse, verseEnd } = parseChapterVerse(tail)
  const canSend = Boolean(resolvedBook && chapter && verse)

  // Ghost-text: if top suggestion's name is a prefix extension of current input, show the rest
  const ghostSuffix = (!resolvedBook && suggestions.length > 0)
    ? (() => {
        const top = suggestions[0]!
        const lc  = inputValue.toLowerCase()
        if (top.book.name.toLowerCase().startsWith(lc) && lc.length > 0) {
          return top.book.name.slice(inputValue.length)
        }
        return ''
      })()
    : ''

  useEffect(() => { inputRef.current?.focus() }, [])

  const addToService = useCallback(async (passage: BiblePassage): Promise<void> => {
    let target = playlist
    if (!target) {
      const created = await window.api.playlist.new()
      setPlaylist(created)
      target = created
    }
    updatePlaylist({ items: [...target.items, buildBibleItem(passage, activeTranslation)] })
  }, [playlist, setPlaylist, updatePlaylist, activeTranslation])

  /**
   * Core send — takes `book` as an explicit argument so there is zero
   * stale-closure risk regardless of when it is called.
   */
  const sendPassage = useCallback(async (
    book: BibleBook,
    shouldAddToService: boolean,
    ch: number,
    v: number,
    ve: number | null,
  ) => {
    setStatus('loading')
    setErrorMsg('')
    try {
      const passage = await fetchPassage(activeTranslation, book.id, ch, v, ve)
      if (!passage) {
        setStatus('error')
        setErrorMsg(`${book.name} ${ch}:${v} not found in ${activeTranslation}`)
        return
      }
      setLastPassage(passage)
      if (!shouldAddToService) {
        setOutputState('live')
        setAdHocScripture(true)
        const slides = createVerseSlides(passage)
        if (slides[0]) {
          setLiveSlide(slides[0])
          await window.api.output.showSlide({ slideJson: JSON.stringify(slides[0]), transitionMs: 300, role: 'live' })
        }
        setStatus('sent')
        setTimeout(() => setStatus('idle'), 1500)
      } else {
        await addToService(passage)  // outer callback from useCallback
        setStatus('sent')
        setTimeout(() => {
          setStatus('idle')
          const bookPrefix = book.name + ' '
          setInputValue(bookPrefix)
          setTimeout(() => {
            if (inputRef.current) {
              inputRef.current.focus()
              inputRef.current.setSelectionRange(bookPrefix.length, bookPrefix.length)
            }
          }, 0)
        }, 1000)
      }
    } catch (err) {
      console.error('[BibleTab]', err)
      setStatus('error')
      setErrorMsg('Error fetching verse')
    }
  }, [activeTranslation, addToService, setLastPassage, setOutputState, setLiveSlide, setAdHocScripture])

  const prevTranslationRef = useRef(activeTranslation)
  useEffect(() => {
    const previous = prevTranslationRef.current
    prevTranslationRef.current = activeTranslation
    if (previous === activeTranslation) return
    if (!resolvedBook || !chapter || !verse) return
    if (status === 'loading') return
    void sendPassage(resolvedBook, false, chapter, verse, verseEnd)
  }, [activeTranslation, resolvedBook, chapter, verse, verseEnd, status, sendPassage])

  /**
   * Run autocomplete with debounce.
   * Optional `onResults` callback fires after state is set — used for auto-resolve.
   */
  const runAutocomplete = useCallback((bookPart: string, onResults?: (r: BookAutocompleteResult[]) => void) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (bookPart.length < 2) { setSuggestions([]); return }
    debounceRef.current = setTimeout(async () => {
      try {
        const raw    = await window.api.bible.bookAutocomplete(bookPart)
        const ranked = rankSuggestions(raw, bookPart)
        setSuggestions(ranked)
        onResults?.(ranked)
      } catch { setSuggestions([]) }
    }, 80)
  }, [])

  /** Accept a book suggestion and optionally preserve already-typed chapter/verse tail. */
  const acceptSuggestion = useCallback((result: BookAutocompleteResult, preserveTail = '') => {
    const newVal = result.book.name + ' ' + preserveTail
    setResolvedBook(result.book)
    setInputValue(newVal)
    setSuggestions([])
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus()
        inputRef.current.setSelectionRange(newVal.length, newVal.length)
      }
    }, 0)
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setInputValue(val)
    setStatus('idle')
    setErrorMsg('')

    if (resolvedBook) {
      // Backspaced into book name → unresolve
      if (!val.toLowerCase().startsWith(resolvedBook.name.toLowerCase())) {
        setResolvedBook(null)
        runAutocomplete(val.trim())
      }
      return
    }

    // Detect "BookName 3..." pattern — user has started typing chapter
    const withDigit = val.match(/^([A-Za-z][A-Za-z0-9 ]*?)\s+(\d.*)$/)
    if (withDigit) {
      const bookPart = withDigit[1]!.trim()
      const chapTail = withDigit[2]!
      runAutocomplete(bookPart, (ranked) => {
        if (ranked.length === 0) return
        const top = ranked[0]!
        const lc  = bookPart.toLowerCase()
        // Auto-resolve if the top result clearly matches (name starts with input)
        if (top.book.name.toLowerCase().startsWith(lc) || top.matchedAlias.toLowerCase() === lc) {
          const finalVal = top.book.name + ' ' + chapTail
          setResolvedBook(top.book)
          setInputValue(finalVal)
          setSuggestions([])
          setTimeout(() => {
            if (inputRef.current) {
              inputRef.current.focus()
              inputRef.current.setSelectionRange(finalVal.length, finalVal.length)
            }
          }, 0)
        }
      })
      return
    }

    runAutocomplete(val.trim())
  }, [resolvedBook, runAutocomplete])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    // Tab: accept top suggestion
    if (e.key === 'Tab' && !resolvedBook && suggestions.length > 0) {
      e.preventDefault()
      acceptSuggestion(suggestions[0]!)
      return
    }

    if (e.key === 'Escape') {
      setInputValue('')
      setResolvedBook(null)
      setSuggestions([])
      setStatus('idle')
      setErrorMsg('')
      return
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      const currentVal = inputRef.current?.value ?? inputValue

      if (resolvedBook) {
        // Book already resolved — parse tail and send
        const cvTail = afterBook(currentVal, resolvedBook.name)
        const parsed = parseChapterVerse(cvTail)
        if (parsed.chapter && parsed.verse) {
          void sendPassage(resolvedBook, false, parsed.chapter, parsed.verse, parsed.verseEnd)
        }
        return
      }

      // Book NOT yet resolved — auto-resolve from top suggestion then send
      const top = suggestions[0]
      if (!top) return
      const m      = currentVal.match(/^[A-Za-z][A-Za-z0-9 ]*?\s+(\d.*)$/)
      const chTail = m ? m[1]! : ''
      const parsed = parseChapterVerse(chTail)
      if (parsed.chapter && parsed.verse) {
        const finalVal = top.book.name + ' ' + chTail
        setResolvedBook(top.book)
        setInputValue(finalVal)
        setSuggestions([])
        void sendPassage(top.book, false, parsed.chapter, parsed.verse, parsed.verseEnd)
      }
    }
  }, [suggestions, resolvedBook, acceptSuggestion, inputValue, sendPassage])

  const inputBorderColor = status === 'error' ? '#EF4444' : status === 'sent' ? '#10B981' : undefined

  return (
    <div className="flex flex-col gap-3">
      {/* Input with inline ghost-text completion */}
      <div className="relative">
        {/* Ghost layer — shows the completion suffix behind the input */}
        {ghostSuffix && (
          <div
            aria-hidden
            style={{
              position: 'absolute', inset: 0,
              padding: '10px 12px',
              display: 'flex', alignItems: 'center',
              pointerEvents: 'none',
              fontSize: '14px',
              background: 'var(--ui-input-bg)',
              borderRadius: '6px',
              border: '1px solid var(--ui-input-border)',
              whiteSpace: 'pre',
              overflow: 'hidden',
            }}
          >
            <span style={{ color: 'transparent' }}>{inputValue}</span>
            <span style={{ color: 'var(--ui-input-placeholder)' }}>{ghostSuffix}</span>
          </div>
        )}
        <Input
          ref={inputRef}
          autoComplete="off"
          spellCheck={false}
          value={inputValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="e.g.  John 3:16  ·  Mat 5:9  ·  1 Cor 13:4"
          className="w-full px-3 py-2.5 rounded text-sm transition-all"
          style={{
            background: ghostSuffix ? 'transparent' : 'var(--ui-input-bg)',
            border: `1px solid ${inputBorderColor ?? 'var(--ui-input-border)'}`,
            color: 'var(--ui-input-text)',
            outline: 'none',
            position: 'relative',
            zIndex: 1,
          }}
          onFocus={e => { if (!inputBorderColor) (e.target as HTMLInputElement).style.borderColor = '#2563EB' }}
          onBlur={e  => { if (!inputBorderColor) (e.target as HTMLInputElement).style.borderColor = 'var(--ui-input-border)' }}
        />

        {/* Book-resolved badge */}
        {resolvedBook && (
          <div
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center px-1.5 py-0.5 rounded"
            style={{ background: 'var(--ui-accent-bg)', border: '1px solid var(--ui-accent-border)', zIndex: 2 }}
          >
            <span style={{ fontSize: '9px', color: 'var(--ui-accent-text)', fontFamily: "'SF Mono', Menlo, monospace" }}>
              {resolvedBook.name}
            </span>
          </div>
        )}
      </div>

      {/* Parsed reference pills */}
      {(resolvedBook || chapter) && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {resolvedBook && (
            <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'var(--ui-accent-bg)', color: 'var(--ui-accent-text)' }}>
              {resolvedBook.name}
            </span>
          )}
          {chapter && (
            <>
              <span style={{ color: 'var(--ui-card-muted)', fontSize: '10px' }}>·</span>
              <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'var(--ui-panel-2)', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}>
                Ch {chapter}
              </span>
            </>
          )}
          {verse && (
            <>
              <span style={{ color: 'var(--ui-card-muted)', fontSize: '10px' }}>·</span>
              <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ background: 'var(--ui-panel-2)', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}>
                v {verse}{verseEnd ? `-${verseEnd}` : ''}
              </span>
            </>
          )}
        </div>
      )}

      {/* Hint */}
      <p style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", lineHeight: 1.7 }}>
        <span style={{ color: 'var(--ui-card-text)' }}>↹</span> confirm book ·{' '}
        <span style={{ color: 'var(--ui-card-text)' }}>Enter</span> send ·{' '}
        <span style={{ color: 'var(--ui-card-text)' }}>Esc</span> clear
      </p>

      {/* Error */}
      {status === 'error' && errorMsg && (
        <p style={{ fontSize: '11px', color: '#EF4444', lineHeight: 1.5 }}>{errorMsg}</p>
      )}

      {/* Send buttons — shown when a full reference is ready */}
      {canSend && resolvedBook && chapter && verse && (
        <div className="flex gap-2">
          <Button
            onMouseDown={e => { e.preventDefault(); void sendPassage(resolvedBook, false, chapter, verse, verseEnd) }}
            disabled={status === 'loading'}
            className="flex-1 py-2"
            variant="default"
          >
            {status === 'loading' ? '…' : status === 'sent' ? '✓ Sent' : 'Send to Output'}
          </Button>
          <Button
            onMouseDown={e => {
              e.preventDefault()
              void (async () => {
                const fetched = await fetchPassage(activeTranslation, resolvedBook.id, chapter, verse, verseEnd)
                if (fetched) addToCollection(fetched)
              })()
            }}
            disabled={status === 'loading'}
            className="flex-1 py-2"
            variant="secondary"
            title="Add this verse to scripture collection"
          >
            + Add to Collection
          </Button>
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Fulltext search: FTS5 across all verses
   ───────────────────────────────────────────────────────────────────────── */

function FulltextSearch(props: SharedProps): JSX.Element {
  const { activeTranslation, setLastPassage, setOutputState, setLiveSlide, addToCollection } = props
  const [query,   setQuery]   = useState('')
  const [results, setResults] = useState<BibleSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (q.trim().length < 3) { setResults([]); return }
    setLoading(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await window.api.bible.search(q.trim(), activeTranslation)
        setResults(r.slice(0, 20))
      } finally {
        setLoading(false)
      }
    }, 300)
  }

  const toPassage = (r: BibleSearchResult): BiblePassage => ({
    translation: r.verse.translation,
    book: r.verse.book,
    bookId: r.verse.bookId,
    chapter: r.verse.chapter,
    verseStart: r.verse.verse,
    verseEnd: r.verse.verse,
    verses: [r.verse],
  })

  const sendResult = async (r: BibleSearchResult): Promise<void> => {
    const passage = toPassage(r)
    setLastPassage(passage)
    setOutputState('live')
    const slides = createVerseSlides(passage)
    if (slides[0]) {
      setLiveSlide(slides[0])
      await window.api.output.showSlide({ slideJson: JSON.stringify(slides[0]), transitionMs: 300, role: 'live' })
    }
  }

  return (
    <div className="flex flex-col gap-2 h-full">
      <Input
        placeholder="Search verses by text…"
        value={query}
        onChange={e => { setQuery(e.target.value); search(e.target.value) }}
        className="w-full"
      />
      <p style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}>
        Type 3+ characters to search
      </p>

      <div className="flex-1 overflow-y-auto flex flex-col gap-1">
        {loading && <p style={{ fontSize: '11px', color: 'var(--ui-card-muted)', textAlign: 'center', padding: '12px 0' }}>Searching…</p>}
        {!loading && query.length >= 3 && results.length === 0 && (
          <p style={{ fontSize: '11px', color: 'var(--ui-card-muted)', textAlign: 'center', padding: '12px 0' }}>No results</p>
        )}
        {results.map((r, i) => (
          <div key={i} className="rounded px-2.5 py-2" style={{ background: 'var(--ui-card-bg)', border: '1px solid var(--ui-card-border)' }}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p style={{ fontSize: '10px', color: '#5a7a9a', fontFamily: "'SF Mono', Menlo, monospace", marginBottom: '2px' }}>
                  {r.verse.book} {r.verse.chapter}:{r.verse.verse}
                </p>
                <p style={{ fontSize: '11px', color: 'var(--ui-card-text)', lineHeight: 1.5 }} className="line-clamp-2">
                  {r.verse.text}
                </p>
              </div>
              <div className="flex flex-col gap-1 flex-shrink-0">
                <Button
                  onClick={() => void sendResult(r)}
                  className="px-2 py-0.5"
                  size="sm"
                >Send</Button>
                <Button
                  onClick={() => addToCollection(toPassage(r))}
                  className="px-2 py-0.5"
                  size="sm"
                  variant="secondary"
                >+ Collect</Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────
   Last-sent + collection panel (right side)
   ───────────────────────────────────────────────────────────────────────── */
function ScriptureSidePanel({
  activeTranslation,
  collection,
  playlist,
  setPlaylist,
  updatePlaylist,
  removeFromCollection,
  reorderCollection,
  clearCollection,
  setOutputState,
  setLiveSlide,
}: {
  activeTranslation: string
  collection: BiblePassage[]
  playlist: Playlist
  setPlaylist: SharedProps['setPlaylist']
  updatePlaylist: SharedProps['updatePlaylist']
  removeFromCollection: (index: number) => void
  reorderCollection: (fromIndex: number, toIndex: number) => void
  clearCollection: () => void
  setOutputState: SharedProps['setOutputState']
  setLiveSlide: SharedProps['setLiveSlide']
}): JSX.Element {
  const lastPassage = useBibleStore(s => s.lastPassage)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const resend = async (): Promise<void> => {
    if (!lastPassage?.verses[0]) return
    setOutputState('live')
    const slides = createVerseSlides(lastPassage)
    if (slides[0]) {
      setLiveSlide(slides[0])
      await window.api.output.showSlide({ slideJson: JSON.stringify(slides[0]), transitionMs: 300, role: 'live' })
    }
  }

  const addAllToService = async (): Promise<void> => {
    if (collection.length === 0) return
    let target = playlist
    if (!target) {
      const created = await window.api.playlist.new()
      setPlaylist(created)
      target = created
    }
    const items = [
      ...target.items,
      ...collection.map(passage => buildBibleItem(passage, activeTranslation)),
    ]
    updatePlaylist({ items })
  }

  const handleCollectionDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const fromIndex = collection.findIndex((_, i) => String(i) === String(active.id))
    const toIndex = collection.findIndex((_, i) => String(i) === String(over.id))
    if (fromIndex < 0 || toIndex < 0) return
    reorderCollection(fromIndex, toIndex)
  }

  return (
    <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto">
      <p style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase' }}>
        Last Sent
      </p>
      {lastPassage ? (
        <div className="rounded p-3" style={{ background: 'var(--ui-card-bg)', border: '1px solid var(--ui-card-border)' }}>
          <p className="font-semibold mb-1" style={{ fontSize: '12px', color: 'var(--ui-card-text)', fontFamily: "'SF Mono', Menlo, monospace" }}>
            {lastPassage.book} {lastPassage.chapter}:{lastPassage.verseStart}
            {lastPassage.verseEnd !== lastPassage.verseStart && `-${lastPassage.verseEnd}`}
            <span style={{ color: 'var(--ui-card-muted)', fontWeight: 400 }}>{' '}{lastPassage.translation}</span>
          </p>
          {lastPassage.verses[0] && (
            <p style={{ fontSize: '11px', color: 'var(--ui-card-text)', lineHeight: 1.6, marginBottom: '10px' }} className="line-clamp-4">
              {lastPassage.verses[0].text}
            </p>
          )}
          <Button
            onClick={() => void resend()}
            className="w-full py-1.5 text-[10px]"
          >
            Re-send to Output
          </Button>
        </div>
      ) : (
        <div className="rounded p-3 flex items-center justify-center" style={{ background: 'var(--ui-card-bg)', border: '1px solid var(--ui-card-border)' }}>
          <p style={{ fontSize: '11px', color: 'var(--ui-card-muted)', textAlign: 'center' }}>No verse sent yet</p>
        </div>
      )}

      <p style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase' }}>
        Scripture Collection
      </p>
      <div className="rounded p-2 flex flex-col gap-2 min-h-[140px]" style={{ background: 'var(--ui-card-bg)', border: '1px solid var(--ui-card-border)' }}>
        {collection.length === 0 ? (
          <p style={{ fontSize: '11px', color: 'var(--ui-card-muted)', textAlign: 'center', padding: '8px 0' }}>
            No collected passages
          </p>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleCollectionDragEnd}>
            <SortableContext items={collection.map((_, index) => String(index))} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-1.5">
                {collection.map((passage, index) => (
                  <CollectionRow
                    key={`${passage.bookId}-${passage.chapter}-${passage.verseStart}-${passage.translation}-${index}`}
                    id={String(index)}
                    label={`${passage.book} ${passage.chapter}:${passage.verseStart}${passage.verseEnd !== passage.verseStart ? `-${passage.verseEnd}` : ''} (${passage.translation})`}
                    onRemove={() => removeFromCollection(index)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
        <div className="flex gap-2 mt-1">
          <Button
            variant="secondary"
            className="flex-1 py-1.5"
            disabled={collection.length === 0}
            onClick={() => void addAllToService()}
          >
            Add All to Service
          </Button>
          <Button
            variant="ghost"
            className="flex-1 py-1.5"
            disabled={collection.length === 0}
            onClick={clearCollection}
          >
            Clear
          </Button>
        </div>
      </div>
    </div>
  )
}

function CollectionRow({
  id,
  label,
  onRemove,
}: {
  id: string
  label: string
  onRemove: () => void
}): JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      className="flex items-center gap-2 px-2 py-1.5 rounded"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        background: isOver ? 'rgba(16,185,129,0.12)' : 'var(--ui-panel-2)',
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <button
        type="button"
        className="cursor-grab active:cursor-grabbing"
        style={{ color: 'var(--ui-card-muted)' }}
        {...attributes}
        {...listeners}
        aria-label="Drag passage"
      >
        ⋮⋮
      </button>
      <span className="flex-1 truncate" style={{ fontSize: '10px', color: 'var(--ui-card-text)' }}>
        {label}
      </span>
      <Button variant="ghost" size="sm" onClick={onRemove}>Remove</Button>
    </div>
  )
}
