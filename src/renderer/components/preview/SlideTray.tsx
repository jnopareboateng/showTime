import { useRef } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import SlideThumbnail from './SlideThumbnail'

/**
 * SlideTray — horizontal slide thumbnail strip.
 * Shows all slides of the currently active playlist item.
 * Click a thumbnail to jump to that slide.
 * Active slide is highlighted with a trust-blue ring.
 */
export default function SlideTray(): JSX.Element {
  const playlist        = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const setActiveSlide  = usePlaylistStore(s => s.setActiveSlide)

  const scrollRef = useRef<HTMLDivElement>(null)

  const activeItem = playlist?.items[activeItemIndex] ?? null

  if (!activeItem || activeItem.slides.length === 0) {
    return (
      <div className="h-[130px] shrink-0 flex items-center justify-center bg-[#080810] border-t border-obs-1000">
        <span className="text-obs-800 text-[10px] tracking-[0.2em] uppercase font-system-mono">
          {playlist ? 'No item selected' : 'Open a playlist to begin'}
        </span>
      </div>
    )
  }

  return (
    <div className="h-[130px] shrink-0 flex items-stretch bg-[#080810] border-t border-obs-1000">
      {/* Sidebar label */}
      <div className="shrink-0 w-14 flex flex-col items-center justify-center gap-1 border-r border-obs-1000">
        <span
          className="text-obs-800 text-[8px] tracking-[0.25em] uppercase font-system-mono"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Slides
        </span>
        <span className="text-obs-700 text-[9px] font-system-mono">
          {activeItem.slides.length}
        </span>
      </div>

      {/* Scrollable thumbnail strip */}
      <div
        ref={scrollRef}
        className="flex items-center gap-2.5 overflow-x-auto px-3 py-[18px]"
      >
        {activeItem.slides.map((slide, idx) => {
          const isActive = idx === activeSlideIndex
          return (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className={`shrink-0 relative group rounded overflow-hidden transition-all duration-150 ${
                isActive
                  ? 'scale-[1.06] ring-2 ring-trust shadow-[0_0_12px_rgba(37,99,235,0.3)]'
                  : 'scale-100 ring-1 ring-white/[0.06]'
              }`}
              title={`Slide ${idx + 1}`}
            >
              <SlideThumbnail slide={slide} size="sm" />

              {/* Slide number label */}
              <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-1.5 pb-0.5 h-7 bg-gradient-to-t from-black/75 to-transparent">
                <span className="text-[8px] text-white/50 font-system-mono">
                  {(idx + 1).toString().padStart(2, '0')}
                </span>
              </div>

              {/* Active indicator dot */}
              {isActive && (
                <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-trust live-dot-pulse" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
