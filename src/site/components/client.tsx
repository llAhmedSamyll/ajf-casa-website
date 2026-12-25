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

/** A thin line at the top while the next page is on its way, so a tap never seems ignored on a slow connection. */
export function PageProgress({ label }: { label: string }) {
  const pathname = usePathname()
  const [on, setOn] = useState(false)
  useEffect(() => setOn(false), [pathname])
  useEffect(() => {
    let stop: ReturnType<typeof setTimeout> | undefined
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-no-viewer')) return
      const to = new URL(a.href, window.location.href)
      if (to.origin !== window.location.origin || to.pathname === window.location.pathname) return
      setOn(true)
      clearTimeout(stop)
      stop = setTimeout(() => setOn(false), 15_000)
    }
    const off = () => setOn(false)
    document.addEventListener('click', click)
    window.addEventListener('pageshow', off)
    return () => { document.removeEventListener('click', click); window.removeEventListener('pageshow', off); clearTimeout(stop) }
  }, [])
  return <div className={`page-progress${on ? ' is-on' : ''}`} role="status">{on && <span className="sr-only">{label}</span>}</div>
}

export type NavItem = { href: string; label: string; exact?: boolean; icon?: string }

const isActive = (pathname: string, item: NavItem) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)

/** Plain links only: no entry opens a sub-menu (the domains entry simply goes to the domains page). */
export function NavLinks({ items, className, icons = false, onNavigate }: { items: NavItem[]; className?: string; icons?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() || ''
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className={isActive(pathname, item) ? 'is-active' : undefined} onClick={onNavigate}>
            {icons && item.icon && <span className="nav-icon"><Icon name={item.icon} size={21} /></span>}
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * Mobile drawer: closes on Escape, the backdrop, a swipe towards its edge, any link and route change;
 * keeps focus inside while open. Rendered at the end of <body> (portal): inside the sticky header,
 * whose blur effect makes it the reference box for "position: fixed", it was cut to the header's height.
 */
export function MobileMenu({ items, labels, head, children }: { items: NavItem[]; labels: { open: string; close: string }; head?: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const panel = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => setMounted(true), [])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.documentElement.toggleAttribute('data-menu-open', open)
    if (!open) return
    panel.current?.querySelector<HTMLElement>('.drawer-close')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus() }
      if (e.key !== 'Tab' || !panel.current) return
      const f = Array.from(panel.current.querySelectorAll<HTMLElement>('a, button')).filter((el) => el.offsetParent !== null)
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
          <div
            id="mobile-menu" ref={panel} className="drawer" role="dialog" aria-modal="true" aria-label={labels.open} data-open={open || undefined} aria-hidden={!open} inert={!open}
            onTouchStart={(e) => { touch.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY } }}
            onTouchEnd={(e) => {
              if (!touch.current) return
              const dx = e.changedTouches[0]!.clientX - touch.current.x
              const dy = e.changedTouches[0]!.clientY - touch.current.y
              touch.current = null
              // The drawer sits on the right in French and on the left in Arabic.
              const outward = document.documentElement.dir === 'rtl' ? -dx : dx
              if (outward > 70 && Math.abs(dy) < 50) close()
            }}
          >
            <div className="drawer-head">
              {head}
              <button type="button" className="icon-btn drawer-close" onClick={close}>
                <Icon name="close" />
                <span className="sr-only">{labels.close}</span>
              </button>
            </div>
            <NavLinks items={items} className="drawer-links" icons onNavigate={() => setOpen(false)} />
            <div className="drawer-actions">{children}</div>
          </div>
        </>,
        document.body,
      )}
    </>
  )
}

/**
 * The floating WhatsApp button steps aside: while scrolling down, while a form, the hero buttons,
 * the closing band or the footer is on screen, and on account pages.
 */
export function FloatingGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname() || ''
  const [down, setDown] = useState(false)
  const [blocked, setBlocked] = useState(true)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return
      setDown(y > last)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    setDown(false)
    const seen = new Set<Element>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target)
      setBlocked(seen.size > 0)
    })
    const watch = document.querySelectorAll('main form, .hero-actions, .join-card, .cta-band, .site-footer')
    if (!watch.length) setBlocked(false)
    watch.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [pathname])
  const hidden = down || blocked || /\/(account|certificate)(\/|$)/.test(pathname)
  return <div className="wa-guard" data-hidden={hidden || undefined} inert={hidden}>{children}</div>
}

/** Registers the service worker on the public site only (production builds). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => null)
  }, [])
  return null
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
      aria-label={label}
    >
      {/* Phones show the short form so the account button keeps room for its label. */}
      <span className="ls-long" aria-hidden="true">{label}</span><span className="ls-short" aria-hidden="true">{to === 'fr' ? 'FR' : 'ع'}</span>
    </a>
  )
}

