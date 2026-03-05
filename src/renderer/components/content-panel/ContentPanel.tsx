import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import SlideThumbnail from '../preview/SlideThumbnail'
import BibleTab from './BibleTab'
import SongsTab from './SongsTab'
import type { ContentTab } from '../../stores/app-store'

const TAB_DEFS: { id: ContentTab; label: string; icon: string }[] = [
  { id: 'slides', label: 'Slides',    icon: '⊞' },
  { id: 'bible',  label: 'Scripture', icon: '✝' },
  { id: 'songs',  label: 'Songs',     icon: '♪' },
]

/**
 * ContentPanel — the lower ~40% of the operator layout.
 * Tabs: Slides (thumbnails of active item) | Scripture (Bible search) | Songs (library)
 *
 * Mirrors EasyWorship's content area pattern:
 *   - Slides tab: quick click-to-jump slide tray (always available)
 *   - Scripture tab: inline Book→Chapter→Verse shorthand + fulltext search
 *   - Songs tab: songs in this service + placeholder library
 */
export default function ContentPanel(): JSX.Element {
  const activeTab = useAppStore(s => s.contentTab)
  const setActiveTab = useAppStore(s => s.setContentTab)

  return (
    <div
      className="flex-shrink-0 flex flex-col"
      style={{
        height: '320px',
        background: '#08080f',
        borderTop: '1px solid #1a1a26',
      }}
    >
      {/* ── Tab bar ──────────────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 flex items-stretch"
        style={{
          height: '36px',
          borderBottom: '1px solid #1a1a26',
          background: '#0a0a12',
        }}
      >
        {/* Tabs */}
        <div className="flex items-stretch">
          {TAB_DEFS.map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-1.5 px-4 transition-all duration-100 relative"
                style={{
                  background: isActive ? '#0d0d1a' : 'transparent',
                  color: isActive ? '#c0c0d8' : '#3a3a52',
                  fontSize: '11px',
                  fontWeight: isActive ? 600 : 400,
                  borderBottom: isActive ? '2px solid #2563EB' : '2px solid transparent',
                  letterSpacing: '0.03em',
                }}
                onMouseEnter={e => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = '#7070a0'
                }}
                onMouseLeave={e => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = '#3a3a52'
                }}
              >
                <span style={{ fontSize: '12px', opacity: isActive ? 0.9 : 0.5 }}>
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Right side: active tab context info */}
        <div className="flex-1 flex items-center justify-end px-4">
          <TabContextInfo activeTab={activeTab} />
        </div>
      </div>

      {/* ── Tab content ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'slides' && <SlidesContent />}
        {activeTab === 'bible'  && <BibleTab />}
        {activeTab === 'songs'  && <SongsTab />}
      </div>
    </div>
  )
}

/** Contextual info shown in the tab bar right side */
function TabContextInfo({ activeTab }: { activeTab: ContentTab }): JSX.Element {
  const playlist        = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeItem      = playlist?.items[activeItemIndex] ?? null

  if (activeTab === 'slides' && activeItem) {
    return (
      <span
        className="text-[10px] truncate max-w-[200px]"
        style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
      >
        {activeItem.label} · {activeItem.slides.length} slides
      </span>
    )
  }
  return <></>
}

/** Slides tab — thumbnail strip of the active playlist item */
function SlidesContent(): JSX.Element {
  const playlist         = usePlaylistStore(s => s.playlist)
  const activeItemIndex  = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const setActiveSlide   = usePlaylistStore(s => s.setActiveSlide)

  const activeItem = playlist?.items[activeItemIndex] ?? null

  if (!activeItem || activeItem.slides.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2">
        <span style={{ fontSize: '28px', color: '#1e1e2e' }}>⊞</span>
        <span
          className="text-[11px]"
          style={{ color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.1em' }}
        >
          {playlist ? 'SELECT AN ITEM TO VIEW SLIDES' : 'OPEN A PLAYLIST TO BEGIN'}
        </span>
      </div>
    )
  }

  return (
    <div
      className="h-full flex items-center gap-3 px-4 overflow-x-auto"
      style={{ paddingTop: '10px', paddingBottom: '10px' }}
    >
      {activeItem.slides.map((slide, idx) => {
        const isActive = idx === activeSlideIndex
        return (
          <button
            key={idx}
            onClick={() => setActiveSlide(idx)}
            className="flex-shrink-0 flex flex-col items-center gap-1.5 group"
            title={`Slide ${idx + 1}`}
          >
            {/* Thumbnail */}
            <div
              style={{
                borderRadius: '4px',
                overflow: 'hidden',
                transition: 'transform 0.12s ease, box-shadow 0.12s ease',
                transform: isActive ? 'scale(1.07)' : 'scale(1)',
                boxShadow: isActive
                  ? '0 0 0 2px #2563EB, 0 2px 16px rgba(37,99,235,0.25)'
                  : '0 0 0 1px rgba(255,255,255,0.05)',
                position: 'relative',
              }}
            >
              <SlideThumbnail slide={slide} size="sm" />

              {/* Gradient + number overlay */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '30px',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  padding: '0 5px 3px',
                }}
              >
                <span
                  style={{
                    fontSize: '8px',
                    color: 'rgba(255,255,255,0.45)',
                    fontFamily: "'SF Mono', Menlo, monospace",
                  }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {isActive && (
                  <div
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#10B981',
                      animation: 'dotPulse 1.8s ease-in-out infinite',
                    }}
                  />
                )}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
