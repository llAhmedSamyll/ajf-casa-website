'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { LANG_COOKIE, switchPath, type Lang } from '../i18n.ts'
import { Icon } from './Icons.tsx'

/**
 * Adds data-scrolled to <html> so the sticky header shows its shadow. Two thresholds (on past 24px,
 * off below 4px) so tiny scroll movements near the top never toggle it back and forth, and at most
 * one update per frame. The header's height never depends on it (see site.css).
 */
export function ScrollState() {
  useEffect(() => {
    const root = document.documentElement
    let on = false
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const next = on ? y > 4 : y > 24
      if (next !== on) { on = next; root.toggleAttribute('data-scrolled', on) }
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); if (frame) cancelAnimationFrame(frame) }
  }, [])
  return null
}

type NavItem = { href: string; label: string; exact?: boolean }

const isActive = (pathname: string, item: NavItem) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)

export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname() || ''
  return (
    <ul className={className}>
      {items.map((item) => {
        const active = isActive(pathname, item)
        return (
          <li key={item.href}>
            <Link href={item.href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : undefined}>{item.label}</Link>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Mobile drawer: closes on Escape, on link click and on route change; keeps focus inside while open.
 * Rendered at the end of <body> (portal): inside the sticky header, whose blur effect makes it the
 * reference box for "position: fixed", the drawer was cut to the header's height.
 */
export function MobileMenu({ items, labels, head, children }: { items: NavItem[]; labels: { open: string; close: string }; head?: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const panel = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => setMounted(true), [])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.documentElement.toggleAttribute('data-menu-open', open)
    if (!open) return
    panel.current?.querySelector<HTMLElement>('.drawer-close')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus() }
      if (e.key !== 'Tab' || !panel.current) return
      const f = panel.current.querySelectorAll<HTMLElement>('a, button')
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.removeAttribute('data-menu-open') }
  }, [open])
  const close = () => { setOpen(false); button.current?.focus() }

  return (
    <>
      <button ref={button} type="button" className="icon-btn menu-btn" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
        <Icon name="menu" />
        <span className="sr-only">{labels.open}</span>
      </button>
      {mounted && createPortal(
        <>
          <div className="drawer-scrim" hidden={!open} onClick={close} />
          <div id="mobile-menu" ref={panel} className="drawer" role="dialog" aria-modal="true" aria-label={labels.open} data-open={open || undefined} aria-hidden={!open} inert={!open}>
            <div className="drawer-head">
              {head}
              <button type="button" className="icon-btn drawer-close" onClick={close}>
                <Icon name="close" />
                <span className="sr-only">{labels.close}</span>
              </button>
            </div>
            <NavLinks items={items} className="drawer-links" />
            <div className="drawer-actions">{children}</div>
          </div>
        </>,
        document.body,
      )}
    </>
  )
}

export function ThemeToggle({ labels }: { labels: { toDark: string; toLight: string } }) {
  const [theme, setTheme] = useState<'light' | 'dark' | null>(null)
  useEffect(() => setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'), [])
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={() => {
        document.documentElement.dataset.theme = next
        try { localStorage.setItem('ajf-theme', next) } catch {}
        setTheme(next)
      }}
      aria-label={next === 'dark' ? labels.toDark : labels.toLight}
      title={next === 'dark' ? labels.toDark : labels.toLight}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

/** Opens the same page in the other language and remembers the choice for the next visit. */
export function LangSwitch({ to, label, title }: { to: Lang; label: string; title: string }) {
  const pathname = usePathname() || `/${to}`
  const target = switchPath(pathname, to)
  return (
    <a
      className="lang-switch"
      href={target}
      hrefLang={to}
      lang={to}
      title={title}
      onClick={() => { document.cookie = `${LANG_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax` }}
    >
      {label}
    </a>
  )
}

export function CopyButton({ text, label, done, className = 'btn btn-ghost btn-sm' }: { text: string; label: string; done: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
        } catch {
          const area = Object.assign(document.createElement('textarea'), { value: text })
          document.body.append(area); area.select(); document.execCommand('copy'); area.remove()
        }
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      <Icon name={copied ? 'check' : 'copy'} size={18} />
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  )
}

export function ShareButton({ title, label, done, path, iconOnly }: { title: string; label: string; done: string; path?: string; iconOnly?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={iconOnly ? 'icon-share' : 'btn btn-ghost btn-sm'}
      aria-label={iconOnly ? (copied ? done : label) : undefined}
      title={iconOnly ? label : undefined}
      onClick={async () => {
        const url = path ? new URL(path, window.location.origin).href : window.location.href
        if (navigator.share) {
          try { await navigator.share({ title, url }) } catch {}
          return
        }
        try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {}
      }}
    >
      <Icon name={copied ? 'check' : 'share'} size={18} />
      {iconOnly ? <span className="sr-only" aria-live="polite">{copied ? done : ''}</span> : <span aria-live="polite">{copied ? done : label}</span>}
    </button>
  )
}

/** Counts up once when visible. The real number is in the HTML from the start (no-JS, screen readers, reduced motion). */
export function CountUp({ value, locale }: { value: number; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const fmt = new Intl.NumberFormat(locale)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      io.disconnect()
      const start = performance.now(), duration = 1200
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration)
        el.textContent = fmt.format(Math.round(value * (1 - Math.pow(1 - p, 3))))
        if (p < 1) requestAnimationFrame(tick)
      }
      el.textContent = fmt.format(0)
      requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <span ref={ref}>{fmt.format(value)}</span>
}

/** Fades sections in on first view. Content is visible without JavaScript and with reduced motion. */
export function RevealOnScroll() {
  const pathname = usePathname()
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    const items = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.setAttribute('data-revealed', ''); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -8% 0px' })
    for (const el of items) {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.setAttribute('data-reveal-pending', ''); io.observe(el) }
    }
    return () => io.disconnect()
  }, [pathname])
  return null
}
