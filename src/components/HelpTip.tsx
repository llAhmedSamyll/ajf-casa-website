'use client'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * The small "?" beside a title, a button or a field: the only place where explanations live, on the site and in
 * the dashboard. Opens on hover, on keyboard focus and on tap; closes on Escape, on a tap elsewhere or on scroll.
 * It is drawn above everything (Popover API, plain fixed box on older browsers) and always kept inside the screen.
 */
export function HelpTip({ children, label = '؟ / ?', className }: { children: ReactNode; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const pinned = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const button = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLSpanElement>(null)
  const id = useId()

  const show = useCallback(() => { clearTimeout(timer.current); setOpen(true) }, [])
  const hide = useCallback(() => { clearTimeout(timer.current); pinned.current = false; setOpen(false) }, [])
  const leave = () => { if (!pinned.current) timer.current = setTimeout(() => setOpen(false), 160) }

  useLayoutEffect(() => {
    const b = button.current, x = box.current
    if (!open || !b || !x) return
    try { x.showPopover?.() } catch { /* already shown, or not supported: the fixed box is enough */ }
    const r = b.getBoundingClientRect(), w = x.offsetWidth, h = x.offsetHeight
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, gap = 8
    const below = r.bottom + gap + h <= vh - 8 || r.top - gap - h < 8
    x.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - w / 2), Math.max(8, vw - w - 8))}px`
    x.style.top = `${Math.max(8, below ? Math.min(r.bottom + gap, vh - h - 8) : r.top - gap - h)}px`
    x.style.visibility = 'visible'
  }, [open])

  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { const t = e.target as Node; if (!button.current?.contains(t) && !box.current?.contains(t)) hide() }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); hide() } }
    document.addEventListener('pointerdown', away, true)
    document.addEventListener('keydown', key, true)
    window.addEventListener('scroll', away, true)
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('pointerdown', away, true)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', away, true)
      window.removeEventListener('resize', hide)
    }
  }, [open, hide])
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <span className={`tip${className ? ` ${className}` : ''}`}>
      <button
        ref={button} type="button" className="tip__btn" aria-label={label} aria-expanded={open} aria-describedby={open ? id : undefined}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') show() }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') leave() }}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show() }}
        onBlur={hide}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (pinned.current) hide(); else { pinned.current = true; show() } }}
      >
        <span aria-hidden="true">?</span>
      </button>
      {open && (
        <span ref={box} id={id} role="tooltip" popover="manual" className="tip__box" style={{ visibility: 'hidden' }}
          onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={(e) => { if (e.pointerType === 'mouse') leave() }}>
          {children}
        </span>
      )}
    </span>
  )
}
