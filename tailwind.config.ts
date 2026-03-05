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
