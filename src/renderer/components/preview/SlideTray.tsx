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
      <div
        className="h-[130px] flex-shrink-0 flex items-center justify-center"
        style={{ background: '#080810', borderTop: '1px solid #1a1a26' }}
      >
        <span
          className="text-[#2e2e40] text-[10px] tracking-[0.2em] uppercase"
          style={{ fontFamily: "'SF Mono', Menlo, monospace" }}
        >
          {playlist ? 'No item selected' : 'Open a playlist to begin'}
        </span>
      </div>
    )
  }

  return (
    <div
      className="h-[130px] flex-shrink-0 flex items-stretch"
      style={{ background: '#080810', borderTop: '1px solid #1a1a26' }}
    >
      {/* Sidebar label */}
      <div
        className="flex-shrink-0 w-14 flex flex-col items-center justify-center gap-1"
        style={{ borderRight: '1px solid #1a1a26' }}
      >
        <span
          className="text-[#2e2e40] text-[8px] tracking-[0.25em] uppercase"
          style={{
            fontFamily: "'SF Mono', Menlo, monospace",
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
          }}
        >
          Slides
        </span>
        <span
          className="text-[#3a3a52] text-[9px]"
          style={{ fontFamily: "'SF Mono', Menlo, monospace" }}
        >
          {activeItem.slides.length}
        </span>
      </div>

      {/* Scrollable thumbnail strip */}
      <div
        ref={scrollRef}
        className="flex items-center gap-2.5 overflow-x-auto px-3 py-[18px]"
        style={{ scrollbarWidth: 'thin' }}
      >
        {activeItem.slides.map((slide, idx) => {
          const isActive = idx === activeSlideIndex
          return (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className="flex-shrink-0 relative group"
              title={`Slide ${idx + 1}`}
              style={{
                borderRadius: '4px',
                overflow: 'hidden',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                transform: isActive ? 'scale(1.06)' : 'scale(1)',
                boxShadow: isActive
                  ? '0 0 0 2px #2563EB, 0 0 12px rgba(37, 99, 235, 0.3)'
                  : '0 0 0 1px rgba(255,255,255,0.06)',
              }}
            >
              <SlideThumbnail slide={slide} size="sm" />

              {/* Slide number label */}
              <div
                className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-1.5 pb-0.5"
                style={{
                  background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 100%)',
                  height: '28px',
                }}
              >
                <span
                  className="text-[8px] text-white/50"
                  style={{ fontFamily: "'SF Mono', Menlo, monospace" }}
                >
                  {(idx + 1).toString().padStart(2, '0')}
                </span>
              </div>

              {/* Active indicator dot */}
              {isActive && (
                <div
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-trust live-dot-pulse"
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
