import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '../../stores/app-store'
import { useBibleStore } from '../../stores/bible-store'
import { useDisplayStore } from '../../stores/display-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Select } from '../ui/select'
import { createVerseSlides } from '../../utils/slide-factory'
import type { BibleBook, BiblePassage, BibleSearchResult, BookAutocompleteResult } from '@shared/types'

type SearchMode = 'reference' | 'fulltext'

export default function BibleTab(): JSX.Element {
  const appMode = useAppStore(s => s.mode)
  const settings = useAppStore(s => s.settings)
  const activeTranslation = useBibleStore(s => s.activeTranslation)
  const translations = useBibleStore(s => s.translations)
  const lastPassage = useBibleStore(s => s.lastPassage)
  const setActiveTranslation = useBibleStore(s => s.setActiveTranslation)
  const setLastPassage = useBibleStore(s => s.setLastPassage)
  const playlist = usePlaylistStore(s => s.playlist)
  const setPlaylist = usePlaylistStore(s => s.setPlaylist)
  const updatePlaylist = usePlaylistStore(s => s.updatePlaylist)
  const setOutputState = useDisplayStore(s => s.setOutputState)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)

  const [mode, setMode] = useState<SearchMode>('reference')
  const [chapterPassage, setChapterPassage] = useState<BiblePassage | null>(null)

  const outputState = useDisplayStore(s => s.outputState)

  useEffect(() => {
    if (!lastPassage) {
      setChapterPassage(null)
      return
    }

    let isMounted = true

    // Fetch chapter for side panel
    void window.api.bible
      .getPassage(activeTranslation, lastPassage.bookId, lastPassage.chapter, 1, 200)
      .then(passage => {
        if (isMounted) setChapterPassage(passage)
      })
      .catch(() => {
        if (isMounted) setChapterPassage(null)
      })

    // If active translation changes while a verse is LIVE, push the new translation live
    if (appMode === 'LIVE' && outputState === 'live' && lastPassage.translation !== activeTranslation) {
      void window.api.bible
        .getPassage(activeTranslation, lastPassage.bookId, lastPassage.chapter, lastPassage.verseStart, lastPassage.verseEnd)
        .then(newPassage => {
          if (isMounted && newPassage) {
            void pushPassageLive(newPassage, false)
          }
        })
    }

    return () => { isMounted = false }
  }, [activeTranslation, lastPassage, appMode, outputState])

  const pushPassageLive = async (passage: BiblePassage, addToService = false): Promise<void> => {
    setLastPassage(passage)

    const slides = createVerseSlides(passage, null, {
      bodyFontScale: settings.projectionBodyFontScale,
      referenceFontScale: settings.projectionReferenceFontScale,
    })
    if (slides[0]) {
      setLiveSlide(slides[0])
      if (appMode === 'LIVE') {
        setOutputState('live')
        await window.api.output.showSlide({
          slideJson: JSON.stringify(slides[0]),
          transitionMs: 300,
          role: 'live',
        })
      }
    }

    if (addToService) {
      const item = buildBibleItem(passage)
      let target = playlist
      if (!target) {
        target = await window.api.playlist.new()
        setPlaylist(target)
      }

      const isDuplicate = target.items.some((i: any) =>
        i.type === 'bible' &&
        i.passage?.bookId === passage.bookId &&
        i.passage?.chapter === passage.chapter &&
        i.passage?.verseStart === passage.verseStart &&
        i.passage?.verseEnd === passage.verseEnd &&
        i.translation === passage.translation
      )

      if (!isDuplicate) {
        updatePlaylist({ items: [...target.items, item] })
      }
    }
  }

  return (
    <div className="h-full flex overflow-hidden">
      <div
        className="shrink-0 border-r border-[#1f2937] p-3 flex flex-col gap-3 overflow-hidden"
        style={{ width: '340px', background: '#0a0e17' }}
      >
        <div className="rounded-xl p-3 flex flex-col gap-3 border border-[#1f2937] bg-[#121826]">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle>Scripture</SectionTitle>

            <Select
              value={activeTranslation}
              onChange={e => setActiveTranslation(e.target.value)}
              className="h-9 min-w-[80px] px-2 text-[12px] font-bold bg-[#010307] border-[#1e293b]"
            >
              {translations.map(translation => (
                <option key={translation.id} value={translation.id}>
                  {translation.shortName ?? translation.id}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex rounded-lg overflow-hidden border border-[#24324f]">
            {(['reference', 'fulltext'] as SearchMode[]).map(currentMode => (
              <button
                key={currentMode}
                type="button"
                onClick={() => setMode(currentMode)}
                className="flex-1 px-4 py-2 text-[11px] font-bold uppercase tracking-widest transition-all"
                style={{
                  background: mode === currentMode ? '#1e40af' : 'transparent',
                  color: mode === currentMode ? '#ffffff' : '#64748b',
                }}
              >
                {currentMode === 'reference' ? 'Reference' : 'Search'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {mode === 'reference' ? (
            <ReferenceSearch
              activeTranslation={activeTranslation}
              appMode={appMode}
              pushPassageLive={pushPassageLive}
            />
          ) : (
            <FulltextSearch
              activeTranslation={activeTranslation}
              pushPassageLive={pushPassageLive}
            />
          )}
        </div>
      </div>

      <ScriptureSidePanel
        activeTranslation={activeTranslation}
        chapterPassage={chapterPassage}
        lastPassage={lastPassage}
      pushPassageLive={pushPassageLive}
      />
    </div>
  )
}

function ReferenceSearch({
  activeTranslation,
  appMode,
  pushPassageLive,
}: {
  activeTranslation: string
  appMode: 'PREP' | 'LIVE'
  pushPassageLive: (passage: BiblePassage, addToService?: boolean) => Promise<void>
}): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [resolvedBook, setResolvedBook] = useState<BibleBook | null>(null)
  const [suggestions, setSuggestions] = useState<BookAutocompleteResult[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const parsed = useMemo(() => parseReference(value), [value])
  const topSuggestion = suggestions[0] ?? null
  const ghostSuffix = useMemo(() => {
    if (resolvedBook || !topSuggestion) return ''
    const typed = value.trimStart()
    const candidate = topSuggestion.book.name
    if (!typed) return candidate
    if (!candidate.toLowerCase().startsWith(typed.toLowerCase())) return ''
    return candidate.slice(typed.length)
  }, [resolvedBook, topSuggestion, value])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const acceptSuggestion = (result: BookAutocompleteResult | null): void => {
    if (!result) return
    setResolvedBook(result.book)
    setValue(`${result.book.name} `)
    setSuggestions([])
    setStatus('idle')
    setErrorMsg('')
  }

  const searchBooks = async (input: string): Promise<void> => {
    if (resolvedBook || input.trim().length < 1) {
      setSuggestions([])
      return
    }

    const results = await window.api.bible.bookAutocomplete(input.trim())
    setSuggestions(rankSuggestions(results, input))
  }

  const sendResolvedPassage = async (addToService: boolean): Promise<void> => {
    const targetBook = resolvedBook ?? topSuggestion?.book ?? null
    const targetChapter = parsed.chapter || 1
    const targetVerse = parsed.verse || 1

    if (!targetBook) return

    setStatus('loading')
    setErrorMsg('')

    try {
      const passage = await fetchPassage(
        activeTranslation,
        targetBook.id,
        targetChapter,
        targetVerse,
        parsed.verseEnd,
      )

      if (!passage) {
        setStatus('error')
        setErrorMsg(`${targetBook.name} ${targetChapter}:${targetVerse} not found in ${activeTranslation}`)
        return
      }

      if (!resolvedBook) {
        setResolvedBook(targetBook)
      }

      await pushPassageLive(passage, addToService)
      setStatus('sent')
    } catch (error) {
      console.error('[BibleTab]', error)
      setStatus('error')
      setErrorMsg('Unable to send passage')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <div
          className="absolute inset-0 flex items-center px-4 pointer-events-none text-[18px] whitespace-pre overflow-hidden"
          style={{ color: '#506582' }}
        >
          <span className="invisible">{value}</span>
          {ghostSuffix && <span>{ghostSuffix}</span>}
        </div>
          <Input
            ref={inputRef}
            value={value}
            onChange={e => {
              const nextValue = e.target.value
              setValue(nextValue)
              setStatus('idle')
              setErrorMsg('')

              if (resolvedBook && !nextValue.toLowerCase().startsWith(resolvedBook.name.toLowerCase())) {
                setResolvedBook(null)
              }

              void searchBooks(nextValue)
            }}
            onKeyDown={e => {
              if ((e.key === 'Tab' || e.key === ' ') && !resolvedBook && topSuggestion) {
                e.preventDefault()
                acceptSuggestion(topSuggestion)
                return
              }

              if (e.key === 'Escape') {
                setValue('')
                setResolvedBook(null)
                setSuggestions([])
                setStatus('idle')
                setErrorMsg('')
                return
              }

              if (e.key !== 'Enter') return
              e.preventDefault()
              void sendResolvedPassage(true)
            }}
            placeholder="Book, chapter, verse"
            className="h-10 bg-[#01030b] border-[#1e293b] text-[14px] font-medium placeholder:text-[#334155]"
          />
      </div>

      {!resolvedBook && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.slice(0, 6).map(result => (
            <button
              key={result.book.id}
              type="button"
              onClick={() => acceptSuggestion(result)}
              className="px-3 py-1.5 rounded-full text-[12px]"
              style={{
                background: 'rgba(18, 48, 103, 0.4)',
                border: '1px solid rgba(95,140,219,0.3)',
                color: '#a8c5f2',
                fontFamily: "'SF Mono', Menlo, monospace",
              }}
            >
              {result.book.name}
            </button>
          ))}
        </div>
      )}

      {(resolvedBook || parsed.chapter) && (
        <div className="flex items-center gap-2 flex-wrap">
          {resolvedBook && <Pill>{resolvedBook.name}</Pill>}
          {parsed.chapter && <Pill>CH {parsed.chapter}</Pill>}
          {parsed.verse && (
            <Pill>
              V {parsed.verse}
              {parsed.verseEnd ? `-${parsed.verseEnd}` : ''}
            </Pill>
          )}
        </div>
      )}

      {errorMsg && <p style={{ fontSize: '13px', color: '#EF4444' }}>{errorMsg}</p>}

      {(resolvedBook || parsed.chapter) && (
        <Button
          className="w-full h-10 text-[13px] font-bold uppercase tracking-wider"
          onClick={() => void sendResolvedPassage(true)}
        >
          {status === 'loading'
            ? (appMode === 'LIVE' ? 'Sending...' : 'Preparing...')
            : status === 'sent'
              ? 'Added to Service'
              : appMode === 'LIVE'
                ? 'Send to Live'
                : 'Preview + Add to Service'}
        </Button>
      )}
    </div>
  )
}

function FulltextSearch({
  activeTranslation,
  pushPassageLive,
}: {
  activeTranslation: string
  pushPassageLive: (passage: BiblePassage, addToService?: boolean) => Promise<void>
}): JSX.Element {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<BibleSearchResult[]>([])

  return (
    <div className="flex flex-col gap-4 h-full">
      <Input
        value={query}
        onChange={async e => {
          const nextValue = e.target.value
          setQuery(nextValue)
          if (nextValue.trim().length < 3) {
            setResults([])
            return
          }
          setResults((await window.api.bible.search(nextValue.trim(), activeTranslation)).slice(0, 20))
        }}
        placeholder="Search verses by text..."
        className="h-11 text-[15px]"
      />

      <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
        {results.map((result, index) => (
          <button
            key={index}
            type="button"
            className="rounded-[16px] px-4 py-4 text-left transition-colors"
            style={{
              background: '#0d1220',
              border: '1px solid rgba(44, 66, 104, 0.48)',
            }}
            onClick={() => void pushPassageLive(singleVersePassage(result), true)}
          >
            <p
              style={{
                fontSize: '12px',
                color: '#8aa4cd',
                fontFamily: "'SF Mono', Menlo, monospace",
                marginBottom: '8px',
              }}
            >
              {result.verse.book} {result.verse.chapter}:{result.verse.verse}
            </p>
            <p style={{ fontSize: '15px', color: '#d6e2f7', lineHeight: 1.75 }}>{result.verse.text}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

function ScriptureSidePanel({
  activeTranslation,
  chapterPassage,
  lastPassage,
  pushPassageLive,
}: {
  activeTranslation: string
  chapterPassage: BiblePassage | null
  lastPassage: BiblePassage | null
  pushPassageLive: (passage: BiblePassage, addToService?: boolean) => Promise<void>
}): JSX.Element {
  const verseButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({})

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return
      }
      if (!chapterPassage || !lastPassage) return

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        const nextVerse = lastPassage.verseEnd + 1
        const target = chapterPassage.verses.find(v => v.verse === nextVerse)
        if (target) {
          e.preventDefault()
          void fetchPassage(activeTranslation, target.bookId, target.chapter, target.verse, null)
            .then(p => p && pushPassageLive(p))
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        const prevVerse = lastPassage.verseStart - 1
        const target = chapterPassage.verses.find(v => v.verse === prevVerse)
        if (target) {
          e.preventDefault()
          void fetchPassage(activeTranslation, target.bookId, target.chapter, target.verse, null)
            .then(p => p && pushPassageLive(p))
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [chapterPassage, lastPassage, activeTranslation, pushPassageLive])

  useEffect(() => {
    if (!lastPassage) return

    const activeVerseButton = verseButtonRefs.current[lastPassage.verseStart]
    if (!activeVerseButton) return

    activeVerseButton.focus({ preventScroll: true })
    activeVerseButton.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    })
  }, [lastPassage])

  return (
    <div className="flex-1 flex flex-col p-4 gap-3 overflow-hidden">
      <SectionTitle>Chapter Verses</SectionTitle>

      <div className="rounded-xl flex flex-col min-h-[320px] overflow-hidden border border-[#1f2937] bg-[#0c101c]">
        {chapterPassage ? (
          <>
            <div className="px-5 py-4 border-b border-[#1f2937] bg-[#121826]">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[20px] font-bold text-[#f2f7ff]">
                    {chapterPassage.book} {chapterPassage.chapter}
                  </p>
                  <p className="text-[13px] text-[#94a3b8] mt-1">
                    {chapterPassage.verses.length} verses ready for output in {activeTranslation.toUpperCase()}
                  </p>
                </div>
                {lastPassage && (
                  <div className="text-right flex flex-col items-end">
                    <p
                      className="text-[10px] font-black uppercase tracking-[0.2em] text-[#3b82f6]"
                    >
                      Live Range
                    </p>
                    <p className="text-[14px] text-white mt-1 font-bold">
                      {lastPassage.book} {lastPassage.chapter}:{lastPassage.verseStart}
                      {lastPassage.verseEnd !== lastPassage.verseStart ? `-${lastPassage.verseEnd}` : ''}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              <div className="flex flex-col gap-3">
                {chapterPassage.verses.map(verse => {
                  const isSelected =
                    lastPassage != null &&
                    verse.verse >= lastPassage.verseStart &&
                    verse.verse <= lastPassage.verseEnd

                  return (
                    <button
                      key={`${verse.bookId}-${verse.chapter}-${verse.verse}`}
                      ref={node => {
                        verseButtonRefs.current[verse.verse] = node
                      }}
                      type="button"
                      className="rounded-[16px] px-4 py-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c101c]"
                      aria-current={isSelected ? 'true' : undefined}
                      style={{
                        background: isSelected ? 'rgba(21,64,138,0.25)' : 'rgba(255,255,255,0.02)',
                        border: isSelected
                          ? '1px solid rgba(95,140,219,0.58)'
                          : '1px solid rgba(36,50,79,0.72)',
                      }}
                      onClick={async () => {
                        const passage = await fetchPassage(
                          activeTranslation,
                          verse.bookId,
                          verse.chapter,
                          verse.verse,
                          null,
                        )
                        if (passage) {
                          await pushPassageLive(passage)
                        }
                      }}
                    >
                      <div className="flex items-start gap-4">
                        <span
                          style={{
                            fontSize: '14px',
                            color: isSelected ? '#e5efff' : '#7d97be',
                            minWidth: '30px',
                            fontWeight: 700,
                          }}
                        >
                          {verse.verse}
                        </span>
                        <p
                          style={{
                            fontSize: '16px',
                            color: isSelected ? '#f1f6ff' : '#c7d5ed',
                            lineHeight: 1.78,
                          }}
                        >
                          {verse.text}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center px-6">
            <p style={{ fontSize: '15px', color: '#64799d', textAlign: 'center', maxWidth: '420px' }}>
              Send a reference once, then use the chapter pane to switch verses live without leaving the workbench.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <h3 className="text-[14px] font-bold text-gray-200 tracking-wide">
      {children}
    </h3>
  )
}

function Pill({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <span
      className="px-2.5 py-1 rounded-full text-[11px]"
      style={{
        background: '#131d31',
        color: '#a6c4f2',
        fontFamily: "'SF Mono', Menlo, monospace",
      }}
    >
      {children}
    </span>
  )
}

function parseReference(value: string): { chapter: number | null; verse: number | null; verseEnd: number | null } {
  const match = value.trim().match(/(\d+)(?:[:\s]+(\d+)(?:\s*-\s*(\d+))?)?$/)
  if (!match) return { chapter: null, verse: null, verseEnd: null }

  return {
    chapter: parseInt(match[1] ?? '', 10) || null,
    verse: match[2] ? parseInt(match[2], 10) : null,
    verseEnd: match[3] ? parseInt(match[3], 10) : null,
  }
}

function rankSuggestions(results: BookAutocompleteResult[], input: string): BookAutocompleteResult[] {
  const current = input.trim().toLowerCase()
  return [...results].sort((a, b) => {
    const aName = a.book.name.toLowerCase()
    const bName = b.book.name.toLowerCase()
    const aScore = aName === current ? 0 : aName.startsWith(current) ? 1 : 2
    const bScore = bName === current ? 0 : bName.startsWith(current) ? 1 : 2
    return aScore - bScore
  })
}

async function fetchPassage(
  translation: string,
  bookId: number,
  chapter: number,
  verse: number,
  verseEnd: number | null,
): Promise<BiblePassage | null> {
  if (verseEnd && verseEnd > verse) {
    return window.api.bible.getPassage(translation, bookId, chapter, verse, verseEnd)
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

function buildBibleItem(passage: BiblePassage) {
  return {
    id: `bible-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: 'bible' as const,
    passage,
    translation: passage.translation,
    label: `${passage.book} ${passage.chapter}:${passage.verseStart}${passage.verseEnd !== passage.verseStart ? `-${passage.verseEnd}` : ''} (${passage.translation})`,
    themeOverride: null,
    slides: createVerseSlides(passage, null, {
      bodyFontScale: useAppStore.getState().settings.projectionBodyFontScale,
      referenceFontScale: useAppStore.getState().settings.projectionReferenceFontScale,
    }),
  }
}

function singleVersePassage(result: BibleSearchResult): BiblePassage {
  return {
    translation: result.verse.translation,
    book: result.verse.book,
    bookId: result.verse.bookId,
    chapter: result.verse.chapter,
    verseStart: result.verse.verse,
    verseEnd: result.verse.verse,
    verses: [result.verse],
  }
}
