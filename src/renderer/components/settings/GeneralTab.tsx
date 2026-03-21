import { useEffect, useState } from 'react'
import { Globe, Space, Keyboard, FolderOpen, RotateCcw, Sun, Moon, Monitor } from 'lucide-react'
import { useAppStore } from '../../stores/app-store'
import type { AutocompleteDelimiter, Translation } from '@shared/types'
import { applyAppTheme } from '../../utils/theme-ui'

const inputCls = 'h-8 rounded border border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] px-3 text-xs text-[var(--ui-input-text)] outline-none focus:border-[var(--ui-input-focus)]'
const selectCls = inputCls
const labelCls = 'text-[10px] uppercase tracking-[0.12em] text-[var(--ui-card-muted)] font-mono'

export default function GeneralTab(): JSX.Element {
  const settings = useAppStore(s => s.settings)
  const updateSettings = useAppStore(s => s.updateSettings)
  const [translations, setTranslations] = useState<Translation[]>([])
  const [mediaPath, setMediaPath] = useState(settings.mediaStorePath ?? 'Default')

  useEffect(() => {
    window.api.bible.listTranslations().then(setTranslations).catch(() => {})
  }, [])

  useEffect(() => {
    setMediaPath(settings.mediaStorePath ?? 'Default')
  }, [settings.mediaStorePath])

  const handleBrowseMedia = async (): Promise<void> => {
    const path = await window.api.settings.browseMediaPath()
    if (path) {
      updateSettings({ mediaStorePath: path })
      setMediaPath(path)
    }
  }

  const handleTheme = (theme: 'dark' | 'light' | 'system'): void => {
    updateSettings({ theme })
    applyAppTheme(theme)
  }

  return (
    <div className="flex flex-col gap-6 p-6 overflow-y-auto h-full">
      {/* Default Translation */}
      <Section label="Default Bible Translation" icon={<Globe size={14} />}>
        <select
          value={settings.defaultTranslation}
          onChange={e => updateSettings({ defaultTranslation: e.target.value as string })}
          className={selectCls + ' w-48'}
        >
          {translations.map(t => (
            <option key={t.id} value={t.id}>{t.name} ({t.id})</option>
          ))}
        </select>
      </Section>

      {/* Autocomplete Delimiter */}
      <Section label="Bible Autocomplete Delimiter" icon={<Keyboard size={14} />}>
        <div className="flex gap-2">
          {(['space', 'tab', 'both'] as AutocompleteDelimiter[]).map(d => (
            <button
              key={d}
              onClick={() => updateSettings({ bibleAutocompleteDelimiter: d })}
              className={`px-3 py-1.5 rounded text-xs border transition-colors ${
                settings.bibleAutocompleteDelimiter === d
                  ? 'bg-[var(--ui-accent-bg)] border-[var(--ui-accent-border)] text-[var(--ui-accent-text)]'
                  : 'bg-[var(--ui-btn-bg)] border-[var(--ui-btn-border)] text-[var(--ui-btn-text)] hover:bg-[var(--ui-btn-hover-bg)]'
              }`}
            >
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>
      </Section>

      {/* Media Store Path */}
      <Section label="Media Storage Path" icon={<FolderOpen size={14} />}>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--ui-card-text)] truncate max-w-[280px]" title={mediaPath}>
            {mediaPath}
          </span>
          <button onClick={() => void handleBrowseMedia()} className={`px-2 py-1 rounded text-[10px] bg-[var(--ui-btn-bg)] border border-[var(--ui-btn-border)] text-[var(--ui-btn-text)] hover:bg-[var(--ui-btn-hover-bg)]`}>
            Browse…
          </button>
          <button
            onClick={() => updateSettings({ mediaStorePath: null })}
            className="p-1 rounded text-[var(--ui-card-muted)] hover:text-[var(--ui-card-text)]"
            title="Reset to default"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </Section>

      {/* Undo Depth */}
      <Section label="Undo Depth" icon={<RotateCcw size={14} />}>
        <input
          type="number"
          min={1}
          max={50}
          value={settings.undoDepth}
          onChange={e => updateSettings({ undoDepth: Math.max(1, Math.min(50, Number(e.target.value) || 10)) })}
          className={inputCls + ' w-20'}
        />
      </Section>

      {/* Song Lines Per Slide */}
      <Section label="Song Lines Per Slide" icon={<Space size={14} />}>
        <input
          type="number"
          min={1}
          max={10}
          value={settings.songLinesPerSlide}
          onChange={e => updateSettings({ songLinesPerSlide: Math.max(1, Math.min(10, Number(e.target.value) || 4)) })}
          className={inputCls + ' w-20'}
        />
      </Section>

      {/* App Theme */}
      <Section label="App Theme" icon={<Sun size={14} />}>
        <div className="flex gap-2">
          {([
            { id: 'dark' as const, icon: <Moon size={13} />, label: 'Dark' },
            { id: 'light' as const, icon: <Sun size={13} />, label: 'Light' },
            { id: 'system' as const, icon: <Monitor size={13} />, label: 'System' },
          ]).map(t => (
            <button
              key={t.id}
              onClick={() => handleTheme(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs border transition-colors ${
                settings.theme === t.id
                  ? 'bg-[var(--ui-accent-bg)] border-[var(--ui-accent-border)] text-[var(--ui-accent-text)]'
                  : 'bg-[var(--ui-btn-bg)] border-[var(--ui-btn-border)] text-[var(--ui-btn-text)] hover:bg-[var(--ui-btn-hover-bg)]'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </Section>

      {/* Projection Latency */}
      <Section label="Projection Latency Mode" icon={<Monitor size={14} />}>
        <div className="flex gap-2">
          {(['quality', 'low-latency'] as const).map(m => (
            <button
              key={m}
              onClick={() => updateSettings({ projectionLatencyMode: m })}
              className={`px-3 py-1.5 rounded text-xs border transition-colors ${
                settings.projectionLatencyMode === m
                  ? 'bg-[var(--ui-accent-bg)] border-[var(--ui-accent-border)] text-[var(--ui-accent-text)]'
                  : 'bg-[var(--ui-btn-bg)] border-[var(--ui-btn-border)] text-[var(--ui-btn-text)] hover:bg-[var(--ui-btn-hover-bg)]'
              }`}
            >
              {m === 'quality' ? 'Quality' : 'Low Latency'}
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}

function Section({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }): JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-[var(--ui-card-muted)]">{icon}</span>
        <span className={labelCls}>{label}</span>
      </div>
      <div className="pl-6">{children}</div>
    </div>
  )
}
