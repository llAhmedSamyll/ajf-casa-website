import type { Media as MediaDoc } from '../../payload-types.ts'
import { Icon } from './Icons.tsx'

type Props = {
  media?: Pick<MediaDoc, 'url' | 'alt' | 'width' | 'height' | 'focalX' | 'focalY' | 'sizes'> | null
  alt?: string
  className?: string
  /** Above the fold: load first, no lazy loading. */
  priority?: boolean
  sizes?: string
  /** Shown when there is no photo: a domain-coloured panel with its icon. */
  fallback?: string
  /** Logos and other images shown whole (object-fit: contain) need no crop position. */
  whole?: boolean
}

type Focal = Pick<MediaDoc, 'focalX' | 'focalY' | 'width' | 'height'>

/**
 * Where a cropped photo is anchored (CSS object-position). Uses the focal point the editor set in
 * the media library ("Edit image" > focal point). Untouched photos are stored at 50/50: tall phone
 * photos then anchor a little above the middle, where faces usually are, instead of on people's feet.
 */
export function objectPosition(m?: Focal | null) {
  if (!m) return undefined
  const x = typeof m.focalX === 'number' ? m.focalX : 50
  const y = typeof m.focalY === 'number' ? m.focalY : 50
  const untouched = x === 50 && y === 50
  const tall = (m.height ?? 0) > (m.width ?? 0) * 1.05
  return `${x}% ${untouched && tall ? 32 : y}%`
}

/** Plain <img> with the stored WebP and its 720px card version: no image proxy, no layout shift. */
export function Img({ media, alt, className, priority, sizes = '(max-width: 760px) 100vw, 33vw', fallback = 'solidarity', whole }: Props) {
  if (!media?.url) {
    return (
      <div className={`img-fallback tone-${fallback} ${className ?? ''}`} aria-hidden="true">
        <Icon name={fallback} size={44} />
      </div>
    )
  }
  const card = media.sizes?.card
  const srcSet = [card?.url && card.width ? `${card.url} ${card.width}w` : null, media.width ? `${media.url} ${media.width}w` : null]
    .filter(Boolean)
    .join(', ')
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={card?.url && !priority ? card.url : media.url}
      srcSet={srcSet || undefined}
      sizes={srcSet ? sizes : undefined}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      alt={alt ?? media.alt ?? ''}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      style={whole ? undefined : { objectPosition: objectPosition(media) }}
    />
  )
}
