import type { Slide } from '@shared/types'

interface Props {
  slide: Slide | null
  label?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const SIZES = {
  sm:  'w-[160px] h-[90px]',
  md:  'w-[320px] h-[180px]',
  lg:  'w-[640px] h-[360px]',
  xl:  'w-[480px] h-[270px]',
}

/**
 * CSS-rendered slide thumbnail.
 * Approximates the slide appearance without WebGL — suitable for operator preview.
 * The actual output uses the WebGL renderer.
 *
 * Sizes:
 *   sm  — 160×90  (slide tray)
 *   md  — 320×180 (compact preview)
 *   lg  — 640×360 (large preview)
 *   xl  — 480×270 (PROGRAM monitor in dual-monitor layout)
 */
export default function SlideThumbnail({ slide, label, size = 'sm' }: Props): JSX.Element {
  if (!slide) {
    return (
      <div
        className={`${SIZES[size]} bg-[#0e0e18] rounded flex items-center justify-center flex-shrink-0 relative overflow-hidden`}
      >
        {/* Subtle grid for empty state depth */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />
        {label && (
          <span className="text-[#3a3a52] text-xs tracking-wide relative z-10" style={{ fontFamily: "'SF Mono', Menlo, monospace" }}>
            {label}
          </span>
        )}
      </div>
    )
  }

  const bg = slide.background
  let backgroundStyle: React.CSSProperties = {}

  if (bg.type === 'color') {
    backgroundStyle = { backgroundColor: bg.color }
  } else if (bg.type === 'gradient') {
    backgroundStyle = {
      background: `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})`,
    }
  } else {
    backgroundStyle = { backgroundColor: '#111' }
  }

  const firstTextBlock  = slide.textBlocks[0]
  const secondTextBlock = slide.textBlocks[1]

  // Font scale tuned per thumbnail dimension
  const firstScale  = size === 'xl' ? 0.08 : size === 'lg' ? 0.06 : 0.04
  const secondScale = size === 'xl' ? 0.05 : size === 'lg' ? 0.04 : 0.03
  const firstMin    = size === 'xl' ? 9    : size === 'lg' ? 7    : 5
  const secondMin   = size === 'xl' ? 6    : size === 'lg' ? 5    : 4

  return (
    <div
      className={`${SIZES[size]} rounded overflow-hidden flex-shrink-0 relative`}
      style={backgroundStyle}
    >
      {firstTextBlock && (
        <div
          className="absolute text-center px-1"
          style={{
            left: `${firstTextBlock.position.x}%`,
            top: `${firstTextBlock.position.y}%`,
            width: `${firstTextBlock.position.width}%`,
            height: `${firstTextBlock.position.height}%`,
            color: firstTextBlock.fontPreset.color,
            fontSize: `${Math.max(firstTextBlock.fontPreset.size * firstScale, firstMin)}px`,
            fontFamily: firstTextBlock.fontPreset.family,
            fontWeight: firstTextBlock.fontPreset.weight,
            lineHeight: firstTextBlock.fontPreset.lineHeight,
            textAlign: firstTextBlock.fontPreset.alignment,
            textShadow: firstTextBlock.fontPreset.shadow
              ? `0 1px 2px ${firstTextBlock.fontPreset.shadowColor}`
              : 'none',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {firstTextBlock.content}
        </div>
      )}
      {secondTextBlock && (
        <div
          className="absolute text-center px-1"
          style={{
            left: `${secondTextBlock.position.x}%`,
            top: `${secondTextBlock.position.y}%`,
            width: `${secondTextBlock.position.width}%`,
            height: `${secondTextBlock.position.height}%`,
            color: secondTextBlock.fontPreset.color,
            fontSize: `${Math.max(secondTextBlock.fontPreset.size * secondScale, secondMin)}px`,
            fontFamily: secondTextBlock.fontPreset.family,
            fontWeight: secondTextBlock.fontPreset.weight,
            textAlign: secondTextBlock.fontPreset.alignment,
            overflow: 'hidden',
          }}
        >
          {secondTextBlock.content}
        </div>
      )}
      {label && (
        <div
          className="absolute bottom-0.5 left-0.5 text-[6px] text-white/40 bg-black/50 px-1 rounded"
          style={{ fontFamily: "'SF Mono', Menlo, monospace" }}
        >
          {label}
        </div>
      )}
    </div>
  )
}
