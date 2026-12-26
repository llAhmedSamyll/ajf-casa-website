'use client'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { Fa, type FaName } from '../Fa.tsx'
import { SafePart } from './SafePart.tsx'

type L = 'ar' | 'fr'

/* ------------------------------------------------------------------ */
/* Tabs: one section of the dashboard at a time (WAI-ARIA tabs pattern) */
/* ------------------------------------------------------------------ */

export type DashTab = { id: string; label: string; icon: FaName; badge?: number | null; content: ReactNode }

/**
 * The dashboard's main sections as tabs. The chosen tab is kept in the address (?tab=…), so the back
 * button, a refresh or a shared link reopen the same section. Arrow keys move between tabs (mirrored in
 * Arabic), Home / End jump to the first / last. On phones the tab bar scrolls sideways, never clipped.
 */
export function DashTabs({ label, tabs, lang }: { label: string; tabs: DashTab[]; lang: L }) {
  const [active, setActive] = useState(tabs[0]?.id ?? '')
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const read = () => {
      const want = new URLSearchParams(window.location.search).get('tab')
      // No (or an unknown) ?tab= means the dashboard home.
      setActive(want && tabs.some((t) => t.id === want) ? want : tabs[0]?.id ?? '')
    }
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [tabs])

  useEffect(() => {
    bar.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  const select = (id: string, focus = false) => {
    setActive(id)
    const url = new URL(window.location.href)
    url.searchParams.set('tab', id)
    window.history.pushState(null, '', url)
    if (focus) document.getElementById(`dash-tab-${id}`)?.focus()
  }
  const onKey = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === active)
    const rtl = lang === 'ar'
    const next = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    select(tabs[(next + tabs.length) % tabs.length]!.id, true)
  }

  return (
    <div className="ajf-tabs">
      <div ref={bar} className="ajf-tabs__bar" role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button
            key={t.id} id={`dash-tab-${t.id}`} type="button" role="tab" className="ajf-tabs__tab"
            aria-selected={active === t.id} aria-controls={`dash-panel-${t.id}`} tabIndex={active === t.id ? 0 : -1}
            onClick={() => select(t.id)}
          >
            <Fa name={t.icon} size={16} />
            <span>{t.label}</span>
            {typeof t.badge === 'number' && t.badge > 0 && <span className="ajf-tabs__badge">{t.badge}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <section key={t.id} id={`dash-panel-${t.id}`} role="tabpanel" aria-labelledby={`dash-tab-${t.id}`} hidden={active !== t.id} tabIndex={0} className="ajf-tabs__panel">
          <SafePart lang={lang}>{t.content}</SafePart>
        </section>
      ))}
    </div>
  )
}

/** A link that opens another dashboard tab (used by the overview's "next step" and to-do cards). */
export function TabLink({ tab, className, children }: { tab: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={`?tab=${tab}`} className={className}
      onClick={(e) => {
        e.preventDefault()
        const url = new URL(window.location.href)
        url.searchParams.set('tab', tab)
        window.history.pushState(null, '', url)
        window.dispatchEvent(new PopStateEvent('popstate'))
        window.scrollTo({ top: 0, behavior: 'smooth' })
        requestAnimationFrame(() => document.getElementById(`dash-tab-${tab}`)?.focus({ preventScroll: true }))
      }}
    >
      {children}
    </a>
  )
}

/* ------------------------------------------------------------------ */
/* Feedback: one toast area and one confirmation dialog for the page   */
/* ------------------------------------------------------------------ */

type Toast = { id: number; tone: 'ok' | 'err'; text: string }
type ConfirmRequest = { title: string; message?: string; confirm: string; cancel: string; danger?: boolean; resolve: (ok: boolean) => void }

const toast = (tone: Toast['tone'], text: string) => window.dispatchEvent(new CustomEvent('ajf-toast', { detail: { tone, text } }))
const askConfirm = (req: Omit<ConfirmRequest, 'resolve'>) =>
  new Promise<boolean>((resolve) => window.dispatchEvent(new CustomEvent('ajf-confirm', { detail: { ...req, resolve } })))

