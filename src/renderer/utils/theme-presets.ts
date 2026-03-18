import type { Theme } from '@shared/types'

const now = Date.now()

export const BUILTIN_THEMES: Theme[] = [
  {
    id: 'default-dark',
    name: 'Default Dark',
    createdAt: now,
    isBuiltIn: true,
    background: { type: 'color', color: '#000000' },
    titleFont: {
      id: 'default-dark-title',
      name: 'Default Dark Title',
      family: 'Montserrat, Arial Bold, sans-serif',
      size: 40,
      weight: 700,
      color: '#DDDDDD',
      shadow: true,
      shadowColor: '#00000066',
      lineHeight: 1.2,
      letterSpacing: 0,
      alignment: 'center',
    },
    bodyFont: {
      id: 'default-dark-body',
      name: 'Default Dark Body',
      family: 'Open Sans, Arial, sans-serif',
      size: 72,
      weight: 400,
      color: '#FFFFFF',
      shadow: true,
      shadowColor: '#00000088',
      lineHeight: 1.3,
      letterSpacing: 0,
      alignment: 'center',
    },
  },
  {
    id: 'worship-dark',
    name: 'Worship Dark',
    createdAt: now,
    isBuiltIn: true,
    background: { type: 'gradient', from: '#0b1220', to: '#04070d', angle: 180 },
    titleFont: {
      id: 'worship-dark-title',
      name: 'Worship Dark Title',
      family: 'Merriweather, Georgia, serif',
      size: 38,
      weight: 700,
      color: '#C9D8FF',
      shadow: true,
      shadowColor: '#00000099',
      lineHeight: 1.2,
      letterSpacing: 0.2,
      alignment: 'center',
    },
    bodyFont: {
      id: 'worship-dark-body',
      name: 'Worship Dark Body',
      family: 'Lato, Arial, sans-serif',
      size: 70,
      weight: 400,
      color: '#F4F8FF',
      shadow: true,
      shadowColor: '#00000099',
      lineHeight: 1.35,
      letterSpacing: 0,
      alignment: 'center',
    },
  },
  {
    id: 'clean-white',
    name: 'Clean White',
    createdAt: now,
    isBuiltIn: true,
    background: { type: 'color', color: '#F8FAFC' },
    titleFont: {
      id: 'clean-white-title',
      name: 'Clean White Title',
      family: 'Montserrat, Arial Bold, sans-serif',
      size: 38,
      weight: 700,
      color: '#0F172A',
      shadow: false,
      shadowColor: '#00000000',
      lineHeight: 1.2,
      letterSpacing: 0,
      alignment: 'center',
    },
    bodyFont: {
      id: 'clean-white-body',
      name: 'Clean White Body',
      family: 'Open Sans, Arial, sans-serif',
      size: 68,
      weight: 400,
      color: '#111827',
      shadow: false,
      shadowColor: '#00000000',
      lineHeight: 1.3,
      letterSpacing: 0,
      alignment: 'center',
    },
  },
]

export function getBuiltInTheme(id: string): Theme | null {
  return BUILTIN_THEMES.find(t => t.id === id) ?? null
}

export function defaultBuiltInTheme(): Theme {
  return BUILTIN_THEMES[0]!
}
