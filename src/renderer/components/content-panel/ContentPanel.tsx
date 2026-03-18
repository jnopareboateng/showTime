import type { ReactNode } from 'react'
import { LayoutGrid, BookOpen, Music, Image, PenTool } from 'lucide-react'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useAppStore } from '../../stores/app-store'
import { useDisplayStore } from '../../stores/display-store'
import SlideThumbnail from '../preview/SlideThumbnail'
import BibleTab from './BibleTab'
import SongsTab from './SongsTab'
import MediaLibrary from '../media-library/MediaLibrary'
import SlideEditor from '../slide-editor/SlideEditor'
import type { ContentTab } from '../../stores/app-store'
import type { Theme } from '@shared/types'
import { BUILTIN_THEMES, defaultBuiltInTheme, getBuiltInTheme } from '../../utils/theme-presets'
import { applyBackgroundToSlide, applyThemeToSlide } from '../../utils/slide-theme'

const TAB_DEFS: { id: ContentTab; label: string; icon: ReactNode }[] = [
  { id: 'slides', label: 'Slides',    icon: <LayoutGrid size={12} /> },
  { id: 'editor', label: 'Editor',    icon: <PenTool size={12} /> },
  { id: 'bible',  label: 'Scripture', icon: <BookOpen size={12} /> },
  { id: 'songs',  label: 'Songs',     icon: <Music size={12} /> },
  { id: 'media',  label: 'Media',     icon: <Image size={12} /> },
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
        background: 'var(--ui-toolbar)',
        borderTop: '1px solid var(--ui-border)',
      }}
    >
      {/* ── Tab bar ──────────────────────────────────────────────────────── */}
      <div
        className="flex-shrink-0 flex items-stretch"
        style={{
          height: '36px',
          borderBottom: '1px solid var(--ui-border)',
          background: 'var(--ui-toolbar)',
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
                  background: isActive ? 'var(--ui-panel)' : 'transparent',
                  color: isActive ? 'var(--ui-card-text)' : 'var(--ui-card-muted)',
                  fontSize: '11px',
                  fontWeight: isActive ? 600 : 400,
                  borderBottom: isActive ? '2px solid var(--ui-input-focus)' : '2px solid transparent',
                  letterSpacing: '0.03em',
                }}
                onMouseEnter={e => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = 'var(--ui-card-text)'
                }}
                onMouseLeave={e => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = 'var(--ui-card-muted)'
                }}
              >
                <span className={isActive ? 'opacity-90' : 'opacity-50'}>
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
        {activeTab === 'editor' && <SlideEditor />}
        {activeTab === 'media'  && <MediaLibrary />}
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
        style={{ color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}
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
  const updatePlaylist   = usePlaylistStore(s => s.updatePlaylist)
  const setLiveSlide     = useDisplayStore(s => s.setLiveSlide)
  const setOutputState   = useDisplayStore(s => s.setOutputState)

  const activeItem = playlist?.items[activeItemIndex] ?? null
  const activeSlide = activeItem?.slides[activeSlideIndex] ?? null

  if (!activeItem || activeItem.slides.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2">
        <LayoutGrid size={28} className="text-obs-950" />
        <span
          className="text-[11px]"
          style={{ color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.1em' }}
        >
          {playlist ? 'SELECT AN ITEM TO VIEW SLIDES' : 'OPEN A PLAYLIST TO BEGIN'}
        </span>
      </div>
    )
  }

  const activeTheme = ('themeOverride' in activeItem && activeItem.themeOverride)
    ? activeItem.themeOverride
    : defaultBuiltInTheme()
  const selectedThemeId = getBuiltInTheme(activeTheme.id) ? activeTheme.id : 'custom'

  const applyTheme = (theme: Theme): void => {
    if (!playlist) return
    const items = [...playlist.items]
    const nextItem = {
      ...activeItem,
      slides: activeItem.slides.map(slide => applyThemeToSlide(slide, theme)),
      ...(('themeOverride' in activeItem) ? { themeOverride: theme } : {}),
    }
    items[activeItemIndex] = nextItem
    updatePlaylist({ items })

    const nextActiveSlide = nextItem.slides[activeSlideIndex] ?? null
    if (nextActiveSlide) {
      setOutputState('live')
      setLiveSlide(nextActiveSlide)
      void window.api.output.showSlide({
        slideJson: JSON.stringify(nextActiveSlide),
        transitionMs: nextActiveSlide.transitionMs,
        role: 'live',
      })
    }
  }

  const patchTheme = (patch: Partial<Theme>): void => {
    const nextTheme: Theme = {
      ...activeTheme,
      ...patch,
      id: 'custom-item-theme',
      name: 'Custom',
      isBuiltIn: false,
      createdAt: activeTheme.createdAt ?? Date.now(),
    }
    applyTheme(nextTheme)
  }

  const patchVideoBackground = (patch: { loop?: boolean; muted?: boolean }): void => {
    if (!playlist || !activeSlide || activeSlide.background.type !== 'video') return
    const items = [...playlist.items]
    const nextSlides = [...activeItem.slides]
    nextSlides[activeSlideIndex] = applyBackgroundToSlide(activeSlide, {
      ...activeSlide.background,
      ...patch,
    })
    items[activeItemIndex] = { ...activeItem, slides: nextSlides }
    updatePlaylist({ items })
    const updatedSlide = nextSlides[activeSlideIndex]!
    setLiveSlide(updatedSlide)
    void window.api.output.showSlide({
      slideJson: JSON.stringify(updatedSlide),
      transitionMs: updatedSlide.transitionMs,
      role: 'live',
    })
  }

  return (
    <div className="h-full flex flex-col">
      <div
        className="flex-shrink-0 px-3 py-2 flex items-center gap-2 flex-wrap"
        style={{ borderBottom: '1px solid var(--ui-border)', background: 'var(--ui-toolbar)' }}
      >
        <span
          style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase' }}
        >
          Theme
        </span>
        <select
          value={selectedThemeId}
          onChange={e => {
            const theme = getBuiltInTheme(e.target.value)
            if (theme) applyTheme(theme)
          }}
          className="h-7 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
        >
          {BUILTIN_THEMES.map(t => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
          {!getBuiltInTheme(activeTheme.id) && <option value="custom">Custom</option>}
        </select>
        <span style={{ width: 1, height: 18, background: 'var(--ui-border)' }} />
        <span
          style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase' }}
        >
          Background
        </span>
        <select
          value={activeTheme.background.type}
          onChange={e => {
            const t = e.target.value
            if (t === 'color') patchTheme({ background: { type: 'color', color: '#000000' } })
            if (t === 'gradient') patchTheme({ background: { type: 'gradient', from: '#101828', to: '#000000', angle: 180 } })
          }}
          className="h-7 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          title="Background type"
        >
          <option value="color">Color</option>
          <option value="gradient">Gradient</option>
          <option value="image" disabled>Image (drag from Media)</option>
          <option value="video" disabled>Video (drag from Media)</option>
        </select>
        {activeTheme.background.type === 'color' && (
          <input
            type="color"
            value={activeTheme.background.color}
            onChange={e => patchTheme({ background: { ...activeTheme.background, color: e.target.value } })}
            className="h-7 w-10 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-1"
            title="Background color"
          />
        )}
        {activeTheme.background.type === 'gradient' && (
          <>
            <input
              type="color"
              value={activeTheme.background.from}
              onChange={e => patchTheme({ background: { ...activeTheme.background, from: e.target.value } })}
              className="h-7 w-10 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-1"
              title="Gradient from"
            />
            <input
              type="color"
              value={activeTheme.background.to}
              onChange={e => patchTheme({ background: { ...activeTheme.background, to: e.target.value } })}
              className="h-7 w-10 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-1"
              title="Gradient to"
            />
            <input
              type="number"
              min={0}
              max={360}
              value={activeTheme.background.angle}
              onChange={e => patchTheme({ background: { ...activeTheme.background, angle: Number(e.target.value) || activeTheme.background.angle } })}
              className="h-7 w-16 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
              title="Gradient angle"
            />
          </>
        )}

        <input
          value={activeTheme.bodyFont.family}
          onChange={e => patchTheme({ bodyFont: { ...activeTheme.bodyFont, family: e.target.value } })}
          className="h-7 w-36 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          placeholder="Body font"
          title="Body font family"
        />
        <input
          type="number"
          min={16}
          max={120}
          value={activeTheme.bodyFont.size}
          onChange={e => patchTheme({ bodyFont: { ...activeTheme.bodyFont, size: Number(e.target.value) || activeTheme.bodyFont.size } })}
          className="h-7 w-16 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          title="Body font size"
        />
        <input
          type="color"
          value={activeTheme.bodyFont.color}
          onChange={e => patchTheme({ bodyFont: { ...activeTheme.bodyFont, color: e.target.value } })}
          className="h-7 w-10 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-1"
          title="Body font color"
        />
        <select
          value={activeTheme.bodyFont.alignment}
          onChange={e => patchTheme({ bodyFont: { ...activeTheme.bodyFont, alignment: e.target.value as 'left' | 'center' | 'right' } })}
          className="h-7 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          title="Body alignment"
        >
          <option value="left">Left</option>
          <option value="center">Center</option>
          <option value="right">Right</option>
        </select>
        <label className="flex items-center gap-1 text-[10px] text-[var(--ui-input-text)]">
          <input
            type="checkbox"
            checked={activeTheme.bodyFont.shadow}
            onChange={e => patchTheme({ bodyFont: { ...activeTheme.bodyFont, shadow: e.target.checked } })}
          />
          Shadow
        </label>

        <span style={{ width: 1, height: 18, background: 'var(--ui-border)' }} />
        <span
          style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase' }}
        >
          Title
        </span>
        <input
          value={activeTheme.titleFont.family}
          onChange={e => patchTheme({ titleFont: { ...activeTheme.titleFont, family: e.target.value } })}
          className="h-7 w-32 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          placeholder="Title font"
          title="Title font family"
        />
        <input
          type="number"
          min={10}
          max={80}
          value={activeTheme.titleFont.size}
          onChange={e => patchTheme({ titleFont: { ...activeTheme.titleFont, size: Number(e.target.value) || activeTheme.titleFont.size } })}
          className="h-7 w-14 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          title="Title font size"
        />
        <input
          type="color"
          value={activeTheme.titleFont.color}
          onChange={e => patchTheme({ titleFont: { ...activeTheme.titleFont, color: e.target.value } })}
          className="h-7 w-10 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] p-1"
          title="Title font color"
        />
        <select
          value={activeTheme.titleFont.alignment}
          onChange={e => patchTheme({ titleFont: { ...activeTheme.titleFont, alignment: e.target.value as 'left' | 'center' | 'right' } })}
          className="h-7 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-2 text-[10px] text-[var(--ui-input-text)]"
          title="Title alignment"
        >
          <option value="left">Left</option>
          <option value="center">Center</option>
          <option value="right">Right</option>
        </select>
        <label className="flex items-center gap-1 text-[10px] text-[var(--ui-input-text)]">
          <input
            type="checkbox"
            checked={activeTheme.titleFont.shadow}
            onChange={e => patchTheme({ titleFont: { ...activeTheme.titleFont, shadow: e.target.checked } })}
          />
          Shadow
        </label>

        {activeSlide?.background.type === 'video' && (
          <>
            <span style={{ width: 1, height: 18, background: 'var(--ui-border)' }} />
            <span style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              Video
            </span>
            <label className="flex items-center gap-1 text-[10px] text-[var(--ui-input-text)]">
              <input
                type="checkbox"
                checked={activeSlide.background.loop}
                onChange={e => patchVideoBackground({ loop: e.target.checked })}
              />
              Loop
            </label>
            <label className="flex items-center gap-1 text-[10px] text-[var(--ui-input-text)]">
              <input
                type="checkbox"
                checked={activeSlide.background.muted}
                onChange={e => patchVideoBackground({ muted: e.target.checked })}
              />
              Muted
            </label>
          </>
        )}
      </div>

      <div
        className="flex-1 flex items-center gap-3 px-4 overflow-x-auto"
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
    </div>
  )
}
