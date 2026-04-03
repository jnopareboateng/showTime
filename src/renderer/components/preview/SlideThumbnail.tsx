import type { Slide } from '@shared/types'

interface Props {
  slide: Slide | null
  label?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'stage' | 'panel'
}

const SIZES = {
  sm: 'w-[160px] h-[90px]',
  md: 'w-[320px] h-[180px]',
  lg: 'w-[760px] h-[428px]',
  xl: 'w-[480px] h-[270px]',
  stage: 'w-full h-full',
  panel: 'w-full h-full',
}

export default function SlideThumbnail({ slide, label, size = 'sm' }: Props): JSX.Element {
  if (!slide) {
    return (
      <div
        className={`${SIZES[size]} rounded flex items-center justify-center flex-shrink-0 relative overflow-hidden`}
        style={{
          background:
            'radial-gradient(circle at top, rgba(34, 74, 140, 0.18), rgba(8, 14, 27, 0.98) 52%), linear-gradient(180deg, #09111f 0%, #050913 100%)',
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[1px]"
          style={{ background: 'rgba(140, 174, 228, 0.14)' }}
        />
        {label && (
          <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
            <div
              className="w-10 h-10 rounded-full"
              style={{
                border: '1px solid rgba(88, 121, 177, 0.28)',
                background: 'rgba(9, 18, 33, 0.78)',
              }}
            />
            <span
              className="text-[#7f98bf] text-xs tracking-[0.18em] uppercase"
              style={{ fontFamily: "'SF Mono', Menlo, monospace" }}
            >
              {label}
            </span>
          </div>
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
  } else if (bg.type === 'image') {
    backgroundStyle = {
      backgroundColor: '#000',
      backgroundImage: `url("${bg.source}")`,
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: bg.fit === 'fill' ? '100% 100%' : bg.fit,
    }
  } else {
    backgroundStyle = { backgroundColor: '#111' }
  }

  const firstTextBlock = slide.textBlocks[0]
  const secondTextBlock = slide.textBlocks[1]

  const firstScale = size === 'stage' || size === 'panel'
    ? 0.115
    : size === 'xl'
      ? 0.08
      : size === 'lg'
        ? 0.07
        : 0.04
  const secondScale = size === 'stage' || size === 'panel'
    ? 0.07
    : size === 'xl'
      ? 0.05
      : size === 'lg'
        ? 0.045
        : 0.03
  const firstMin = size === 'stage' || size === 'panel' ? 18 : size === 'xl' ? 9 : size === 'lg' ? 8 : 5
  const secondMin = size === 'stage' || size === 'panel' ? 12 : size === 'xl' ? 6 : size === 'lg' ? 5 : 4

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
