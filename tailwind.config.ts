import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

const config: Config = {
  content: [
    './src/renderer/**/*.{ts,tsx,html}',
    './src/output/**/*.{ts,tsx,html}',
  ],
  theme: {
    extend: {
      colors: {
        // PRD Appendix B — Design System Tokens
        trust:     '#2563EB',  // primary / action
        live:      '#10B981',  // LIVE indicator / success
        preview:   '#F59E0B',  // operator preview / warning
        danger:    '#EF4444',  // blackout / destructive
        'dark-ui': '#1F2937',  // operator background
        'light-bg':'#F9FAFB',  // prep mode background

        // CSS custom-property surfaces (from globals.css :root)
        ui: {
          bg:          'var(--ui-bg)',
          panel:       'var(--ui-panel)',
          'panel-2':   'var(--ui-panel-2)',
          toolbar:     'var(--ui-toolbar)',
          border:      'var(--ui-border)',
          'card-bg':   'var(--ui-card-bg)',
          'card-border':'var(--ui-card-border)',
          'card-text': 'var(--ui-card-text)',
          'card-muted':'var(--ui-card-muted)',
          'btn-bg':    'var(--ui-btn-bg)',
          'btn-border':'var(--ui-btn-border)',
          'btn-text':  'var(--ui-btn-text)',
          'btn-hover-bg':   'var(--ui-btn-hover-bg)',
          'btn-hover-text': 'var(--ui-btn-hover-text)',
          'input-bg':       'var(--ui-input-bg)',
          'input-border':   'var(--ui-input-border)',
          'input-text':     'var(--ui-input-text)',
          'input-placeholder':'var(--ui-input-placeholder)',
          'input-focus':    'var(--ui-input-focus)',
          'accent-bg':      'var(--ui-accent-bg)',
          'accent-border':  'var(--ui-accent-border)',
          'accent-text':    'var(--ui-accent-text)',
          'body-text':      'var(--ui-body-text)',
        },
        // Hardcoded obsidian palette (used inline throughout UI)
        obs: {
          100: '#c0c0d8',
          200: '#9090b8',
          300: '#7070a0',
          400: '#6060a0',
          500: '#5a5a72',
          600: '#4a4a62',
          700: '#3a3a52',
          800: '#2e2e40',
          900: '#22222e',
          950: '#1e1e2c',
          1000: '#1a1a26',
        },
      },
      fontFamily: {
        ui:     ['Inter', '-apple-system', 'Segoe UI', 'Arial', 'sans-serif'],
        output: ['Montserrat', 'Arial', 'sans-serif'],
        body:   ['Open Sans', 'Arial', 'sans-serif'],
      },
      fontSize: {
        // minimum output font per PRD
        'output-min': ['60pt', { lineHeight: '1.2' }],
      },
      spacing: {
        // 8px grid base unit per PRD
        grid: '8px',
      },
      minHeight: {
        btn: '40px', // touch-safe minimum
      },
      transitionDuration: {
        slide: '300ms',  // slide transition
        ui: '150ms',     // UI interaction
      },
      borderRadius: {
        DEFAULT: '6px',
      },
    },
  },
  plugins: [typography],
}

export default config
