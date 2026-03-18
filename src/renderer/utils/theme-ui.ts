import type { Theme } from '@shared/types'

function clamp(n: number): number {
  return Math.max(0, Math.min(255, n))
}

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const h = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  return {
    r: Number.parseInt(h.slice(0, 2), 16),
    g: Number.parseInt(h.slice(2, 4), 16),
    b: Number.parseInt(h.slice(4, 6), 16),
  }
}

function toHex(r: number, g: number, b: number): string {
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`
}

function shade(hex: string, delta: number): string {
  const c = parseHex(hex)
  if (!c) return hex
  return toHex(c.r + delta, c.g + delta, c.b + delta)
}

export function applyOperatorUiTheme(theme: Theme): void {
  const root = document.documentElement
  if (!root) return

  const base = theme.background.type === 'color'
    ? theme.background.color
    : theme.background.type === 'gradient'
      ? theme.background.from
      : '#0c0c14'

  const uiBg = base
  const panel = shade(base, 8)
  const panel2 = shade(base, 14)
  const toolbar = shade(base, 4)
  const border = shade(base, 24)

  root.style.setProperty('--ui-bg', uiBg)
  root.style.setProperty('--ui-panel', panel)
  root.style.setProperty('--ui-panel-2', panel2)
  root.style.setProperty('--ui-toolbar', toolbar)
  root.style.setProperty('--ui-border', border)
  root.style.setProperty('--ui-btn-bg', '#18182a')
  root.style.setProperty('--ui-btn-border', '#2a2a3e')
  root.style.setProperty('--ui-btn-text', '#9090aa')
  root.style.setProperty('--ui-btn-hover-bg', '#22223a')
  root.style.setProperty('--ui-btn-hover-text', '#c0c0d8')
  root.style.setProperty('--ui-input-bg', '#0f0f1a')
  root.style.setProperty('--ui-input-border', '#2a2a3e')
  root.style.setProperty('--ui-input-text', '#d0d0e8')
  root.style.setProperty('--ui-input-placeholder', '#4a4a62')
  root.style.setProperty('--ui-input-focus', '#2563eb')
  root.style.setProperty('--ui-card-bg', '#0c0c18')
  root.style.setProperty('--ui-card-border', '#1e1e2c')
  root.style.setProperty('--ui-card-text', '#9090b8')
  root.style.setProperty('--ui-card-muted', '#4a4a62')
  root.style.setProperty('--ui-accent-bg', 'rgba(37, 99, 235, 0.15)')
  root.style.setProperty('--ui-accent-border', 'rgba(37, 99, 235, 0.3)')
  root.style.setProperty('--ui-accent-text', '#93c5fd')
  root.style.setProperty('--ui-body-text', '#e2e2ea')
  root.style.setProperty('--ui-focus-ring', 'rgba(37, 99, 235, 0.55)')
  root.style.setProperty('--ui-scrollbar-thumb', '#2e2e40')
  root.style.setProperty('--ui-scrollbar-thumb-hover', '#3e3e52')
}

const UI_PRESETS = {
  default: {
    bg: '#0c0c14',
    panel: '#0f0f19',
    panel2: '#14141f',
    toolbar: '#0a0a12',
    border: '#1a1a26',
    btnBg: '#18182a',
    btnBorder: '#2a2a3e',
    btnText: '#9090aa',
    btnHoverBg: '#22223a',
    btnHoverText: '#c0c0d8',
    inputBg: '#0f0f1a',
    inputBorder: '#2a2a3e',
    inputText: '#d0d0e8',
    inputPlaceholder: '#4a4a62',
    inputFocus: '#2563eb',
    cardBg: '#0c0c18',
    cardBorder: '#1e1e2c',
    cardText: '#9090b8',
    cardMuted: '#4a4a62',
    accentBg: 'rgba(37, 99, 235, 0.15)',
    accentBorder: 'rgba(37, 99, 235, 0.3)',
    accentText: '#93c5fd',
    bodyText: '#e2e2ea',
    focusRing: 'rgba(37, 99, 235, 0.55)',
    scrollbarThumb: '#2e2e40',
    scrollbarThumbHover: '#3e3e52',
  },
  blackout: {
    bg: '#030306',
    panel: '#05050a',
    panel2: '#07070d',
    toolbar: '#020204',
    border: '#0f1118',
    btnBg: '#090a10',
    btnBorder: '#171a24',
    btnText: '#6f7588',
    btnHoverBg: '#121622',
    btnHoverText: '#9ea7be',
    inputBg: '#0c1019',
    inputBorder: '#1c2230',
    inputText: '#b5c0d6',
    inputPlaceholder: '#5a6479',
    inputFocus: '#355fb8',
    cardBg: '#0a0f18',
    cardBorder: '#171f2d',
    cardText: '#94a4c1',
    cardMuted: '#5a6479',
    accentBg: 'rgba(77, 122, 216, 0.16)',
    accentBorder: 'rgba(77, 122, 216, 0.34)',
    accentText: '#9db8ec',
    bodyText: '#c9d2e4',
    focusRing: 'rgba(77, 122, 216, 0.55)',
    scrollbarThumb: '#2a3348',
    scrollbarThumbHover: '#384461',
  },
  white: {
    // Softer "studio light" profile that stays readable with existing
    // dark control styling across the app.
    bg: '#e4e8f0',
    panel: '#d7dde8',
    panel2: '#ccd4e2',
    toolbar: '#dce2ec',
    border: '#b8c1d3',
    btnBg: '#f4f7fc',
    btnBorder: '#b8c1d3',
    btnText: '#2f3b52',
    btnHoverBg: '#e7edf7',
    btnHoverText: '#111827',
    inputBg: '#f7f9fd',
    inputBorder: '#b8c1d3',
    inputText: '#1f2937',
    inputPlaceholder: '#637189',
    inputFocus: '#2563eb',
    cardBg: '#eef2f9',
    cardBorder: '#b8c1d3',
    cardText: '#1f2937',
    cardMuted: '#5f6f89',
    accentBg: '#dbeafe',
    accentBorder: '#93c5fd',
    accentText: '#1d4ed8',
    bodyText: '#1f2937',
    focusRing: 'rgba(37, 99, 235, 0.45)',
    scrollbarThumb: '#9aa6bd',
    scrollbarThumbHover: '#7e8ca7',
  },
  logo: {
    bg: '#0f1118',
    panel: '#121826',
    panel2: '#172033',
    toolbar: '#0d1220',
    border: '#23314f',
    btnBg: '#131b2e',
    btnBorder: '#2b3c60',
    btnText: '#8ca3d6',
    btnHoverBg: '#1d2840',
    btnHoverText: '#c8d6f2',
    inputBg: '#11182a',
    inputBorder: '#2b3c60',
    inputText: '#d3def5',
    inputPlaceholder: '#6f82ab',
    inputFocus: '#4d7ad8',
    cardBg: '#101a2d',
    cardBorder: '#23314f',
    cardText: '#c2d0ee',
    cardMuted: '#6f82ab',
    accentBg: 'rgba(77, 122, 216, 0.18)',
    accentBorder: 'rgba(116, 157, 230, 0.4)',
    accentText: '#b9ccf1',
    bodyText: '#d3def5',
    focusRing: 'rgba(116, 157, 230, 0.55)',
    scrollbarThumb: '#40547f',
    scrollbarThumbHover: '#5670a5',
  },
} as const

export type OperatorUiPreset = keyof typeof UI_PRESETS

export function applyOperatorUiPreset(preset: OperatorUiPreset): void {
  const root = document.documentElement
  if (!root) return
  const p = UI_PRESETS[preset]
  root.style.setProperty('--ui-bg', p.bg)
  root.style.setProperty('--ui-panel', p.panel)
  root.style.setProperty('--ui-panel-2', p.panel2)
  root.style.setProperty('--ui-toolbar', p.toolbar)
  root.style.setProperty('--ui-border', p.border)
  root.style.setProperty('--ui-btn-bg', p.btnBg)
  root.style.setProperty('--ui-btn-border', p.btnBorder)
  root.style.setProperty('--ui-btn-text', p.btnText)
  root.style.setProperty('--ui-btn-hover-bg', p.btnHoverBg)
  root.style.setProperty('--ui-btn-hover-text', p.btnHoverText)
  root.style.setProperty('--ui-input-bg', p.inputBg)
  root.style.setProperty('--ui-input-border', p.inputBorder)
  root.style.setProperty('--ui-input-text', p.inputText)
  root.style.setProperty('--ui-input-placeholder', p.inputPlaceholder)
  root.style.setProperty('--ui-input-focus', p.inputFocus)
  root.style.setProperty('--ui-card-bg', p.cardBg)
  root.style.setProperty('--ui-card-border', p.cardBorder)
  root.style.setProperty('--ui-card-text', p.cardText)
  root.style.setProperty('--ui-card-muted', p.cardMuted)
  root.style.setProperty('--ui-accent-bg', p.accentBg)
  root.style.setProperty('--ui-accent-border', p.accentBorder)
  root.style.setProperty('--ui-accent-text', p.accentText)
  root.style.setProperty('--ui-body-text', p.bodyText)
  root.style.setProperty('--ui-focus-ring', p.focusRing)
  root.style.setProperty('--ui-scrollbar-thumb', p.scrollbarThumb)
  root.style.setProperty('--ui-scrollbar-thumb-hover', p.scrollbarThumbHover)
}
