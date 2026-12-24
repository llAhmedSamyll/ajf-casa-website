'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'

import { signOut, useAuth, type Session } from '../authState.ts'
import { ta } from '../accountDictionary.ts'
import { href, type Lang } from '../i18n.ts'
import { goThenRefresh } from './ArrivalRefresh.tsx'
import { Icon, type IconName } from './Icons.tsx'

type Entry = { to: string; label: string; icon: IconName; hash?: boolean }

/** The places a signed-in person needs, by who they are: a plain volunteer never sees membership entries. */
function entriesFor(lang: Lang, s: NonNullable<Session>): Entry[] {
  const m = ta(lang).menu
  const acc = href(lang, 'account')
  if (s.kind === 'staff') return [{ to: '/admin', label: m.dashboard, icon: 'home' }]
  const volunteer: Entry[] = [
    { to: `${acc}#tab-activities`, label: m.activities, icon: 'calendar', hash: true },
    { to: `${acc}#tab-certificates`, label: m.certificates, icon: 'education', hash: true },
    { to: `${acc}#tab-settings`, label: m.settings, icon: 'shield', hash: true },
  ]
  if (s.member) {
    return [
      { to: `${acc}#tab-qr`, label: m.memberCard, icon: 'card', hash: true },
      { to: `${acc}#tab-file`, label: m.memberFile, icon: 'box', hash: true },
      ...volunteer,
    ]
  }
  return [
    { to: acc, label: m.profile, icon: 'users' },
    ...(s.inMembership ? [{ to: `${acc}#tab-membership`, label: m.membership, icon: 'box' as IconName, hash: true }] : []),
    ...volunteer,
  ]
}

const roleOf = (s: NonNullable<Session>) => (s.kind === 'staff' ? s.role || 'staff' : s.member ? 'member' : s.inMembership ? 'pending' : 'volunteer')
const initials = (name: string) => (name.trim().split(/\s+/).map((w) => w[0] ?? '').join('').slice(0, 2) || '•').toUpperCase()

/** Same-page hash links (#tab-…) do not fire hashchange with client navigation; nudge the tabs. */
const nudgeHash = () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 60)

/**
 * Header account control. Signed out: a labelled "Sign in" button. Signed in: the person's initials
 * and first name — so it is clear they are signed in, and as whom — opening a menu with their places
 * (member card and file for a member, activities and certificates for a volunteer, the dashboard for
 * the team) and sign-out. Updates the moment someone signs in or out (shared auth state, no reload).
 * Menu: opens by tap / Enter / Space / Arrow Down, closes on Escape, an outside tap or choosing an entry.
 */
export function AccountMenu({ lang }: { lang: Lang }) {
  const { ready, session } = useAuth()
  const m = ta(lang).menu
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => { if (!session) setOpen(false) }, [session])
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', key)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('.account-menu a, .account-menu button')?.focus())
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); document.removeEventListener('keydown', key) }
  }, [open])

  if (!session) {
    // Before the first check we show the signed-out button (most visitors), never an empty gap.
    return (
      <Link href={href(lang, 'account', 'login')} className="account-btn is-out" data-ready={ready || undefined}>
        <Icon name="users" size={19} /><span>{m.signIn}</span>
      </Link>
    )
  }

  const items = entriesFor(lang, session)
  const role = m.roles[roleOf(session)] ?? m.roles.staff
  const name = session.name || m.you
  const onListKey = (e: React.KeyboardEvent) => {
    const list = Array.from(root.current?.querySelectorAll<HTMLElement>('.account-menu a, .account-menu button') ?? [])
    const i = list.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    list[(to + list.length) % list.length]?.focus()
  }
  const out = async () => {
    setBusy(true)
    await signOut()
    setBusy(false)
    setOpen(false)
    // Leave pages that only make sense signed in; elsewhere stay exactly where the person is.
    if (/\/account(\/|$)/.test(pathname ?? '')) goThenRefresh(router, href(lang))
    else router.refresh()
  }

  return (
    <div className="account-wrap" ref={root}>
      <button
        ref={button} type="button" className={`account-btn is-in${open ? ' is-open' : ''}`}
        aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={`${m.open} — ${m.signedAs} ${name}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true) } }}
      >
        <span className="account-avatar" aria-hidden="true">{initials(name)}</span>
        <span className="account-name">{name}</span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <div className="account-menu" id={id} role="menu" aria-label={m.open} onKeyDown={onListKey}>
          <div className="account-menu-head">
            <span className="account-avatar is-lg" aria-hidden="true">{initials(name)}</span>
            <span><small>{m.signedAs}</small><strong>{name}</strong><em>{role}</em></span>
          </div>
          <ul>
            {items.map((e) => (
              <li key={e.to} role="none">
                <Link role="menuitem" href={e.to} onClick={() => { setOpen(false); if (e.hash) nudgeHash() }} prefetch={e.to === '/admin' ? false : undefined}>
                  <Icon name={e.icon} size={19} />{e.label}
                </Link>
              </li>
            ))}
            <li role="none" className="account-menu-out">
              <button role="menuitem" type="button" onClick={out} disabled={busy}><Icon name="close" size={19} />{busy ? m.signingOut : ta(lang).signOut}</button>
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}

/** Drawer version: the same information laid out flat (no menu inside the menu). */
export function AccountPanel({ lang }: { lang: Lang }) {
  const { session } = useAuth()
  const m = ta(lang).menu
  const pathname = usePathname()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  if (!session) {
    return (
      <div className="account-panel is-out">
        <Link href={href(lang, 'account', 'login')} className="btn btn-primary"><Icon name="users" size={19} />{ta(lang).signIn}</Link>
        <Link href={href(lang, 'account', 'register')} className="btn btn-ghost">{m.register}</Link>
      </div>
    )
  }
  const name = session.name || m.you
  return (
    <div className="account-panel">
      <div className="account-menu-head">
        <span className="account-avatar is-lg" aria-hidden="true">{initials(name)}</span>
        <span><small>{m.signedAs}</small><strong>{name}</strong><em>{m.roles[roleOf(session)] ?? m.roles.staff}</em></span>
      </div>
      <ul>
        {entriesFor(lang, session).map((e) => (
          <li key={e.to}><Link href={e.to} onClick={() => { if (e.hash) nudgeHash() }} prefetch={e.to === '/admin' ? false : undefined}><Icon name={e.icon} size={19} />{e.label}</Link></li>
        ))}
      </ul>
      <button type="button" className="btn btn-ghost account-panel-out" disabled={busy} onClick={async () => {
        setBusy(true)
        await signOut()
        setBusy(false)
        if (/\/account(\/|$)/.test(pathname ?? '')) goThenRefresh(router, href(lang))
        else router.refresh()
      }}><Icon name="close" size={18} />{busy ? m.signingOut : ta(lang).signOut}</button>
    </div>
  )
}
