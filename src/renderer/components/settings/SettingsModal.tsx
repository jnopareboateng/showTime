import { useState, useEffect } from 'react'
import { X, Monitor, Keyboard, Settings } from 'lucide-react'
import { useAppStore } from '../../stores/app-store'
import DisplaysTab from './DisplaysTab'
import ShortcutsTab from './ShortcutsTab'
import GeneralTab from './GeneralTab'

type SettingsTab = 'displays' | 'shortcuts' | 'general'

const TABS: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: 'displays',  label: 'Displays',  icon: <Monitor size={14} /> },
  { id: 'shortcuts', label: 'Shortcuts', icon: <Keyboard size={14} /> },
  { id: 'general',   label: 'General',   icon: <Settings size={14} /> },
]

export default function SettingsModal(): JSX.Element {
  const closeSettings = useAppStore(s => s.closeSettings)
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { e.stopPropagation(); closeSettings() }
    }
    window.addEventListener('keydown', handler, true)
    return () => window.removeEventListener('keydown', handler, true)
  }, [closeSettings])

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="flex rounded-lg overflow-hidden shadow-2xl border border-[var(--ui-border)]"
        style={{ width: '720px', height: '520px', background: 'var(--ui-panel)' }}
      >
        {/* Sidebar */}
        <div className="flex flex-col w-44 shrink-0 border-r border-[var(--ui-border)]" style={{ background: 'var(--ui-toolbar)' }}>
          <div className="flex items-center gap-2 px-4 py-4">
            <Settings size={16} className="text-[var(--ui-accent-text)]" />
            <span className="text-sm font-semibold text-[var(--ui-card-text)]">Settings</span>
          </div>

          <nav className="flex flex-col gap-0.5 px-2 flex-1">
            {TABS.map(tab => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded text-xs transition-colors ${
                    active
                      ? 'bg-[var(--ui-accent-bg)] text-[var(--ui-accent-text)] font-medium'
                      : 'text-[var(--ui-card-muted)] hover:text-[var(--ui-card-text)] hover:bg-[var(--ui-card-bg)]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              )
            })}
          </nav>

          <div className="px-4 py-3 text-[9px] text-[var(--ui-card-muted)] font-mono">
            ShowTime v0.1
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-[var(--ui-border)] shrink-0">
            <h2 className="text-sm font-semibold text-[var(--ui-card-text)]">
              {TABS.find(t => t.id === activeTab)?.label}
            </h2>
            <button
              onClick={closeSettings}
              className="p-1 rounded text-[var(--ui-card-muted)] hover:text-[var(--ui-card-text)] hover:bg-[var(--ui-card-bg)] transition-colors"
              title="Close settings (Esc)"
            >
              <X size={16} />
            </button>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'displays' && <DisplaysTab />}
            {activeTab === 'shortcuts' && <ShortcutsTab />}
            {activeTab === 'general' && <GeneralTab />}
          </div>
        </div>
      </div>
    </div>
  )
}
