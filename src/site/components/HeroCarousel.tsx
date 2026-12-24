'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'

import type { Media as MediaDoc } from '../../payload-types.ts'
import { Icon } from './Icons.tsx'
import { Img } from './Media.tsx'

export type Slide = {
  id: string
  media: Pick<MediaDoc, 'url' | 'alt' | 'width' | 'height' | 'focalX' | 'focalY' | 'sizes'>
  caption?: string | null
  href?: string | null
}
type Labels = { label: string; prev: string; next: string; goTo: string; pause: string; play: string; of: string; see: string }

const INTERVAL = 6500

/**
 * Homepage photo carousel. Cross-fades between CMS photos with a slow zoom, and:
 * - pauses while hovered, focused or touched, and while the tab is hidden;
 * - has a visible pause/play button, dots and arrows (WCAG 2.2.2), keyboard arrows and swipe;
 * - with "reduce motion" it does not rotate by itself and does not zoom.
 * The first photo is in the server HTML (no blank hero before JavaScript loads).
 */
export function HeroCarousel({ slides, labels, dir }: { slides: Slide[]; labels: Labels; dir: 'rtl' | 'ltr' }) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false) // hover, focus or touch
  const [reduced, setReduced] = useState(false)
  const [visible, setVisible] = useState(true)
  const touchX = useRef<number | null>(null)
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const count = slides.length

  // Hovering anywhere on the hero (text included, which sits above the photos) pauses the rotation.
  useEffect(() => {
    const area = root.current?.parentElement
    if (!area) return
    const enter = () => setHeld(true)
    const leave = () => setHeld(false)
    area.addEventListener('mouseenter', enter)
    area.addEventListener('mouseleave', leave)
    return () => { area.removeEventListener('mouseenter', enter); area.removeEventListener('mouseleave', leave) }
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => { setReduced(mq.matches); if (mq.matches) setPlaying(false) }
    apply()
    mq.addEventListener('change', apply)
    const onVis = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => { mq.removeEventListener('change', apply); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  const go = useCallback((step: number) => setIndex((i) => (i + step + count) % count), [count])
  const running = playing && !held && visible && count > 1

  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => go(1), INTERVAL)
    return () => clearTimeout(t)
  }, [running, index, go])

  useEffect(() => () => { if (resumeTimer.current) clearTimeout(resumeTimer.current) }, [])

  if (!count) return null
  const fmt = (s: string, v: Record<string, number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(v[k] ?? ''))
  const current = slides[index]

  return (
    <div
      ref={root}
      className={`carousel ${reduced ? 'carousel-still' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.label}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false) }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null
        setHeld(true)
        if (resumeTimer.current) clearTimeout(resumeTimer.current)
      }}
      onTouchEnd={(e) => {
        const start = touchX.current
        touchX.current = null
        if (start !== null) {
          const dx = (e.changedTouches[0]?.clientX ?? start) - start
          if (Math.abs(dx) > 45) go((dx < 0) === (dir === 'ltr') ? 1 : -1)
        }
        // Touch pauses; rotation resumes a few seconds after the finger leaves.
        resumeTimer.current = setTimeout(() => setHeld(false), 5000)
      }}
      onKeyDown={(e) => {
        const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
        const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
        if (e.key === forward) { e.preventDefault(); go(1) }
        if (e.key === back) { e.preventDefault(); go(-1) }
      }}
    >
      <div className="carousel-track" aria-live={running ? 'off' : 'polite'}>
        {slides.map((s, i) => (
          <div
            key={s.id}
            className={`carousel-slide ${i === index ? 'is-active' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={fmt(labels.of, { a: i + 1, b: count })}
            aria-hidden={i !== index}
            style={{ '--slide-duration': `${INTERVAL + 1500}ms`, '--slide-bg': `url("${(s.media.sizes?.card?.url ?? s.media.url ?? '').replace(/["\\]/g, '')}")` } as CSSProperties}
          >
            <Img media={s.media} priority={i === 0} sizes="100vw" />
          </div>
        ))}
      </div>

      {current?.caption && (
        <p className="carousel-caption" key={current.id}>
          {current.href ? (
            <Link href={current.href} tabIndex={0}>{current.caption}<Icon name="arrow" size={16} /></Link>
          ) : (
            <span>{current.caption}</span>
          )}
        </p>
      )}

      {count > 1 && (
        <div className="carousel-controls">
          <button type="button" className="carousel-btn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? labels.pause : labels.play} aria-pressed={!playing}>
            {playing ? (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
            )}
          </button>
          <button type="button" className="carousel-btn carousel-prev" onClick={() => go(-1)} aria-label={labels.prev}><Icon name="arrow" size={18} /></button>
          <ol className="carousel-dots">
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={i === index ? 'is-active' : ''}
                  aria-label={fmt(labels.goTo, { n: i + 1 })}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setIndex(i)}
                >
                  <span className={`carousel-progress ${running && i === index ? 'is-running' : ''}`} style={{ animationDuration: `${INTERVAL}ms` }} key={`${index}-${running}`} />
                </button>
              </li>
            ))}
          </ol>
          <span className="carousel-count" aria-hidden="true"><bdi>{index + 1} / {count}</bdi></span>
          <button type="button" className="carousel-btn carousel-next" onClick={() => go(1)} aria-label={labels.next}><Icon name="arrow" size={18} /></button>
        </div>
      )}
    </div>
  )
}
