import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import SlideThumbnail from '../preview/SlideThumbnail'
import BibleTab from './BibleTab'
import SongsTab from './SongsTab'
import type { ContentTab } from '../../stores/app-store'

const TAB_DEFS: { id: ContentTab; label: string; icon: string }[] = [
  { id: 'slides', label: 'Slides', icon: '[]' },
  { id: 'bible', label: 'Scripture', icon: '+' },
  { id: 'songs', label: 'Songs', icon: '♪' },
]

export default function ContentPanel(): JSX.Element {
  const activeTab = useAppStore(s => s.contentTab)
  const setActiveTab = useAppStore(s => s.setContentTab)

  return (
    <div
      className="h-full flex flex-col"
      style={{
        background: '#050a12',
        borderTop: '1px solid rgba(148,163,184,0.1)',
      }}
    >
      <div
        className="flex-shrink-0 flex items-center justify-between px-4"
        style={{
          height: '68px',
          borderBottom: '1px solid rgba(148,163,184,0.1)',
          background: 'linear-gradient(180deg, #07101d 0%, #060b14 100%)',
        }}
      >
        <div className="flex items-center gap-2">
          {TAB_DEFS.map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2 px-5 h-11 rounded-xl text-[15px] font-medium transition-colors"
                style={{
                  background: isActive ? '#123067' : 'transparent',
                  color: isActive ? '#ffffff' : '#84a0c9',
                  border: isActive ? '1px solid rgba(95,140,219,0.72)' : '1px solid transparent',
                }}
              >
                <span style={{ opacity: isActive ? 1 : 0.65 }}>{tab.icon}</span>
                {tab.label}
              </button>
            )
          })}
        </div>

        <TabContextInfo activeTab={activeTab} />
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === 'slides' && <SlidesContent />}
        {activeTab === 'bible' && <BibleTab />}
        {activeTab === 'songs' && <SongsTab />}
      </div>
    </div>
  )
}

function TabContextInfo({ activeTab }: { activeTab: ContentTab }): JSX.Element {
  const playlist = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeItem = playlist?.items[activeItemIndex] ?? null

  if (activeTab === 'slides' && activeItem) {
    return (
      <span className="text-[12px] truncate max-w-[340px]" style={{ color: '#84a0c9' }}>
        {activeItem.label} - {activeItem.slides.length} slides
      </span>
    )
  }

  return (
    <span className="text-[12px]" style={{ color: '#5e7396' }}>
      Operator content
    </span>
  )
}

function SlidesContent(): JSX.Element {
  const playlist = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const setActiveSlide = usePlaylistStore(s => s.setActiveSlide)

  const activeItem = playlist?.items[activeItemIndex] ?? null

  if (!activeItem || activeItem.slides.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <span style={{ fontSize: '34px', color: '#274066' }}>[]</span>
        <span className="text-[16px]" style={{ color: '#7b93b7' }}>
          {playlist ? 'Select an item to view slides' : 'Open a playlist to begin'}
        </span>
      </div>
    )
  }

  return (
    <div className="h-full flex items-center gap-5 px-5 overflow-x-auto">
      {activeItem.slides.map((slide, idx) => {
        const isActive = idx === activeSlideIndex
        return (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveSlide(idx)}
            className="flex-shrink-0 flex flex-col items-center gap-3"
            title={`Slide ${idx + 1}`}
          >
            <div
              style={{
                borderRadius: '10px',
                overflow: 'hidden',
                boxShadow: isActive
                  ? '0 0 0 2px #2159bb, 0 12px 28px rgba(20,64,138,0.3)'
                  : '0 0 0 1px rgba(66,92,136,0.45)',
              }}
            >
              <SlideThumbnail slide={slide} size="sm" />
            </div>
            <span className="text-[12px]" style={{ color: isActive ? '#dce8ff' : '#7691bb' }}>
              {String(idx + 1).padStart(2, '0')}
            </span>
          </button>
        )
      })}
    </div>
  )
}