/**
 * Copies with the Clipboard API, else with a hidden textarea. The textarea goes inside the open
 * dialog when there is one: everything outside a modal dialog is inert and cannot be selected.
 */
async function copyText(text: string, from: HTMLElement) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const host = from.closest('dialog') ?? document.body
    const area = Object.assign(document.createElement('textarea'), { value: text, readOnly: true })
    area.setAttribute('aria-hidden', 'true')
    Object.assign(area.style, { position: 'fixed', top: '0', insetInlineStart: '-9999px', opacity: '0' })
    host.append(area)
    area.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch {}
    area.remove()
    from.focus({ preventScroll: true })
    return ok
  }
}

/** Copies and says so clearly: the button turns green with a tick; if the browser refuses, it says that too. */
export function CopyButton({ text, label, done, failed, className = 'btn btn-ghost btn-sm', iconOnly }: { text: string; label: string; done: string; failed?: string; className?: string; iconOnly?: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <button
      type="button"
      aria-label={iconOnly ? label : undefined} data-tip={iconOnly ? label : undefined}
      className={`${iconOnly ? 'icon-copy' : className} copy-btn${state === 'copied' ? ' is-copied' : state === 'failed' ? ' is-failed' : ''}`}
      onClick={async (e) => {
        const ok = await copyText(text, e.currentTarget)
        clearTimeout(timer.current)
        setState(ok ? 'copied' : 'failed')
        timer.current = setTimeout(() => setState('idle'), ok ? 2500 : 5000)
      }}
    >
      <Icon name={state === 'copied' ? 'check' : 'copy'} size={18} />
      {iconOnly
        ? <span aria-live="polite">{state === 'copied' ? done : state === 'failed' ? failed : ''}</span>
        : <span aria-live="polite">{state === 'copied' ? done : state === 'failed' ? failed ?? label : label}</span>}
    </button>
  )
}

/**
 * Bank details popup (native <dialog>, opened with showModal): the browser keeps focus inside,
 * makes the page behind inert and closes on Escape. Also closes on the backdrop and the close button,
 * gives focus back to the button that opened it, and opens by itself for links ending in #bank.
 */
export function BankDialog({ id = 'bank', openLabel, title, closeLabel, children }: { id?: string; openLabel: string; title: string; closeLabel: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)

  const open = () => {
    const d = dialog.current
    if (!d || d.open) return
    if (typeof d.showModal === 'function') d.showModal()
    else d.setAttribute('open', '')
    document.documentElement.setAttribute('data-dialog-open', '')
    d.querySelector<HTMLElement>('.dialog-close')?.focus()
  }
  const close = () => {
    const d = dialog.current
    if (!d?.open) return
    if (typeof d.close === 'function') d.close()
    else { d.removeAttribute('open'); d.dispatchEvent(new Event('close')) }
  }

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    const onClose = () => {
      document.documentElement.removeAttribute('data-dialog-open')
      if (window.location.hash === `#${id}`) history.replaceState(null, '', window.location.pathname + window.location.search)
      opener.current?.focus({ preventScroll: true })
    }
    // Browsers without native Escape handling for <dialog>.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && d.open) { e.preventDefault(); close() } }
    const onHash = () => { if (window.location.hash === `#${id}`) open() }
    d.addEventListener('close', onClose)
    d.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => {
      d.removeEventListener('close', onClose)
      d.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
      document.documentElement.removeAttribute('data-dialog-open')
    }
  }, [id]) // open/close only read refs, so the first render's copies stay valid

  return (
    <>
      <button ref={opener} type="button" className="btn btn-primary btn-sm bank-open" aria-haspopup="dialog" aria-controls={`${id}-dialog`} onClick={open}>
        <Icon name="card" size={18} />
        <span>{openLabel}</span>
      </button>
      <dialog
        ref={dialog} id={`${id}-dialog`} className="bank-dialog" aria-labelledby={`${id}-dialog-title`}
        // A click on the dialog box itself (not its content) is a click on the backdrop.
        onClick={(e) => { if (e.target === e.currentTarget) close() }}
      >
        <div className="bank-dialog-inner">
          <div className="bank-dialog-head">
            <h2 id={`${id}-dialog-title`}>{title}</h2>
            <button type="button" className="icon-btn dialog-close" onClick={close}>
              <Icon name="close" />
              <span className="sr-only">{closeLabel}</span>
            </button>
          </div>
          <div className="bank-dialog-body">{children}</div>
        </div>
      </dialog>
    </>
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
