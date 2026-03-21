import { useState, useEffect } from 'react'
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
 *
 * Note: text block positioning and font sizes are computed from data, so they
 * remain as inline style. Only the structural/chrome styles use Tailwind.
 */
export default function SlideThumbnail({ slide, label, size = 'sm' }: Props): JSX.Element {
  if (!slide) {
    return (
      <div className={`${SIZES[size]} bg-[#0e0e18] rounded flex items-center justify-center shrink-0 relative overflow-hidden`}>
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
          <span className="text-obs-700 text-xs tracking-wide relative z-10 font-system-mono">
            {label}
          </span>
        )}
      </div>
    )
  }

  const bg = slide.background
  const isMediaBg = bg.type === 'image' || bg.type === 'video'
  const assetId = isMediaBg ? bg.assetId : null
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)

  useEffect(() => {
    setThumbUrl(null)
    setVideoUrl(null)
    if (!assetId) return
    let cancelled = false

    if (bg.type === 'image') {
      window.api.media.thumbnail(assetId).then(url => {
        if (!cancelled) setThumbUrl(url)
      }).catch(() => {})
    } else if (bg.type === 'video') {
      window.api.media.resolvePath(assetId).then(url => {
        if (!cancelled) setVideoUrl(url)
      }).catch(() => {})
    }

    return () => { cancelled = true }
  }, [assetId, bg.type])

  let backgroundStyle: React.CSSProperties = {}
  const showVideo = bg.type === 'video' && !!videoUrl

  if (bg.type === 'color') {
    backgroundStyle = { backgroundColor: bg.color }
  } else if (bg.type === 'gradient') {
    backgroundStyle = {
      background: `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})`,
    }
  } else if (thumbUrl) {
    backgroundStyle = {
      backgroundImage: `url(${thumbUrl})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  } else if (!showVideo) {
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
      className={`${SIZES[size]} rounded overflow-hidden shrink-0 relative`}
      style={{ ...backgroundStyle, backgroundColor: showVideo ? '#000' : backgroundStyle.backgroundColor }}
    >
      {/* Video background — loops silently */}
      {showVideo && (
        <video
          src={videoUrl!}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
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
        <div className="absolute bottom-0.5 left-0.5 text-[6px] text-white/40 bg-black/50 px-1 rounded font-system-mono">
          {label}
        </div>
      )}
    </div>
  )
}
