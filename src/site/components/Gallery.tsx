'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { Media as MediaDoc } from '../../payload-types.ts'
import { Icon } from './Icons.tsx'
import { Img } from './Media.tsx'

type Labels = { open: string; prev: string; next: string; close: string; of: string; more: string }
type Photo = Pick<MediaDoc, 'id' | 'url' | 'alt' | 'width' | 'height' | 'focalX' | 'focalY' | 'sizes'>

const SHOWN = 7

/**
 * Photo grid with a full-screen viewer. The grid shape follows the number of photos so it never
 * looks half empty; the viewer shows each photo whole (no crop), with keyboard and swipe navigation.
 * Labels arrive already formatted ({n}, {a}, {b} placeholders) so this stays a small client file.
 */
export function Gallery({ photos, labels, dir }: { photos: Photo[]; labels: Labels; dir: 'rtl' | 'ltr' }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const touch = useRef<number | null>(null)
  const count = photos.length
  const shown = photos.slice(0, SHOWN)
  const hidden = count - shown.length

  const show = (i: number) => {
    setIndex(i)
    dialog.current?.showModal()
  }
  const go = useCallback((step: number) => setIndex((i) => (i + step + count) % count), [count])

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    const onKey = (e: KeyboardEvent) => {
      if (!el.open) return
      const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      if (e.key === forward) { e.preventDefault(); go(1) }
      if (e.key === back) { e.preventDefault(); go(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dir, go])

  if (!count) return null
  const current = photos[index]
  const fmt = (s: string, v: Record<string, number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(v[k] ?? ''))

  return (
    <>
      <ul className="gallery-grid" data-count={Math.min(count, SHOWN)}>
        {shown.map((p, i) => (
          <li key={p.id}>
            <button type="button" className="gallery-tile" onClick={() => show(i)} aria-label={fmt(labels.open, { n: i + 1 })}>
              <Img media={p} sizes={i === 0 ? '(max-width: 760px) 100vw, 560px' : '(max-width: 760px) 50vw, 280px'} />
              {i === shown.length - 1 && hidden > 0 && <span className="gallery-more">{fmt(labels.more, { n: hidden })}</span>}
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={fmt(labels.of, { a: index + 1, b: count })}
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}
        onTouchStart={(e) => { touch.current = e.touches[0]?.clientX ?? null }}
        onTouchEnd={(e) => {
          if (touch.current === null) return
          const dx = (e.changedTouches[0]?.clientX ?? touch.current) - touch.current
          touch.current = null
          if (Math.abs(dx) < 50) return
          go((dx < 0) === (dir === 'ltr') ? 1 : -1)
        }}
      >
        {current && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.url ?? ''} alt={current.alt ?? ''} width={current.width ?? undefined} height={current.height ?? undefined} />
            <figcaption>
              <span>{current.alt}</span>
              <span className="lightbox-count">{fmt(labels.of, { a: index + 1, b: count })}</span>
            </figcaption>
          </figure>
        )}
        <button type="button" className="lightbox-btn lightbox-close" onClick={() => dialog.current?.close()} aria-label={labels.close}><Icon name="close" /></button>
        {count > 1 && (
          <>
            <button type="button" className="lightbox-btn lightbox-prev" onClick={() => go(-1)} aria-label={labels.prev}><Icon name="arrow" /></button>
            <button type="button" className="lightbox-btn lightbox-next" onClick={() => go(1)} aria-label={labels.next}><Icon name="arrow" /></button>
          </>
        )}
      </dialog>
    </>
  )
}
