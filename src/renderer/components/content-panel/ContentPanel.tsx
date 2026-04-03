import { useState } from 'react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import SlideThumbnail from '../preview/SlideThumbnail'
import BibleTab from './BibleTab'
import MediaTab from './MediaTab'
import ProjectionSettingsStrip from './ProjectionSettingsStrip'
import SongsTab from './SongsTab'
import { Badge } from '../ui/badge'
import { Textarea } from '../ui/textarea'
import type { ContentTab } from '../../stores/app-store'

const TAB_DEFS: { id: ContentTab; label: string; icon: string }[] = [
  { id: 'slides', label: 'Slides', icon: 'SL' },
  { id: 'bible', label: 'Scripture', icon: 'SC' },
  { id: 'songs', label: 'Songs', icon: 'SG' },
  { id: 'media', label: 'Media', icon: 'MD' },
]

export default function ContentPanel(): JSX.Element {
  const activeTab = useAppStore(s => s.contentTab)
  const setActiveTab = useAppStore(s => s.setContentTab)
  const [showProjectionSettings, setShowProjectionSettings] = useState(false)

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
          height: '58px',
          borderBottom: '1px solid #1f2937',
          background: '#0a0e17',
        }}
      >
        <div className="flex items-center gap-1.5">
          {TAB_DEFS.map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2 px-4 h-9 rounded-lg text-[13px] font-semibold transition-all"
                style={{
                  background: isActive ? 'rgba(37,99,235,0.15)' : 'transparent',
                  color: isActive ? '#60a5fa' : '#94a3b8',
                  boxShadow: isActive ? 'inset 0 0 0 1px rgba(37,99,235,0.3)' : 'none',
                }}
              >
                <span
                  className="inline-flex items-center justify-center rounded text-[10px] font-bold"
                  style={{
                    width: '18px',
                    height: '18px',
                    background: isActive ? 'rgba(96,165,250,0.2)' : 'rgba(148,163,184,0.1)',
                    color: isActive ? '#93c5fd' : '#64748b',
                    border: isActive ? '1px solid rgba(96,165,250,0.3)' : '1px solid rgba(148,163,184,0.1)',
                  }}
                >
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowProjectionSettings(prev => !prev)}
            className="rounded-full border border-[#1e293b] px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#93c5fd] transition-colors hover:border-blue-500/50 hover:bg-blue-500/10"
          >
            Projection
          </button>
          <TabContextInfo activeTab={activeTab} />
        </div>
      </div>

      {showProjectionSettings && <ProjectionSettingsStrip />}

      <div className="flex-1 overflow-hidden">
        {activeTab === 'slides' && <SlidesContent />}
        {activeTab === 'bible' && <BibleTab />}
        {activeTab === 'songs' && <SongsTab />}
        {activeTab === 'media' && <MediaTab />}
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
      <div className="flex items-center gap-2">
        <Badge variant="info">{activeItem.type}</Badge>
        <span className="text-[11px] truncate max-w-[280px]" style={{ color: '#84a0c9' }}>
          {activeItem.label} · {activeItem.slides.length} slides
        </span>
      </div>
    )
  }

  return (
    <span className="text-[11px]" style={{ color: '#5e7396' }}>
      Operator workbench
    </span>
  )
}