/** Rendered once on the dashboard: shows success / error messages and asks for confirmations. */
export function FeedbackHost({ lang }: { lang: L }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [ask, setAsk] = useState<ConfirmRequest | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<Element | null>(null)

  useEffect(() => {
    let n = 0
    const onToast = (e: Event) => {
      const t = { id: ++n, ...(e as CustomEvent<Omit<Toast, 'id'>>).detail }
      setToasts((list) => [...list.slice(-2), t])
      setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), t.tone === 'err' ? 9000 : 5000)
    }
    const onConfirm = (e: Event) => { opener.current = document.activeElement; setAsk((e as CustomEvent<ConfirmRequest>).detail) }
    window.addEventListener('ajf-toast', onToast)
    window.addEventListener('ajf-confirm', onConfirm)
    return () => { window.removeEventListener('ajf-toast', onToast); window.removeEventListener('ajf-confirm', onConfirm) }
  }, [])

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (ask && !d.open) d.showModal()
    if (!ask && d.open) d.close()
  }, [ask])

  const answer = (ok: boolean) => {
    ask?.resolve(ok)
    setAsk(null)
    ;(opener.current as HTMLElement | null)?.focus?.()
  }

  return (
    <>
      <div className="ajf-toasts" role="status" aria-live="polite" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        {toasts.map((t) => (
          <p key={t.id} className={`ajf-toast is-${t.tone}`}><span aria-hidden="true"><Fa name={t.tone === 'ok' ? 'ok' : 'warning'} size={18} /></span>{t.text}</p>
        ))}
      </div>
      <dialog ref={dialog} className="ajf-confirm" dir={lang === 'ar' ? 'rtl' : 'ltr'} onCancel={(e) => { e.preventDefault(); answer(false) }} aria-labelledby="ajf-confirm-title">
        {ask && (
          // Not a <form>: this box also opens inside Payload's record form, and forms cannot be nested.
          <div className="ajf-confirm__box">
            <h2 id="ajf-confirm-title">{ask.title}</h2>
            {ask.message && <p>{ask.message}</p>}
            <div className="ajf-confirm__actions">
              <button type="button" className={`ajf-btn ${ask.danger ? 'ajf-btn--danger' : 'ajf-btn--primary'}`} autoFocus onClick={() => answer(true)}>{ask.confirm}</button>
              <button type="button" className="ajf-btn" onClick={() => answer(false)}>{ask.cancel}</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

const ui = {
  ar: { cancel: 'رجوع', working: 'جارٍ الحفظ…', error: 'لم يتم الحفظ. تحقق من الاتصال وحاول مرة أخرى.', denied: 'ليست لديك صلاحية لهذا الإجراء.' },
  fr: { cancel: 'Retour', working: 'Enregistrement…', error: 'Rien n’a été enregistré. Vérifiez la connexion et réessayez.', denied: 'Vous n’avez pas l’autorisation pour cette action.' },
}

/** Server messages are often written "arabic / français": keep the part in the page language. */
function pickLang(message: string, lang: L) {
  const parts = message.split(' / ')
  if (parts.length < 2) return message
  return lang === 'ar' ? parts[0]! : parts.slice(1).join(' / ')
}

async function send(lang: L, request: { url: string; method?: string; body?: unknown }) {
  try {
    // Always name the content language: without it Payload reads the record in no language at all and
    // refuses the change because its (translated) title looks empty.
    const res = await fetch(`${request.url}${request.url.includes('?') ? '&' : '?'}locale=ar`, {
      method: request.method ?? 'PATCH', credentials: 'include',
      headers: { 'Content-Type': 'application/json' }, body: request.body === undefined ? undefined : JSON.stringify(request.body),
    })
    if (res.ok) return { ok: true as const }
    const j = (await res.json().catch(() => null)) as { errors?: { message?: string; data?: { errors?: { message?: string }[] } }[]; message?: string } | null
    const raw = j?.errors?.[0]?.data?.errors?.[0]?.message || j?.errors?.[0]?.message || j?.message
    if (res.status === 403 && !raw) return { ok: false as const, text: ui[lang].denied }
    return { ok: false as const, text: raw ? pickLang(String(raw), lang) : ui[lang].error }
  } catch {
    return { ok: false as const, text: ui[lang].error }
  }
}

export type ActionProps = {
  lang: L
  label: string
  icon?: FaName
  tone?: 'primary' | 'danger' | 'plain' | 'quiet'
  request: { url: string; method?: string; body?: unknown }
  success: string
  /** Ask before doing it (anything destructive or hard to undo). */
  confirm?: { title: string; message?: string; confirm: string; danger?: boolean }
  small?: boolean
  /** Icon alone: the label is read aloud and shown in a bubble. */
  iconOnly?: boolean
  /** After it worked (client components only). */
  onDone?: () => void
}

/** One clear button that does one thing on the server, then refreshes the page and says what happened. */
export function ActionButton({ lang, label, icon, tone = 'plain', request, success, confirm, small, iconOnly, onDone }: ActionProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const run = useCallback(async () => {
    if (confirm && !(await askConfirm({ ...confirm, cancel: ui[lang].cancel }))) return
    setBusy(true)
    const r = await send(lang, request)
    setBusy(false)
    if (!r.ok) return toast('err', r.text)
    toast('ok', success)
    onDone?.()
    router.refresh()
  }, [confirm, lang, onDone, request, router, success])
  if (iconOnly && icon) return (
    <button type="button" className={`ajf-icon is-${tone}`} disabled={busy} aria-busy={busy || undefined} aria-label={label} data-tip={busy ? ui[lang].working : label} onClick={run}>
      {busy ? <span className="spin" aria-hidden="true" /> : <Fa name={icon} size={16} />}
    </button>
  )
  return (
    <button type="button" className={`ajf-btn ajf-btn--${tone}${small ? ' ajf-btn--sm' : ''}`} disabled={busy} aria-busy={busy || undefined} onClick={run}>
      {busy ? <span className="spin" aria-hidden="true" /> : icon && <Fa name={icon} size={15} />}
      <span>{busy ? ui[lang].working : label}</span>
    </button>
  )
}

/** A button that first asks for a short note (e.g. what to correct in a membership form), then sends it. */
/** Opens a small text box, then sends `body` with the typed text added under `noteKey`. */
export function NoteAction({ lang, label, icon, placeholder, submit, success, request, noteKey = 'note', iconOnly }: {
  lang: L; label: string; icon?: FaName; placeholder: string; submit: string; success: string
  request: { url: string; method?: string; body?: Record<string, unknown> }; noteKey?: string; iconOnly?: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  if (!open && iconOnly && icon) return <button type="button" className="ajf-icon" aria-label={label} data-tip={label} onClick={() => setOpen(true)}><Fa name={icon} size={16} /></button>
  if (!open) return <button type="button" className="ajf-btn ajf-btn--plain" onClick={() => setOpen(true)}>{icon && <Fa name={icon} size={15} />}<span>{label}</span></button>
  return (
    <form
      className="ajf-note"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!note.trim()) return
        setBusy(true)
        const r = await send(lang, { ...request, body: { ...request.body, [noteKey]: note.trim() } })
        setBusy(false)
        if (!r.ok) return toast('err', r.text)
        toast('ok', success)
        setOpen(false)
        setNote('')
        router.refresh()
      }}
    >
      <label>
        <span>{placeholder}</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={600} required autoFocus />
      </label>
      <div className="ajf-note__actions">
        <button type="submit" className="ajf-btn ajf-btn--primary" disabled={busy || !note.trim()}>{busy ? ui[lang].working : submit}</button>
        <button type="button" className="ajf-btn" onClick={() => setOpen(false)}>{ui[lang].cancel}</button>
      </div>
    </form>
  )
}
