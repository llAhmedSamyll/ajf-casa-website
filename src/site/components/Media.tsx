import type { Media as MediaDoc } from '../../payload-types.ts'
import { Icon } from './Icons.tsx'

type Props = {
  media?: MediaDoc | null
  alt?: string
  className?: string
  /** Above the fold: load first, no lazy loading. */
  priority?: boolean
  sizes?: string
  /** Shown when there is no photo: a domain-coloured panel with its icon. */
  fallback?: string
}

/** Plain <img> with the stored WebP and its 720px card version: no image proxy, no layout shift. */
export function Img({ media, alt, className, priority, sizes = '(max-width: 760px) 100vw, 33vw', fallback = 'solidarity' }: Props) {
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
    />
  )
}
