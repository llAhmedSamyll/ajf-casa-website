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

export type NavItem = { href: string; label: string; exact?: boolean; icon?: string; children?: NavItem[] }

const isActive = (pathname: string, item: NavItem) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)

/**
 * One entry; with children it gets a button that opens the list (the label itself stays a link).
 * Desktop bar: pointing at the entry with a mouse opens the list (it closes shortly after the pointer
 * leaves), clicking the label goes to its page. Touch screens never open it by hover, so a tap on the
 * label always reaches the page. Keyboard: the chevron button (Enter / Space) or Arrow Down on the
 * label opens it; Arrow Up / Down, Home / End move through it; Escape or Tab away closes it.
 */
function NavEntry({ item, pathname, subLabel, icons, onNavigate }: { item: NavItem; pathname: string; subLabel: string; icons: boolean; onNavigate?: () => void }) {
  const active = isActive(pathname, item)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLLIElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const id = `${icons ? 'm' : 'd'}-sub-${item.href.replace(/[^a-z]/gi, '-')}`
  const hoverable = !icons && Boolean(item.children)

  const cancelClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null } }
  const items = () => Array.from(root.current?.querySelectorAll<HTMLAnchorElement>('.sub-links a') ?? [])
  const focusItem = (index: number) => {
    const list = items()
    if (!list.length) return
    list[(index + list.length) % list.length]!.focus()
  }

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => cancelClose, [])
  useEffect(() => {
    // The desktop dropdown closes on a click elsewhere or Escape; the drawer list stays as left.
    if (!open || icons) return
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); root.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); document.removeEventListener('keydown', esc) }
  }, [open, icons])

  // Mouse hover only: touch and pen taps must go straight to the page.
  const canHover = (e: React.PointerEvent) => hoverable && e.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches
  const onPointerEnter = (e: React.PointerEvent) => { if (canHover(e)) { cancelClose(); setOpen(true) } }
  const onPointerLeave = (e: React.PointerEvent) => {
    if (!canHover(e)) return
    cancelClose()
    closeTimer.current = setTimeout(() => {
      // Stay open while the keyboard focus is inside the list.
      if (!root.current?.contains(document.activeElement)) setOpen(false)
    }, 220)
  }
  const onLabelKey = (e: React.KeyboardEvent) => {
    if (!item.children || icons || e.key !== 'ArrowDown') return
    e.preventDefault()
    setOpen(true)
    requestAnimationFrame(() => focusItem(0))
  }
  const onButtonKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    setOpen(true)
    requestAnimationFrame(() => focusItem(e.key === 'ArrowDown' ? 0 : -1))
  }
  const onListKey = (e: React.KeyboardEvent) => {
    const list = items()
    const i = list.indexOf(document.activeElement as HTMLAnchorElement)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    focusItem(to)
  }

  return (
    <li ref={root} className={item.children ? `has-sub${open ? ' is-open' : ''}` : undefined} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <div className="nav-row">
        <Link href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className={active ? 'is-active' : undefined} onClick={onNavigate} onKeyDown={onLabelKey}>
          {icons && item.icon && <span className="nav-icon"><Icon name={item.icon} size={21} /></span>}
          {item.label}
        </Link>
        {item.children && (
          <button type="button" className="sub-toggle" aria-expanded={open} aria-controls={id} aria-label={`${subLabel} ${item.label}`} onClick={() => setOpen((v) => !v)} onKeyDown={onButtonKey}>
            <Icon name="chevron" size={18} />
          </button>
        )}
      </div>
      {item.children && (
        <ul id={id} className="sub-links" hidden={!open} onKeyDown={onListKey}>
          {item.children.map((c) => (
            <li key={c.href}>
              <Link href={c.href} onClick={() => { setOpen(false); onNavigate?.() }}>
                {c.icon && <span className={`sub-dot tone-${c.icon}`}><Icon name={c.icon} size={18} /></span>}
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function NavLinks({ items, className, subLabel = '', icons = false, onNavigate }: { items: NavItem[]; className?: string; subLabel?: string; icons?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() || ''
  return (
    <ul className={className}>
      {items.map((item) => <NavEntry key={item.href} item={item} pathname={pathname} subLabel={subLabel} icons={icons} onNavigate={onNavigate} />)}
    </ul>
  )
}

/**
 * Mobile drawer: closes on Escape, the backdrop, a swipe towards its edge, any link and route change;
 * keeps focus inside while open. Rendered at the end of <body> (portal): inside the sticky header,
 * whose blur effect makes it the reference box for "position: fixed", it was cut to the header's height.
 */
export function MobileMenu({ items, labels, head, children }: { items: NavItem[]; labels: { open: string; close: string; sub: string }; head?: ReactNode; children?: ReactNode }) {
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
            <NavLinks items={items} className="drawer-links" subLabel={labels.sub} icons onNavigate={() => setOpen(false)} />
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
    >
      {label}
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

export function CopyButton({ text, label, done, className = 'btn btn-ghost btn-sm' }: { text: string; label: string; done: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={className}
      onClick={async (e) => {
        if (!(await copyText(text, e.currentTarget))) return
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      <Icon name={copied ? 'check' : 'copy'} size={18} />
      <span aria-live="polite">{copied ? done : label}</span>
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
      <button ref={opener} type="button" className="btn btn-primary btn-lg bank-open" aria-haspopup="dialog" aria-controls={`${id}-dialog`} onClick={open}>
        <Icon name="building" size={20} />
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