function SlidesContent(): JSX.Element {
  const playlist = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const setActiveSlide = usePlaylistStore(s => s.setActiveSlide)
  const updatePlaylist = usePlaylistStore(s => s.updatePlaylist)

  const [columns, setColumns] = useState(5)

  const activeItem = playlist?.items[activeItemIndex] ?? null

  if (!activeItem || activeItem.slides.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <span style={{ fontSize: '30px', color: '#274066' }}>SL</span>
        <span className="text-[15px]" style={{ color: '#7b93b7' }}>
          {playlist ? 'Select an item to view slides' : 'Open a playlist to begin'}
        </span>
      </div>
    )
  }

  const handleContentChange = (newContent: string) => {
    if (!activeItem) return
    const slides = [...activeItem.slides]
    const slide = slides[activeSlideIndex]
    if (!slide) return

    const blocks = slide.textBlocks ?? []
    const newBlocks = blocks.length > 0
      ? [{ ...blocks[0], content: newContent }, ...blocks.slice(1)]
      : [{ content: newContent, fontPreset: {} as any, position: { x: 0, y: 0, width: 100, height: 100 } } as any]

    slides[activeSlideIndex] = { ...slide, textBlocks: newBlocks }
    const items = [...playlist!.items]
    items[activeItemIndex] = { ...activeItem, slides }
    updatePlaylist({ items })
  }

  const isEditable = activeItem.type === 'song' || activeItem.type === 'custom' || activeItem.type === 'bible'
  const activeSlideObj = activeItem.slides[activeSlideIndex]
  const currentText = activeSlideObj?.textBlocks?.[0]?.content ?? ''

  return (
    <div className="h-full flex flex-col min-h-0 bg-[#060912]">
      <div className="flex-shrink-0 flex items-center justify-between px-5 py-2.5 border-b border-[#1f2937] bg-[#0a0e17]">
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#475569]">Grid Layout</span>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="1"
              max="8"
              value={columns}
              onChange={e => setColumns(Number(e.target.value))}
              className="w-28 accent-blue-600 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-[11px] font-mono font-bold text-blue-400">{columns}x{columns}</span>
          </div>
        </div>
        <div className="text-[11px] text-slate-500 font-medium">
          {activeItem.slides.length} Slides
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div
            className="grid gap-6"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              alignContent: 'start',
            }}
          >
            {activeItem.slides.map((slide, idx) => {
              const isActive = idx === activeSlideIndex
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  className="flex flex-col items-center group"
                  title={`Slide ${idx + 1}`}
                >
                  <div
                    className="w-full bg-black flex items-center justify-center overflow-hidden aspect-video relative transition-all duration-200"
                    style={{
                      borderRadius: '8px',
                      boxShadow: isActive
                        ? '0 0 0 2px #2563eb, 0 8px 20px -4px rgba(37,99,235,0.4)'
                        : '0 0 0 1px rgba(148,163,184,0.1)',
                      transform: isActive ? 'scale(1.02)' : 'scale(1)',
                    }}
                  >
                    <SlideThumbnail slide={slide} size="panel" />
                    {isActive && (
                      <div className="absolute inset-0 bg-blue-500/5 pointer-events-none" />
                    )}
                  </div>
                  <span
                    className="text-[11px] mt-2 font-bold transition-colors"
                    style={{
                      color: isActive ? '#60a5fa' : '#475569',
                      fontFamily: "'SF Mono', menlo, monospace",
                    }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {isEditable && activeSlideObj && (
          <div className="w-[360px] flex-shrink-0 flex flex-col border-l border-[#1f2937] bg-[#080c14]">
            <div className="px-5 py-4 border-b border-[#1f2937] flex items-center justify-between">
              <span className="text-[13px] font-bold text-white tracking-tight">Edit Slide Content</span>
              <div className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase tracking-wider border border-blue-500/20">
                LIVE EDIT
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col min-h-0">
              <label className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black mb-3">Lyrics / Text</label>
              <Textarea
                value={currentText}
                onChange={e => handleContentChange(e.target.value)}
                className="flex-1 w-full p-4 bg-[#010307] border-[#1e293b] text-[#cbd5e1] leading-relaxed resize-none focus:border-blue-500/50 transition-colors"
                placeholder="Type slide content here..."
                style={{ fontSize: '14px' }}
              />
              <div className="mt-5 p-3 rounded bg-blue-500/5 border border-blue-500/10">
                <p className="text-[11px] leading-normal text-slate-400">
                  <span className="text-blue-400 font-bold uppercase mr-1">Note:</span>
                  Changes saved here propagate to the service instantly.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
