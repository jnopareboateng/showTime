import { useState } from 'react'
import { Copy, Trash2, ChevronLeft, ChevronRight, Plus, StickyNote } from 'lucide-react'
import { usePlaylistStore } from '../../stores/playlist-store'
import SlideEditorCanvas from './SlideEditorCanvas'
import type { Slide, Background } from '@shared/types'

function makeSlideId(): string {
  return `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function blankSlide(bg?: Background): Slide {
  return {
    id: makeSlideId(),
    background: bg ?? { type: 'color', color: '#000000' },
    textBlocks: [],
    notes: '',
    transition: 'fade',
    transitionMs: 300,
  }
}

/**
 * SlideEditor — full editor panel for the active playlist item's slides.
 * Shows a slide strip on top, the WYSIWYG canvas in the middle,
 * and a notes field at the bottom.
 */
export default function SlideEditor(): JSX.Element {
  const playlist         = usePlaylistStore(s => s.playlist)
  const activeItemIndex  = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const setActiveSlide   = usePlaylistStore(s => s.setActiveSlide)
  const updatePlaylist   = usePlaylistStore(s => s.updatePlaylist)

  const [showNotes, setShowNotes] = useState(false)

  const activeItem = playlist?.items[activeItemIndex] ?? null
  const activeSlide = activeItem?.slides[activeSlideIndex] ?? null

  if (!playlist || !activeItem) {
    return (
      <div className="h-full flex items-center justify-center text-obs-700 text-xs font-system-mono">
        Select a playlist item to edit slides
      </div>
    )
  }

  const slides = activeItem.slides

  // ─── Mutation helpers ─────────────────────────────────────────────────

  const updateSlide = (slide: Slide): void => {
    const items = [...playlist.items]
    const nextSlides = [...slides]
    nextSlides[activeSlideIndex] = slide
    items[activeItemIndex] = { ...activeItem, slides: nextSlides }
    updatePlaylist({ items })
  }

  const addSlide = (): void => {
    const bg = activeSlide?.background ?? { type: 'color' as const, color: '#000000' }
    const items = [...playlist.items]
    const nextSlides = [...slides, blankSlide(bg)]
    items[activeItemIndex] = { ...activeItem, slides: nextSlides }
    updatePlaylist({ items })
    setActiveSlide(nextSlides.length - 1)
  }

  const duplicateSlide = (): void => {
    if (!activeSlide) return
    const dup: Slide = {
      ...activeSlide,
      id: makeSlideId(),
      textBlocks: activeSlide.textBlocks.map(b => ({ ...b })),
    }
    const items = [...playlist.items]
    const nextSlides = [...slides]
    nextSlides.splice(activeSlideIndex + 1, 0, dup)
    items[activeItemIndex] = { ...activeItem, slides: nextSlides }
    updatePlaylist({ items })
    setActiveSlide(activeSlideIndex + 1)
  }

  const deleteSlide = (): void => {
    if (slides.length <= 1) return
    const items = [...playlist.items]
    const nextSlides = slides.filter((_, i) => i !== activeSlideIndex)
    items[activeItemIndex] = { ...activeItem, slides: nextSlides }
    updatePlaylist({ items })
    if (activeSlideIndex >= nextSlides.length) setActiveSlide(nextSlides.length - 1)
  }

  const moveSlide = (dir: -1 | 1): void => {
    const target = activeSlideIndex + dir
    if (target < 0 || target >= slides.length) return
    const items = [...playlist.items]
    const nextSlides = [...slides]
    const [moved] = nextSlides.splice(activeSlideIndex, 1)
    nextSlides.splice(target, 0, moved!)
    items[activeItemIndex] = { ...activeItem, slides: nextSlides }
    updatePlaylist({ items })
    setActiveSlide(target)
  }

  const updateNotes = (notes: string): void => {
    if (!activeSlide) return
    updateSlide({ ...activeSlide, notes })
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ── Slide strip ──────────────────────────────────────────────────── */}
      <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-ui-border bg-ui-toolbar overflow-x-auto">
        {/* Slide management buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={addSlide} className="p-1 rounded text-obs-600 hover:text-obs-100 bg-ui-btn-bg border border-ui-btn-border transition-colors" title="Add blank slide">
            <Plus size={13} />
          </button>
          <button onClick={duplicateSlide} className="p-1 rounded text-obs-600 hover:text-obs-100 bg-ui-btn-bg border border-ui-btn-border transition-colors" title="Duplicate slide" disabled={!activeSlide}>
            <Copy size={13} />
          </button>
          <button onClick={() => moveSlide(-1)} className="p-1 rounded text-obs-600 hover:text-obs-100 bg-ui-btn-bg border border-ui-btn-border transition-colors" title="Move slide left" disabled={activeSlideIndex === 0}>
            <ChevronLeft size={13} />
          </button>
          <button onClick={() => moveSlide(1)} className="p-1 rounded text-obs-600 hover:text-obs-100 bg-ui-btn-bg border border-ui-btn-border transition-colors" title="Move slide right" disabled={activeSlideIndex >= slides.length - 1}>
            <ChevronRight size={13} />
          </button>
          <button onClick={deleteSlide} className="p-1 rounded text-danger/60 hover:text-danger bg-ui-btn-bg border border-ui-btn-border transition-colors" title="Delete slide" disabled={slides.length <= 1}>
            <Trash2 size={13} />
          </button>
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`p-1 rounded transition-colors bg-ui-btn-bg border border-ui-btn-border ${showNotes ? 'text-ui-accent-text' : 'text-obs-600 hover:text-obs-100'}`}
            title="Toggle notes"
          >
            <StickyNote size={13} />
          </button>
        </div>

        <div className="w-px h-5 bg-ui-border shrink-0" />

        {/* Slide thumbnails */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {slides.map((slide, idx) => {
            const isActive = idx === activeSlideIndex
            return (
              <button
                key={slide.id}
                onClick={() => setActiveSlide(idx)}
                className={`shrink-0 w-16 h-9 rounded overflow-hidden border transition-all ${
                  isActive ? 'border-trust ring-1 ring-trust/30 scale-105' : 'border-ui-card-border hover:border-obs-700'
                }`}
                style={buildBgThumb(slide.background)}
                title={`Slide ${idx + 1}`}
              >
                <span className="text-[7px] text-white/50 font-system-mono">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            )
          })}
        </div>

        {/* Slide counter */}
        <span className="text-[9px] text-obs-700 font-system-mono shrink-0 ml-auto">
          {activeSlideIndex + 1} / {slides.length}
        </span>
      </div>

      {/* ── Canvas ───────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto p-4">
        {activeSlide ? (
          <SlideEditorCanvas slide={activeSlide} onChange={updateSlide} />
        ) : (
          <div className="h-full flex items-center justify-center text-obs-700 text-xs font-system-mono">
            No slide selected
          </div>
        )}
      </div>

      {/* ── Notes ────────────────────────────────────────────────────────── */}
      {showNotes && activeSlide && (
        <div className="shrink-0 border-t border-ui-border bg-ui-toolbar px-3 py-2">
          <p className="text-[8px] text-obs-600 font-system-mono tracking-[0.15em] uppercase mb-1">
            Operator Notes (not shown on output)
          </p>
          <textarea
            value={activeSlide.notes}
            onChange={e => updateNotes(e.target.value)}
            placeholder="Notes for this slide…"
            className="w-full h-16 rounded border border-ui-input-border bg-ui-input-bg text-ui-input-text text-xs p-2 resize-none outline-none focus:border-ui-input-focus"
          />
        </div>
      )}
    </div>
  )
}

function buildBgThumb(bg: Background): React.CSSProperties {
  if (bg.type === 'color') return { backgroundColor: bg.color }
  if (bg.type === 'gradient') return { background: `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})` }
  return { backgroundColor: '#111' }
}
