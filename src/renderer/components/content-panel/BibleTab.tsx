import { useEffect, useMemo, useRef, useState } from 'react'
import { useBibleStore } from '../../stores/bible-store'
import { useDisplayStore } from '../../stores/display-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Select } from '../ui/select'
import { createVerseSlides } from '../../utils/slide-factory'
import type { BibleBook, BiblePassage, BibleSearchResult, BookAutocompleteResult } from '@shared/types'

type SearchMode = 'reference' | 'fulltext'

type PlaylistState = ReturnType<typeof usePlaylistStore.getState>['playlist']
type SetPlaylist = ReturnType<typeof usePlaylistStore.getState>['setPlaylist']
type UpdatePlaylist = ReturnType<typeof usePlaylistStore.getState>['updatePlaylist']
type SetLastPassage = ReturnType<typeof useBibleStore.getState>['setLastPassage']
type SetOutputState = ReturnType<typeof useDisplayStore.getState>['setOutputState']
type SetLiveSlide = ReturnType<typeof useDisplayStore.getState>['setLiveSlide']

export default function BibleTab(): JSX.Element {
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

  useEffect(() => {
    if (!lastPassage) {
      setChapterPassage(null)
      return
    }

    void window.api.bible
      .getPassage(activeTranslation, lastPassage.bookId, lastPassage.chapter, 1, 200)
      .then(setChapterPassage)
      .catch(() => setChapterPassage(null))
  }, [activeTranslation, lastPassage])

  const pushPassageLive = async (passage: BiblePassage, addToService = false): Promise<void> => {
    setLastPassage(passage)
    setOutputState('live')

    const slides = createVerseSlides(passage)
    if (slides[0]) {
      setLiveSlide(slides[0])
      await window.api.output.showSlide({
        slideJson: JSON.stringify(slides[0]),
        transitionMs: 300,
        role: 'live',
      })
    }

    if (addToService) {
      const item = buildBibleItem(passage)
      let target = playlist
      if (!target) {
        target = await window.api.playlist.new()
        setPlaylist(target)
      }
      updatePlaylist({ items: [...target.items, item] })
    }
  }

  return (
    <div className="h-full flex overflow-hidden">
      <div
        className="shrink-0 border-r border-[#1a1a26] p-5 flex flex-col gap-5 overflow-hidden"
        style={{ width: '460px' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex rounded-xl overflow-hidden border border-[#24324f]">
            {(['reference', 'fulltext'] as SearchMode[]).map(currentMode => (
              <button
                key={currentMode}
                type="button"
                onClick={() => setMode(currentMode)}
                className="px-5 py-2.5 text-[12px] uppercase tracking-[0.08em]"
                style={{
                  background: mode === currentMode ? '#17356d' : '#0b1220',
                  color: mode === currentMode ? '#eff5ff' : '#6f87ac',
                  borderRight: currentMode === 'reference' ? '1px solid rgba(58,79,118,0.65)' : 'none',
                }}
              >
                {currentMode === 'reference' ? 'Reference' : 'Search'}
              </button>
            ))}
          </div>

          <Select
            value={activeTranslation}
            onChange={e => setActiveTranslation(e.target.value)}
            className="h-11 px-3 text-[13px] font-mono"
          >
            {translations.map(translation => (
              <option key={translation.id} value={translation.id}>
                {translation.shortName ?? translation.id}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex-1 overflow-y-auto">
          {mode === 'reference' ? (
            <ReferenceSearch
              activeTranslation={activeTranslation}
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
  pushPassageLive,
}: {
  activeTranslation: string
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
    if (!targetBook || !parsed.chapter || !parsed.verse) return

    setStatus('loading')
    setErrorMsg('')

    try {
      const passage = await fetchPassage(
        activeTranslation,
        targetBook.id,
        parsed.chapter,
        parsed.verse,
        parsed.verseEnd,
      )

      if (!passage) {
        setStatus('error')
        setErrorMsg(`${targetBook.name} ${parsed.chapter}:${parsed.verse} not found in ${activeTranslation}`)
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
          className="absolute inset-0 flex items-center px-3 pointer-events-none text-[16px] whitespace-pre overflow-hidden"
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
          placeholder="Type a book, chapter, and verse"
          className="h-14 bg-transparent text-[16px] font-medium"
        />
      </div>

      {!resolvedBook && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.slice(0, 4).map(result => (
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
          {parsed.chapter && <Pill>Ch {parsed.chapter}</Pill>}
          {parsed.verse && (
            <Pill>
              v {parsed.verse}
              {parsed.verseEnd ? `-${parsed.verseEnd}` : ''}
            </Pill>
          )}
        </div>
      )}

      <p
        style={{
          fontSize: '12px',
          color: '#5e7396',
          fontFamily: "'SF Mono', Menlo, monospace",
          lineHeight: 1.8,
        }}
      >
        <span style={{ color: '#8fb0df' }}>Tab / Space</span> confirm book /{' '}
        <span style={{ color: '#8fb0df' }}>Enter</span> send live and add to playlist /{' '}
        <span style={{ color: '#8fb0df' }}>Esc</span> clear
      </p>

      {errorMsg && <p style={{ fontSize: '13px', color: '#EF4444' }}>{errorMsg}</p>}

      {parsed.chapter && parsed.verse && (
        <Button
          className="w-full py-3 text-[14px]"
          onClick={() => void sendResolvedPassage(true)}
        >
          {status === 'loading' ? 'Sending...' : status === 'sent' ? 'Sent live and added to playlist' : 'Send to Live'}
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
        className="h-14 text-[16px]"
      />

      <div className="flex-1 overflow-y-auto flex flex-col gap-3">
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
  return (
    <div className="flex-1 flex flex-col p-5 gap-4 overflow-y-auto">
      <SectionTitle>Chapter Verses</SectionTitle>

      <div
        className="rounded-[18px] flex flex-col min-h-[420px]"
        style={{ background: '#0b1120', border: '1px solid rgba(44, 66, 104, 0.5)' }}
      >
        {chapterPassage ? (
          <>
            <div className="px-5 py-5 border-b border-[rgba(44,66,104,0.45)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p style={{ fontSize: '31px', color: '#f2f7ff', fontWeight: 700 }}>
                    {chapterPassage.book} {chapterPassage.chapter}
                  </p>
                  <p style={{ fontSize: '14px', color: '#8aa4cd', marginTop: '8px' }}>
                    {chapterPassage.verses.length} verses ready for output in {activeTranslation.toUpperCase()}
                  </p>
                </div>
                {lastPassage && (
                  <div className="text-right">
                    <p
                      style={{
                        fontSize: '11px',
                        color: '#6780a7',
                        fontFamily: "'SF Mono', Menlo, monospace",
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Live Range
                    </p>
                    <p style={{ fontSize: '15px', color: '#edf5ff', marginTop: '6px', fontWeight: 600 }}>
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
                      type="button"
                      className="rounded-[16px] px-4 py-4 text-left transition-colors"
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
    <p
      style={{
        fontSize: '11px',
        color: '#5e7396',
        fontFamily: "'SF Mono', Menlo, monospace",
        letterSpacing: '0.16em',
        textTransform: 'uppercase',
      }}
    >
      {children}
    </p>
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
    type: 'bible',
    passage,
    translation: passage.translation,
    label: `${passage.book} ${passage.chapter}:${passage.verseStart}${passage.verseEnd !== passage.verseStart ? `-${passage.verseEnd}` : ''} (${passage.translation})`,
    themeOverride: null,
    slides: createVerseSlides(passage),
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
