'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'

import { shrinkImage } from '../../lib/shrinkImage.ts'
import {
  committeeOptions, educationLevelOptions, FORM_LOCKED_STATUSES, idDocTypeOptions, languageOptions, missingProfileFields, maritalStatusOptions, skillOptions, yesNoOptions, type Option,
} from '../../lib/officialForm.ts'
import { passwordChangeProblem } from '../../lib/password.ts'
import { HelpTip } from '../../components/HelpTip.tsx'
import { genderOptions, guardianConsentMissing, isUnder18, volunteerProfileMissing, type VolunteerProfileField } from '../../lib/volunteerProfile.ts'
import { looksLikeEmail, normalizePhone } from '../../lib/phone.ts'
import { optionalInternalPath, safeInternalPath } from '../../lib/safeRedirect.ts'
import { pickLang, ta } from '../accountDictionary.ts'
import { signedIn, signedOut, signOut, useAuth } from '../authState.ts'
import { formatDate, formatTime, href, type Lang } from '../i18n.ts'
import { ViewFileLink, viewFile } from '../../components/FileViewer.tsx'
import { goThenRefresh } from './ArrivalRefresh.tsx'
import { Icon } from './Icons.tsx'

/** Reads Payload's error format and returns a message in the page language. */
async function errorOf(res: Response, lang: Lang) {
  const body = await res.json().catch(() => null)
  const first = body?.errors?.[0]
  const field = first?.data?.errors?.[0]?.message
  return pickLang(field || first?.message || body?.message, lang) || ta(lang).error
}

const postJSON = (url: string, data: unknown, method = 'POST') =>
  fetch(url, { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })

function Field({ label, hint, children, error }: { label: string; hint?: string; children: ReactNode; error?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

/** "* required" once at the top of a form; each required field carries the * itself (site.css). */
const RequiredNote = ({ lang }: { lang: Lang }) => <p className="req-note"><span aria-hidden="true">*</span> {ta(lang).me.required}</p>

/** Under 18: the parent's or guardian's consent, asked as soon as the birth date shows it is needed (also checked on the server). */
const GuardianBox = ({ lang, checked }: { lang: Lang; checked?: boolean }) => (
  <label className="check guardian"><input type="checkbox" name="guardianConsent" required defaultChecked={checked} /><span>{ta(lang).me.guardian}</span></label>
)

function Alert({ tone, children }: { tone: 'ok' | 'err'; children: ReactNode }) {
  return <p className={`form-alert ${tone === 'ok' ? 'is-ok' : 'is-err'}`} role={tone === 'err' ? 'alert' : 'status'}>{children}</p>
}

/** "next" from the address bar, accepted only as an internal path on this site (else the account page). */
const safeNext = (lang: Lang) => {
  if (typeof window === 'undefined') return href(lang, 'account')
  return safeInternalPath(new URLSearchParams(window.location.search).get('next'), href(lang, 'account'))
}

/** "&next=…" to carry a same-language return address forward, or '' when it is missing or refused. */
const carryNext = (lang: Lang) => {
  const next = optionalInternalPath(new URLSearchParams(window.location.search).get('next'), { prefix: `/${lang}/` })
  return next ? `&next=${encodeURIComponent(next)}` : ''
}

export function LoginForm({ lang }: { lang: Lang }) {
  const t = ta(lang).login
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const f = new FormData(e.currentTarget)
    const id = String(f.get('identifier') ?? '').trim()
    const phone = normalizePhone(id)
    const body = looksLikeEmail(id) ? { email: id.toLowerCase() } : { username: phone ?? id }
    const res = await postJSON('/api/volunteers/login', { ...body, password: f.get('password') })
    setBusy(false)
    if (!res.ok) return setError(t.failed)
    await signedIn() // header switches to the profile button right now, no reload
    goThenRefresh(router, safeNext(lang))
  }
  return (
    <form className="form" onSubmit={submit}>
      <Field label={t.identifier}><input name="identifier" required autoComplete="username" dir="ltr" /></Field>
      <Field label={t.password}><input name="password" type="password" required autoComplete="current-password" dir="ltr" /></Field>
      {error && <Alert tone="err">{error}</Alert>}
      <button className="btn btn-primary btn-lg" disabled={busy} aria-busy={busy || undefined}>{t.submit}</button>
      <p className="form-links">
        <Link href={href(lang, 'account', 'forgot')}>{t.forgot}</Link>
        <span>{t.noAccount} <Link href={href(lang, 'account', 'register')}>{t.register}</Link></span>
      </p>
    </form>
  )
}

export function RegisterForm({ lang, privacyHref, open }: { lang: Lang; privacyHref?: string; open: boolean }) {
  const t = ta(lang).register
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [minor, setMinor] = useState(false)
  if (!open) return <Alert tone="err">{t.closed}</Alert>
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const f = new FormData(e.currentTarget)
    const password = String(f.get('password') ?? '')
    if (password.length < 8) return setError(t.short)
    if (password !== f.get('confirm')) return setError(t.mismatch)
    const username = normalizePhone(String(f.get('phone') ?? ''))
    if (!username) return setError(t.badPhone)
    const email = String(f.get('email') ?? '').trim().toLowerCase()
    const birth = String(f.get('birthDate') ?? '')
    setBusy(true)
    // The volunteer account: name, e-mail, education, age (birth date), gender. No membership form, no fee.
    const res = await postJSON('/api/volunteers', {
      email, username, password,
      firstName: String(f.get('firstName') ?? '').trim(), familyName: String(f.get('familyName') ?? '').trim(),
      educationLevel: f.get('educationLevel') || null, gender: f.get('gender') || null,
      birthDate: birth ? new Date(`${birth}T12:00:00Z`).toISOString() : null,
      ...(isUnder18(birth) ? { guardianConsent: f.get('guardianConsent') === 'on' } : {}),
      privacyConsent: f.get('privacy') === 'on', website: f.get('website'),
    })
    if (!res.ok) {
      setBusy(false)
      const msg = await errorOf(res, lang)
      return setError(/unique|already|déjà|موجود|مسجل/i.test(msg) || res.status === 409 ? t.taken : msg)
    }
    await postJSON('/api/volunteers/login', { email, password })
    await signedIn()
    // Straight back to the opportunity they came from (ready to apply), else their volunteer profile.
    const next = optionalInternalPath(new URLSearchParams(window.location.search).get('next'), { prefix: `/${lang}/` })
    goThenRefresh(router, next ? `${next}${next.includes('?') ? '&' : '?'}ready=1` : `${href(lang, 'account')}?notice=welcome`)
  }
  return (
    <form className="form" onSubmit={submit}>
      <RequiredNote lang={lang} />
      <div className="form-row is-pair">
        <Field label={t.firstName}><input name="firstName" required autoComplete="given-name" /></Field>
        <Field label={t.familyName}><input name="familyName" required autoComplete="family-name" /></Field>
      </div>
      <Field label={t.email}><input name="email" type="email" required autoComplete="email" dir="ltr" /></Field>
      <Field label={t.phone} hint={t.phoneHint}><input name="phone" type="tel" required autoComplete="tel" dir="ltr" /></Field>
      <div className="form-row is-pair">
        <Field label={ta(lang).me.education}>
          <select name="educationLevel" required defaultValue="">
            <option value="" disabled>{ta(lang).me.choose}</option>
            {educationLevelOptions.map((o) => <option key={o.value} value={o.value}>{o.label[lang]}</option>)}
          </select>
        </Field>
        <Field label={ta(lang).me.birthDate}><input name="birthDate" type="date" required dir="ltr" max={new Date().toISOString().slice(0, 10)} onChange={(e) => setMinor(isUnder18(e.target.value))} /></Field>
      </div>
      {minor && <GuardianBox lang={lang} />}
      <fieldset className="choice-row">
        <legend>{ta(lang).me.gender}</legend>
        {genderOptions.map((o) => <label key={o.value} className="check"><input type="radio" name="gender" value={o.value} required /><span>{o.label[lang]}</span></label>)}
      </fieldset>
      <div className="form-row">
        <Field label={t.password}><input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" /></Field>
        <Field label={t.confirm}><input name="confirm" type="password" required minLength={8} autoComplete="new-password" dir="ltr" /></Field>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <label className="check">
        <input type="checkbox" name="privacy" required />
        <span>{t.privacy}{privacyHref && <> <a href={privacyHref} target="_blank" rel="noopener">{t.privacyLink}</a></>}</span>
      </label>
      {error && <Alert tone="err">{error}</Alert>}
      <button className="btn btn-primary btn-lg" disabled={busy} aria-busy={busy || undefined}>{t.submit}</button>
      <p className="form-links"><span>{t.haveAccount} <Link href={`${href(lang, 'account', 'login')}?as=volunteer`}>{ta(lang).login.submit}</Link></span></p>
    </form>
  )
}

export function ForgotForm({ lang, available }: { lang: Lang; available: boolean }) {
  const t = ta(lang).forgot
  const [done, setDone] = useState(false)
  if (!available) return <Alert tone="err">{t.unavailable}</Alert>
  if (done) return <Alert tone="ok">{t.sent}</Alert>
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault()
      const email = String(new FormData(e.currentTarget).get('email') ?? '').trim().toLowerCase()
      await postJSON('/api/volunteers/forgot-password', { email }).catch(() => null)
      setDone(true)
    }}>
      <Field label={ta(lang).register.email}><input name="email" type="email" required dir="ltr" /></Field>
      <button className="btn btn-primary btn-lg">{t.submit}</button>
    </form>
  )
}

export function ResetForm({ lang, token }: { lang: Lang; token: string }) {
  const t = ta(lang)
  const router = useRouter()
  const [error, setError] = useState('')
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      const password = String(f.get('password') ?? '')
      if (password.length < 8) return setError(t.register.short)
      if (password !== f.get('confirm')) return setError(t.register.mismatch)
      const res = await postJSON('/api/volunteers/reset-password', { token, password })
      if (!res.ok) return setError(t.reset.invalid)
      await signedIn()
      goThenRefresh(router, href(lang, 'account'))
    }}>
      <Field label={t.register.password}><input name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr" /></Field>
      <Field label={t.register.confirm}><input name="confirm" type="password" required minLength={8} autoComplete="new-password" dir="ltr" /></Field>
      {error && <Alert tone="err">{error}</Alert>}
      <button className="btn btn-primary btn-lg">{t.reset.submit}</button>
    </form>
  )
}

export function LogoutButton({ lang }: { lang: Lang }) {
  const router = useRouter()
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={async () => {
      await signOut()
      goThenRefresh(router, href(lang))
    }}>{ta(lang).signOut}</button>
  )
}

/** Footer link: "Mon espace" when someone is signed in, else "Se connecter" (shared auth state, never stale). */
export function AccountLink({ lang, className = 'btn btn-outline btn-sm hide-sm' }: { lang: Lang; className?: string }) {
  const { session } = useAuth()
  const t = ta(lang)
  const to = session?.kind === 'staff' ? '/admin' : href(lang, 'account', session ? undefined : 'login')
  return (
    <Link href={to} className={className} prefetch={session?.kind === 'staff' ? false : undefined}>
      <Icon name="users" size={18} /><span>{session?.kind === 'staff' ? t.menu.dashboard : session ? t.account : t.signIn}</span>
    </Link>
  )
}

/**
 * Confirming the e-mail address: required before joining any event (the server refuses otherwise).
 * Sends or resends the link, and notices by itself when the person comes back after confirming.
 */
export function VerifyEmail({ lang, email, sentBefore, onVerified }: { lang: Lang; email: string; sentBefore: boolean; onVerified?: () => void }) {
  const t = ta(lang).verify
  const router = useRouter()
  const [sent, setSent] = useState(sentBefore)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const check = async (quiet: boolean) => {
    const d = await fetch('/api/volunteers/me', { credentials: 'include', cache: 'no-store' }).then((r) => r.json()).catch(() => null)
    if (d?.user?.emailVerifiedAt) {
      setCode('already')
      if (onVerified) onVerified()
      else router.refresh()
    } else if (!quiet) setCode(d ? (d.user ? 'notYet' : 'signin') : 'failed')
  }
  const latest = useRef(check)
  useEffect(() => { latest.current = check })
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') void latest.current(true) }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  const send = async () => {
    setBusy(true)
    const d = await postJSON('/api/volunteers/send-verification', {}).then((r) => r.json()).catch(() => null) as { code?: string } | null
    setBusy(false)
    const c = d?.code && t.codes[d.code] ? d.code : 'failed'
    setCode(c)
    if (c === 'sent' || c === 'wait') setSent(true)
    if (c === 'already') void check(true)
  }
  return (
    <section className="verify-box" aria-label={t.title}>
      <strong><Icon name="mail" size={16} />{t.title}</strong>
      <HelpTip label={t.what}>{sent ? t.text : t.textNew} <bdi dir="ltr">{email}</bdi>. {t.spam}</HelpTip>
      <span className="verify-do">
        <button type="button" className={sent ? 'is-link' : ''} disabled={busy} aria-busy={busy || undefined} onClick={() => void send()}>{busy && <span className="spin" aria-hidden="true" />}{sent ? t.again : t.send}</button>
        {sent && <button type="button" onClick={() => void check(false)}>{t.check}</button>}
      </span>
      {code && <p className={`verify-say ${code === 'sent' || code === 'already' ? 'is-ok' : ''}`} role={code === 'sent' || code === 'already' ? 'status' : 'alert'}>{t.codes[code]} {code === 'unavailable' && <Link href={href(lang, 'contact')}>{t.contact}</Link>}</p>}
    </section>
  )
}

/** The page the e-mail link opens: confirms straight away, signed in or not. */
export function ConfirmEmail({ lang, token }: { lang: Lang; token: string }) {
  const t = ta(lang).verify.page
  const [state, setState] = useState<'working' | 'ok' | 'expired' | 'invalid' | 'error'>('working')
  const [run, setRun] = useState(0)
  useEffect(() => {
    let live = true
    void postJSON('/api/volunteers/verify-email', { token })
      .then((r) => r.json())
      .then((d: { ok?: boolean; code?: string }) => { if (live) setState(d.ok ? 'ok' : d.code === 'expired' ? 'expired' : d.code === 'invalid' ? 'invalid' : 'error') })
      .catch(() => { if (live) setState('error') })
    return () => { live = false }
  }, [token, run])
  return (
    <div className={`verify-result is-${state}`} role="status">
      <span className="verify-result-icon" aria-hidden="true"><Icon name={state === 'ok' ? 'check' : state === 'working' ? 'hourglass' : 'warning'} size={28} /></span>
      <h1>{state === 'error' ? t.title : state === 'working' ? t.working : t[state]}</h1>
      {state !== 'working' && <p className="muted">{state === 'ok' ? t.okText : state === 'error' ? t.error : t.badText}</p>}
      <div className="form-actions">
        {state === 'ok' && <Link className="btn btn-primary" href={href(lang, 'volunteer')}>{t.browse}</Link>}
        {state === 'error' && <button type="button" className="btn btn-primary" onClick={() => { setState('working'); setRun((n) => n + 1) }}>{t.retry}</button>}
        {state !== 'working' && <Link className={`btn ${state === 'expired' || state === 'invalid' ? 'btn-primary' : 'btn-ghost'}`} href={href(lang, 'account')}>{t.account}</Link>}
      </div>
    </div>
  )
}

type Me = ({ id: number; profileComplete?: boolean | null; memberStatus?: string | null } & Record<string, unknown>) | null

/** Apply box on an opportunity page: login → complete profile → apply → status. */
type Pass = {
  reference: string; status: string; attendedAt?: string | null; certificateCode?: string | null
  eventState?: string | null; qr?: string | null; qrFrom?: string | null
}
async function loadPass(opportunityId: number): Promise<Pass | null> {
  const d = await fetch(`/api/applications/my-pass?opportunity=${opportunityId}`, { credentials: 'include', cache: 'no-store' }).then((r) => r.json()).catch(() => null)
  return d?.application ?? null
}

/**
 * The volunteer's own place in this event, on the event page: a clear status; once accepted, the
 * personal attendance QR code during the check-in window (12 h before → 3 h after), or when it
 * will appear; after the scan, attendance confirmed and the certificate.
 */
function EventPass({ lang, pass }: { lang: Lang; pass: Pass }) {
  const t = ta(lang)
  const p = t.pass
  const status = t.dash.status[pass.status] ?? pass.status
  const ref = <span className="event-pass-ref">{p.reference}: <bdi dir="ltr">{pass.reference}</bdi></span>
  if (pass.status === 'accepted') {
    return (
      <div className="event-pass is-accepted" role="status">
        <div className="event-pass-head">
          <span className="event-pass-icon" aria-hidden="true"><Icon name="check" size={26} /></span>
          <div><strong>{pass.attendedAt ? p.attended : p.accepted}</strong>{!pass.attendedAt && <span>{p.acceptedLead}</span>}</div>
        </div>
        {pass.qr && (
          <div className="event-pass-qr">
            <strong>{p.qrTitle}</strong>
            <div className="qr" role="img" aria-label={p.qrTitle} dangerouslySetInnerHTML={{ __html: pass.qr }} />
            <bdi dir="ltr" className="event-pass-code">{pass.reference}</bdi>
            <p>{p.qrText}</p>
          </div>
        )}
        {!pass.qr && pass.qrFrom && <p className="event-pass-later"><Icon name="clock" size={18} /> {p.qrLater(`${formatDate(lang, pass.qrFrom, { weekday: 'long', day: 'numeric', month: 'long' })} ${formatTime(lang, pass.qrFrom)}`)}</p>}
        <div className="event-pass-foot">
          {pass.qr ? <span /> : ref}
          {pass.certificateCode
            ? <ViewFileLink className="btn btn-primary btn-sm" url={href(lang, 'certificate', pass.certificateCode)} name={p.certificate} kind="page" printable>{p.certificate}</ViewFileLink>
            : <Link className="btn btn-ghost btn-sm" href={`${href(lang, 'account')}#applications`}>{p.myApps}</Link>}
        </div>
      </div>
    )
  }
  const note = pass.status === 'waitlisted' ? p.waitlisted : pass.status === 'rejected' ? p.rejected : pass.status === 'withdrawn' ? p.withdrawn : p.waiting
  return (
    <div className={`event-pass is-${pass.status}`} role="status">
      <div className="event-pass-head">
        <span className="event-pass-icon" aria-hidden="true"><Icon name={pass.status === 'rejected' || pass.status === 'withdrawn' ? 'close' : 'clock'} size={22} /></span>
        <div><strong>{p.status}: {status}</strong><span>{note}</span></div>
      </div>
      <div className="event-pass-foot">{ref}<Link className="btn btn-ghost btn-sm" href={`${href(lang, 'account')}#applications`}>{p.myApps}</Link></div>
    </div>
  )
}

export function ApplyBox({ lang, opportunityId, open }: { lang: Lang; opportunityId: number; open: boolean }) {
  const t = ta(lang)
  const router = useRouter()
  const [me, setMe] = useState<Me | undefined>(undefined)
  const [existing, setExisting] = useState<Pass | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      const d = await fetch('/api/volunteers/me', { credentials: 'include' }).then((r) => r.json()).catch(() => null)
      const user = d?.user ?? null
      setMe(user)
      if (!user) return
      setExisting(await loadPass(opportunityId))
    })()
  }, [opportunityId])

  // Accepted, check-in code not shown yet: fetch again when it becomes available (page left open).
  useEffect(() => {
    if (!existing?.qrFrom) return
    const wait = new Date(existing.qrFrom).getTime() - Date.now() + 2000
    if (wait > 24 * 3600 * 1000) return
    const timer = window.setTimeout(async () => setExisting(await loadPass(opportunityId)), Math.max(wait, 1000))
    return () => window.clearTimeout(timer)
  }, [existing?.qrFrom, opportunityId])

  // Back from the profile with "ready": bring the application form into view.
  useEffect(() => {
    if (me && new URLSearchParams(window.location.search).get('ready')) document.querySelector('.apply-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [me])

  if (me === undefined) return <div className="apply-box" role="status" aria-label={t.loading}><span className="skel" style={{ height: 42 }} /></div>
  const here = typeof window !== 'undefined' ? window.location.pathname : ''
  if (existing) return <EventPass lang={lang} pass={existing} />
  if (!open) return <Alert tone="err">{t.apply.closed}</Alert>
  if (!me) {
    return (
      <div className="apply-box">
        <Link className="btn btn-primary" href={`${href(lang, 'account', 'login')}?next=${encodeURIComponent(here)}`}>{t.apply.login}</Link>
        <Link className="btn btn-ghost" href={`${href(lang, 'account', 'register')}?next=${encodeURIComponent(here)}`}>{t.apply.register}</Link>
      </div>
    )
  }
  // Applying needs the simple volunteer profile only — never membership (form, fee, approval).
  if (volunteerProfileMissing(me as Record<string, unknown>).length || guardianConsentMissing(me as Record<string, unknown>)) {
    return (
      <div className="apply-box">
        <p className="muted" style={{ margin: 0 }}>{t.apply.notMember}</p>
        <Link className="btn btn-primary" href={`${href(lang, 'account')}?next=${encodeURIComponent(here)}#tab-me`}>{t.apply.complete}</Link>
      </div>
    )
  }

  // The server refuses an application until the address is confirmed.
  if (!me.emailVerifiedAt)
    return <VerifyEmail lang={lang} email={String(me.email ?? '')} sentBefore={Boolean(me.emailVerificationSentAt)} onVerified={() => setMe({ ...me, emailVerifiedAt: new Date().toISOString() })} />

  return (
    <form className="form apply-box" onSubmit={async (e) => {
      e.preventDefault()
      setBusy(true)
      const motivation = String(new FormData(e.currentTarget).get('motivation') ?? '')
      const res = await postJSON('/api/applications/apply', { opportunity: opportunityId, motivation })
      setBusy(false)
      if (res.status === 201) {
        const { application } = await res.json()
        setExisting({ reference: application.reference, status: application.status })
        setMessage({ tone: 'ok', text: t.apply.done(application.reference) })
        goThenRefresh(router, `${href(lang, 'account')}?notice=applied&ref=${encodeURIComponent(application.reference)}#applications`)
      } else if (res.status === 409) {
        const body = await res.clone().json().catch(() => null)
        if (body?.application) setExisting(await loadPass(opportunityId) ?? body.application)
        else setMessage({ tone: 'err', text: await errorOf(res, lang) })
      } else setMessage({ tone: 'err', text: await errorOf(res, lang) })
    }}>
      <Field label={t.apply.motivation}><textarea name="motivation" rows={3} maxLength={1500} /></Field>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <button className="btn btn-primary" disabled={busy} aria-busy={busy || undefined}>{t.apply.submit}</button>
    </form>
  )
}

export function WithdrawButton({ lang, applicationId }: { lang: Lang; applicationId: number }) {
  const router = useRouter()
  const t = ta(lang).dash
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={async () => {
      if (!window.confirm(t.confirmWithdraw)) return
      await postJSON('/api/applications/withdraw', { application: applicationId })
      router.refresh()
    }}>{t.withdraw}</button>
  )
}

export function DeleteAccount({ lang }: { lang: Lang }) {
  const t = ta(lang).dash
  const router = useRouter()
  const [value, setValue] = useState('')
  return (
    <form className="form" onSubmit={async (e) => {
      e.preventDefault()
      const res = await postJSON('/api/volunteers/delete-account', { confirm: value })
      if (res.ok) { signedOut(); goThenRefresh(router, href(lang)) }
    }}>
      <Field label={t.deleteConfirm}><input value={value} onChange={(e) => setValue(e.target.value)} dir="ltr" autoComplete="off" /></Field>
      <button className="btn btn-danger btn-sm" disabled={value !== 'DELETE'}>{t.deleteButton}</button>
    </form>
  )
}

/* ---------------- Volunteer profile (every account) ---------------- */

const dayOf = (v: unknown) => (v ? new Date(String(v)).toISOString().slice(0, 10) : '')

/**
 * The volunteer's own information: name, e-mail, education, birth date (age) and gender — all a
 * volunteer needs to apply. When a membership form has been sent, the fields it shares with that form
 * stay locked (they belong to the submitted form); gender is never part of the membership form.
 */
export function VolunteerProfileForm({ lang, initial, locked }: { lang: Lang; initial: Record<string, unknown> & { id: number }; locked: boolean }) {
  const t = ta(lang).me
  const tr = ta(lang).register
  const router = useRouter()
  const [status, setStatus] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [back, setBack] = useState('')
  useEffect(() => setBack(optionalInternalPath(new URLSearchParams(window.location.search).get('next'), { prefix: `/${lang}/` })), [lang])
  const missing = volunteerProfileMissing(initial)
  const [minor, setMinor] = useState(isUnder18(initial.birthDate))
  const labelOf: Record<VolunteerProfileField, string> = { firstName: tr.firstName, familyName: tr.familyName, email: tr.email, educationLevel: t.education, birthDate: t.birthDate, gender: t.gender }

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const data: Record<string, unknown> = {}
    if (!locked) {
      data.firstName = String(f.get('firstName') ?? '').trim()
      data.familyName = String(f.get('familyName') ?? '').trim()
      data.email = String(f.get('email') ?? '').trim().toLowerCase()
      data.educationLevel = f.get('educationLevel') || null
      const birth = String(f.get('birthDate') ?? '')
      data.birthDate = birth ? new Date(`${birth}T12:00:00Z`).toISOString() : null
      if (isUnder18(birth)) data.guardianConsent = f.get('guardianConsent') === 'on'
    }
    data.gender = f.get('gender') || null
    setBusy(true)
    setStatus(null)
    const res = await postJSON(`/api/volunteers/${initial.id}`, data, 'PATCH').catch(() => null)
    setBusy(false)
    if (!res?.ok) return setStatus({ tone: 'err', text: res ? await errorOf(res, lang) : ta(lang).error })
    setStatus({ tone: 'ok', text: t.saved })
    router.refresh()
  }

  return (
    <form className="form volunteer-profile" onSubmit={save}>
      <h2>{t.title} <HelpTip label={ta(lang).chooser.what}>{t.lead}</HelpTip></h2>
      {(missing.length > 0 || guardianConsentMissing(initial)) && <p className="notice notice-info"><Icon name="shield" /><span>{t.missing} {[...missing.map((m) => labelOf[m]), ...(guardianConsentMissing(initial) ? [t.guardianShort] : [])].join(lang === 'ar' ? '، ' : ', ')}</span></p>}
      {!locked && <RequiredNote lang={lang} />}
      {locked && <p className="muted lock-note">{t.locked}</p>}
      <div className="form-row is-pair">
        <Field label={tr.firstName}><input name="firstName" required defaultValue={String(initial.firstName ?? '')} disabled={locked} autoComplete="given-name" maxLength={150} /></Field>
        <Field label={tr.familyName}><input name="familyName" required defaultValue={String(initial.familyName ?? '')} disabled={locked} autoComplete="family-name" maxLength={150} /></Field>
      </div>
      <Field label={tr.email}><input name="email" type="email" required defaultValue={String(initial.email ?? '')} disabled={locked} dir="ltr" autoComplete="email" /></Field>
      <div className="form-row is-pair">
        <Field label={t.education}>
          <select name="educationLevel" required defaultValue={String(initial.educationLevel ?? '')} disabled={locked}>
            <option value="" disabled>{t.choose}</option>
            {educationLevelOptions.map((o) => <option key={o.value} value={o.value}>{o.label[lang]}</option>)}
          </select>
        </Field>
        <Field label={t.birthDate}><input name="birthDate" type="date" required defaultValue={dayOf(initial.birthDate)} disabled={locked} dir="ltr" max={new Date().toISOString().slice(0, 10)} onChange={(e) => setMinor(isUnder18(e.target.value))} /></Field>
      </div>
      {minor && !locked && <GuardianBox lang={lang} checked={initial.guardianConsent === true} />}
      <fieldset className="choice-row">
        <legend>{t.gender}</legend>
        {genderOptions.map((o) => <label key={o.value} className="check"><input type="radio" name="gender" value={o.value} required defaultChecked={initial.gender === o.value} /><span>{o.label[lang]}</span></label>)}
      </fieldset>
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy} aria-busy={busy || undefined}>{t.save}</button>
        {back && status?.tone === 'ok' && <Link className="btn btn-outline" href={`${back}${back.includes('?') ? '&' : '?'}ready=1`}>{t.back}</Link>}
      </div>
    </form>
  )
}

/* ---------------- Member file tabs ---------------- */

export type AccountTab = { id: string; label: string; icon: string; badge?: number; content: ReactNode }

/**
 * The member file in tabs (WAI-ARIA tabs pattern). The first tab (the QR) is shown when the page opens;
 * a link to #tab-<id>, or to an element inside a panel (e.g. #applications), opens that tab instead.
 * Arrow keys move between tabs (mirrored in Arabic), Home / End jump to the first / last.
 * All panels are rendered on the server, so nothing is lost; inactive ones are only hidden.
 */
export function AccountTabs({ label, tabs }: { label: string; tabs: AccountTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? '')
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fromHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1))
      if (!hash) return
      const direct = hash.startsWith('tab-') ? hash.slice(4) : null
      const target = direct && tabs.some((t) => t.id === direct) ? direct : document.getElementById(hash)?.closest<HTMLElement>('[role="tabpanel"]')?.dataset.tab
      if (target) {
        setActive(target)
        // Scroll to the anchored element once its panel is visible.
        requestAnimationFrame(() => { if (!direct) document.getElementById(hash)?.scrollIntoView({ block: 'start' }) })
      }
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [tabs])

  useEffect(() => {
    // Keep the chosen tab visible when the tab bar scrolls sideways on phones.
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  const select = (id: string, focus = false) => {
    setActive(id)
    history.replaceState(null, '', `${window.location.pathname}${window.location.search}#tab-${id}`)
    if (focus) document.getElementById(`tab-${id}`)?.focus()
  }

  const onKey = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === active)
    const rtl = document.documentElement.dir === 'rtl'
    const next = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    select(tabs[(next + tabs.length) % tabs.length]!.id, true)
  }

  return (
    <div className="account-tabs">
      <div ref={list} className="tab-list" role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button
            key={t.id} id={`tab-${t.id}`} type="button" role="tab" className="tab"
            aria-selected={active === t.id} aria-controls={`panel-${t.id}`} tabIndex={active === t.id ? 0 : -1}
            onClick={() => select(t.id)}
          >
            <Icon name={t.icon} size={18} />
            <span>{t.label}</span>
            {typeof t.badge === 'number' && t.badge > 0 && <span className="tab-badge">{t.badge}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} data-tab={t.id} tabIndex={0} hidden={active !== t.id} className="tab-panel">
          {t.content}
        </div>
      ))}
    </div>
  )
}

/** The signed-in member changes their own password (current password required; checked on the server). */
export function ChangePassword({ lang }: { lang: Lang }) {
  const t = ta(lang).pw
  const [status, setStatus] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const current = String(f.get('current') ?? '')
    const password = String(f.get('password') ?? '')
    const confirm = String(f.get('confirm') ?? '')
    // Same rules as the server (lib/password.ts), checked first for a quick answer.
    const problem = passwordChangeProblem({ current, password, confirm })
    if (problem) return setStatus({ tone: 'err', text: t.errors[problem === 'missing' ? 'wrong' : problem] ?? t.errors.error! })
    setBusy(true)
    setStatus(null)
    const res = await postJSON('/api/volunteers/change-password', { current, password, confirm }).catch(() => null)
    setBusy(false)
    if (res?.ok) {
      form.reset()
      return setStatus({ tone: 'ok', text: t.done })
    }
    const code = ((await res?.json().catch(() => null)) as { code?: string } | null)?.code ?? 'error'
    setStatus({ tone: 'err', text: t.errors[code] ?? t.errors.error! })
  }
  return (
    <form className="form change-password" onSubmit={submit} noValidate>
      <h2>{t.title}</h2>
      <Field label={t.current}><input name="current" type={show ? 'text' : 'password'} required autoComplete="current-password" dir="ltr" maxLength={128} /></Field>
      <Field label={t.next}><input name="password" type={show ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete="new-password" dir="ltr" /></Field>
      <Field label={t.confirm}><input name="confirm" type={show ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete="new-password" dir="ltr" /></Field>
      <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /><span>{t.show}</span></label>
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <button className="btn btn-primary" disabled={busy} aria-busy={busy || undefined}>{t.submit}</button>
    </form>
  )
}

/** In-app browsers (WhatsApp, Instagram, Facebook, Android web views) ignore window.print(). */
export const inAppBrowser = (ua: string) => /\b(FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|Messenger)\b|; wv\)/i.test(ua)

/** Waits for web fonts and images, so the PDF never falls back to another font or misses the logo. */
export async function readyToPrint() {
  try { await document.fonts?.ready } catch {}
  await Promise.all(Array.from(document.images).filter((img) => !img.complete).map((img) => new Promise((done) => { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }) })))
}

/**
 * "Download / print PDF": opens the browser's print dialog, where phones offer "Save as PDF"
 * (Android Chrome) or Share → Save to Files (iPhone). Inside an app's own browser, where printing does
 * nothing, it explains how to open the page in the real browser instead.
 */
export function PrintButton({ label, lang, plain }: { label: string; lang?: Lang; plain?: boolean }) {
  const t = ta(lang ?? 'ar').cert
  const [inApp, setInApp] = useState(false)
  useEffect(() => setInApp(inAppBrowser(navigator.userAgent)), [])
  return (
    <div className="print-action no-print">
      <button type="button" className={`btn ${plain ? 'btn-ghost' : 'btn-primary'}`} onClick={async () => { await readyToPrint(); window.print() }}>
        <Icon name={plain ? 'print' : 'download'} size={18} />{label}
      </button>
      {lang && <p className={`print-hint${inApp ? ' is-warning' : ''}`} role={inApp ? 'alert' : undefined}>{inApp ? t.inApp : t.pdfHint}</p>}
    </div>
  )
}

/* ---------------- Profile (official form) ---------------- */

type Profile = Record<string, unknown> & { id: number }
type FileRef = { id: number; filename?: string; url?: string; mimeType?: string; filesize?: number } | number | null | undefined

/** Single choice from a fixed list: a native dropdown (best on phones, keyboard and screen readers). */
function Select({ lang, options, value, onChange, required, placeholder }: { lang: Lang; options: Option[]; value: string; onChange: (v: string) => void; required?: boolean; placeholder: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      <option value="" disabled>{placeholder}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label[lang]}</option>)}
    </select>
  )
}

/** Several choices from a fixed list: a dropdown with check boxes; chosen items show as chips. */
function MultiSelect({ lang, options, values, onChange, labels, required }: {
  lang: Lang; options: Option[]; values: string[]; onChange: (v: string[]) => void; labels: { chooseMany: string; chosen: (n: string) => string; done: string }; required?: boolean
}) {
  const box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current?.open && !box.current.contains(e.target as Node)) box.current.open = false }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])
  const toggle = (v: string) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v])
  const picked = options.filter((o) => values.includes(o.value))
  return (
    <details className="multi" ref={box} onKeyDown={(e) => { if (e.key === 'Escape' && box.current) { box.current.open = false; box.current.querySelector('summary')?.focus() } }}>
      <summary className="multi-summary">
        {picked.length ? (
          <span className="multi-chips">{picked.map((o) => <span key={o.value} className="chip chip-plain">{o.label[lang]}</span>)}</span>
        ) : (
          <span className="multi-placeholder">{labels.chooseMany}</span>
        )}
        <span className="multi-count">{picked.length ? labels.chosen(String(picked.length)) : ''}</span>
      </summary>
      <div className="multi-panel" role="group">
        {options.map((o) => (
          <label key={o.value} className="multi-option">
            <input type="checkbox" checked={values.includes(o.value)} onChange={() => toggle(o.value)} />
            <span>{o.label[lang]}</span>
          </label>
        ))}
        <button type="button" className="btn btn-primary btn-sm multi-done" onClick={() => { if (box.current) box.current.open = false }}>{labels.done}</button>
      </div>
      {/* Keeps the browser's "required" check for an empty multi-choice. */}
      {required && <input className="multi-required" tabIndex={-1} aria-hidden="true" value={values.length ? 'ok' : ''} onChange={() => {}} required />}
    </details>
  )
}

/** Locked form: request an edit, or see that the request is pending / approved. */
function EditGate({ lang, status, onRequested }: { lang: Lang; status: string; onRequested: () => void }) {
  const t = ta(lang).profile
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (status === 'approved') {
    return <div className="lock-banner is-open"><Icon name="check" size={22} /><div><strong>{t.approvedTitle}</strong><p>{t.approvedText}</p></div></div>
  }
  return (
    <div className="lock-banner">
      <Icon name="shield" size={22} />
      <div>
        <strong>{t.lockedTitle}</strong>
        <p>{status === 'requested' ? t.requested : t.lockedText}</p>
        {status !== 'requested' && !open && <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>{t.requestBtn}</button>}
        {open && (
          <div className="lock-request">
            <Field label={t.requestNote}><textarea id="edit-note" rows={3} maxLength={600} /></Field>
            {error && <Alert tone="err">{error}</Alert>}
            <div className="lock-actions">
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} aria-busy={busy || undefined} onClick={async () => {
                setBusy(true)
                const note = (document.getElementById('edit-note') as HTMLTextAreaElement | null)?.value ?? ''
                const res = await postJSON('/api/volunteers/request-edit', { note })
                setBusy(false)
                if (!res.ok) return setError(await errorOf(res, lang))
                setOpen(false)
                onRequested()
              }}>{t.requestSend}</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>{t.cancel}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Upload with real progress (fetch has none): resolves with the HTTP status and parsed body. */
function uploadWithProgress(url: string, body: FormData, onProgress: (pct: number) => void) {
  return new Promise<{ status: number; body: unknown }>((resolve) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)) }
    xhr.onload = () => { let b: unknown = null; try { b = JSON.parse(xhr.responseText) } catch {} resolve({ status: xhr.status, body: b }) }
    xhr.onerror = () => resolve({ status: 0, body: null })
    xhr.send(body)
  })
}

const sizeLabel = (n?: number | null) => (!n ? '' : n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`)

/**
 * One file slot: shows what is stored (thumbnail or PDF name), uploads with a progress bar, and
 * saves the link on the volunteer at once, so "uploaded" really means saved. Replace / remove
 * delete the previous private file.
 */
function FileSlot({ lang, field, kind, volunteerId, current, label, accept, onChange }: {
  lang: Lang; field: 'photo' | 'photo2' | 'idCopy' | 'idCopyBack'; kind: 'photo' | 'idCopy'; volunteerId: number; current: FileRef; label: string; accept: string
  onChange: (value: FileRef) => void
}) {
  const u = ta(lang).upload
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'done' | 'removed' | 'error'>('idle')
  const [pct, setPct] = useState(0)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const cur = typeof current === 'object' && current ? current : null
  const isPdf = (cur?.mimeType ?? '').includes('pdf') || /\.pdf$/i.test(cur?.filename ?? '')
  const thumb = preview ?? (cur && !isPdf ? cur.url ?? null : null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const link = (value: number | null) => postJSON(`/api/volunteers/${volunteerId}`, { [field]: value }, 'PATCH')
  const dropOld = async () => { if (cur?.id) await fetch(`/api/volunteer-files/${cur.id}`, { method: 'DELETE', credentials: 'include' }).catch(() => null) }

  const pick = async (file: File) => {
    setError('')
    setPct(0)
    setPhase('uploading')
    const isImage = file.type.startsWith('image/')
    if (isImage) setPreview(URL.createObjectURL(file))
    const blob = isImage ? await shrinkImage(file) : file
    const form = new FormData()
    form.append('file', blob, file.name)
    form.append('_payload', JSON.stringify({ kind }))
    const res = await uploadWithProgress('/api/volunteer-files', form, setPct)
    const doc = (res.body as { doc?: { id: number; filename?: string; url?: string; mimeType?: string; filesize?: number } } | null)?.doc
    if (res.status !== 201 || !doc) {
      const msg = (res.body as { errors?: { message?: string }[] } | null)?.errors?.[0]?.message
      setError(pickLang(msg, lang) || ta(lang).error)
      setPreview(null)
      return setPhase('error')
    }
    const saved = await link(doc.id)
    if (!saved.ok) { setError(await errorOf(saved, lang)); return setPhase('error') }
    await dropOld()
    onChange(doc)
    setPhase('done')
  }

  const remove = async () => {
    if (!cur || !window.confirm(u.confirmRemove)) return
    const res = await link(null)
    if (!res.ok) { setError(await errorOf(res, lang)); return setPhase('error') }
    await dropOld()
    setPreview(null)
    onChange(null)
    setPhase('removed')
  }

  // Opens the stored file full screen on top of the account page (never a new tab).
  const view = (e: ReactMouseEvent) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (cur?.url) viewFile({ url: cur.url, name: `${label}${cur.filename ? ` — ${cur.filename}` : ''}`, kind: isPdf ? 'pdf' : 'image', download: cur.filename || true }) }
  const has = Boolean(cur) || phase === 'uploading'
  return (
    <div className={`file-slot ${has ? 'has-file' : ''} ${phase === 'error' ? 'is-error' : ''}`}>
      {cur?.url && phase !== 'uploading' ? (
        // A link, not a button: a locked membership form disables its fieldset, but viewing must still work.
        <a href={cur.url} className="file-thumb is-viewable" onClick={view} aria-label={u.viewLabel(label)} aria-haspopup="dialog" data-no-viewer="">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {thumb ? <img src={thumb} alt="" /> : <Icon name={isPdf ? 'copy' : kind === 'photo' ? 'users' : 'shield'} size={28} />}
          {phase === 'done' && <span className="file-check"><Icon name="check" size={16} /></span>}
        </a>
      ) : (
        <div className="file-thumb" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {thumb ? <img src={thumb} alt="" /> : <Icon name={isPdf && cur ? 'copy' : kind === 'photo' ? 'users' : 'shield'} size={28} />}
          {phase === 'done' && <span className="file-check"><Icon name="check" size={16} /></span>}
        </div>
      )}
      <div className="file-info">
        <span className="file-label">{label}</span>
        {phase === 'uploading' ? (
          <>
            <span className="file-status">{u.uploading(String(pct))}</span>
            <span className="file-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ inlineSize: `${pct}%` }} /></span>
          </>
        ) : cur ? (
          <>
            <span className="file-name" dir="ltr">{isPdf ? u.pdf : ''} {cur.filename} {sizeLabel(cur.filesize)}</span>
            <span className="file-status is-ok"><Icon name="check" size={15} />{u.uploaded}</span>
          </>
        ) : (
          <span className="file-status">{phase === 'removed' ? u.removed : u.empty}</span>
        )}
        {error && <span className="field-error" role="alert">{error}</span>}
        <div className="file-actions">
          {cur?.url && phase !== 'uploading' && <a href={cur.url} className="btn btn-ghost btn-sm" onClick={view} aria-haspopup="dialog" data-no-viewer=""><Icon name="expand" size={16} />{u.view}</a>}
          <button type="button" className="btn btn-ghost btn-sm" disabled={phase === 'uploading'} onClick={() => input.current?.click()}>
            <Icon name={cur ? 'copy' : 'upload'} size={16} />{cur ? u.replace : u.choose}
          </button>
          {cur && phase !== 'uploading' && <button type="button" className="btn btn-sm btn-link-danger" onClick={remove}><Icon name="close" size={16} />{u.remove}</button>}
        </div>
      </div>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(f) }} />
    </div>
  )
}

export function ProfileForm({ lang, initial, collectNationalId }: { lang: Lang; initial: Profile; collectNationalId: boolean }) {
  const t = ta(lang).profile
  const u = ta(lang).upload
  const router = useRouter()
  const [v, setV] = useState<Profile>(initial)
  const [editStatus, setEditStatus] = useState(String(initial.editStatus ?? 'locked'))
  const memberStatus = String(initial.memberStatus ?? 'applicant')
  // Once submitted (pending, member, former) the form is read-only until the team approves one edit.
  const locked = FORM_LOCKED_STATUSES.includes(memberStatus) && editStatus !== 'approved'
  const submitting = memberStatus === 'applicant' || memberStatus === 'rejected'
  const labelOf = (m: string) => (t as unknown as Record<string, string>)[m === 'formConsent' ? 'consent' : m === 'guardianConsent' ? 'guardian' : m === 'priorMembershipName' ? 'which' : m === 'idDocType' ? 'idDocTypeL' : m === 'photo' ? 'photo' : m] ?? m
  const [status, setStatus] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: string, value: unknown) => setV((p) => ({ ...p, [k]: value }))
  const str = (k: string) => (typeof v[k] === 'string' ? (v[k] as string) : '')
  const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : [])
  const input = (k: string, label: string, extra: Record<string, unknown> = {}) => (
    <Field label={label}><input value={str(k)} onChange={(e) => set(k, e.target.value)} {...extra} /></Field>
  )
  const birth = str('birthDate').slice(0, 10)
  const isMinor = (() => {
    if (!birth) return false
    const b = new Date(birth), n = new Date()
    let age = n.getFullYear() - b.getFullYear()
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--
    return age < 18
  })()

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const keys = ['familyName', 'firstName', 'educationLevel', 'specialization', 'profession', 'address', 'maritalStatus', 'priorMembership',
      'priorMembershipWhen', 'priorMembershipName', 'languages', 'skills', 'otherSkills', 'committees', 'formConsent', 'guardianConsent', 'email', 'idDocType']
    const data: Record<string, unknown> = Object.fromEntries(keys.map((k) => [k, v[k] ?? null]))
    data.birthDate = birth ? new Date(`${birth}T12:00:00Z`).toISOString() : null
    const phone = normalizePhone(str('username'))
    if (phone) data.username = phone
    if (collectNationalId && str('nationalId') && !str('nationalId').includes('•')) data.nationalId = str('nationalId')
    data.submitForm = true
    const res = await postJSON(`/api/volunteers/${initial.id}`, data, 'PATCH')
    if (!res.ok) { setBusy(false); return setStatus({ tone: 'err', text: await errorOf(res, lang) }) }
    const { doc } = (await res.json().catch(() => ({}))) as { doc?: Record<string, unknown> & { memberStatus?: string } }
    // Saved but not complete: stay here and say exactly what is missing (data is kept as a draft).
    if (submitting && doc?.memberStatus !== 'pending') {
      setBusy(false)
      const missing = missingProfileFields({ ...v, ...(doc ?? {}) } as never, { requireId: collectNationalId })
      return setStatus({ tone: 'err', text: `${t.missingList} ${missing.map(labelOf).join(lang === 'ar' ? '، ' : ', ')}` })
    }
    const back = carryNext(lang)
    goThenRefresh(router, `${href(lang, 'account')}?notice=${submitting ? 'submitted' : 'saved'}${back}`)
  }

  const multiLabels = { chooseMany: t.chooseMany, chosen: t.chosen, done: t.done }
  return (
    <form className={`form profile-form ${locked ? 'is-locked' : ''}`} onSubmit={save}>
      {FORM_LOCKED_STATUSES.includes(memberStatus) ? (
        <EditGate lang={lang} status={editStatus} onRequested={() => setEditStatus('requested')} />
      ) : memberStatus === 'rejected' ? (
        <div className="lock-banner"><Icon name="close" size={22} /><div><strong>{ta(lang).flow.rejectedTitle}</strong><p>{String(initial.membershipNote ?? '')}</p></div></div>
      ) : (
        <p className="form-tipline">{t.firstFill} <HelpTip label={ta(lang).chooser.what}>{ta(lang).flow.applicantText}</HelpTip></p>
      )}
      {!locked && <RequiredNote lang={lang} />}
      <fieldset disabled={locked}>
        <legend>{t.official}</legend>
        <div className="field">
          <span className="field-label is-req">{u.photos}</span>
          <div className="file-grid">
            <FileSlot lang={lang} field="photo" kind="photo" volunteerId={initial.id} current={v.photo as FileRef} label={u.photo1} accept="image/jpeg,image/png,image/webp" onChange={(x) => set('photo', x)} />
            <FileSlot lang={lang} field="photo2" kind="photo" volunteerId={initial.id} current={v.photo2 as FileRef} label={u.photo2} accept="image/jpeg,image/png,image/webp" onChange={(x) => set('photo2', x)} />
          </div>
          <span className="field-hint">{u.photosHint}</span>
        </div>
        <div className="form-row">{input('familyName', t.familyName, { required: true })}{input('firstName', t.firstName, { required: true })}</div>
        <div className="form-row">
          <Field label={t.educationLevel}><Select lang={lang} options={educationLevelOptions} value={str('educationLevel')} onChange={(x) => set('educationLevel', x)} required placeholder={t.choose} /></Field>
          {input('specialization', t.specialization)}
        </div>
        {input('profession', t.profession, { required: true })}
        {collectNationalId && (
          <Field label={t.nationalId} hint={t.nationalIdHint}>
            <input value={str('nationalId')} onChange={(e) => set('nationalId', e.target.value.toUpperCase())} dir="ltr" autoComplete="off" placeholder="AB123456" />
          </Field>
        )}
        <Field label={t.address}><textarea value={str('address')} onChange={(e) => set('address', e.target.value)} rows={2} required /></Field>
        {input('email', t.email, { type: 'email', dir: 'ltr', required: true })}
        <div className="form-row">
          <Field label={t.maritalStatus}><Select lang={lang} options={maritalStatusOptions} value={str('maritalStatus')} onChange={(x) => set('maritalStatus', x)} required placeholder={t.choose} /></Field>
          <Field label={t.priorMembership}><Select lang={lang} options={yesNoOptions} value={str('priorMembership')} onChange={(x) => set('priorMembership', x)} required placeholder={t.choose} /></Field>
        </div>
        {str('priorMembership') === 'yes' && <div className="form-row">{input('priorMembershipWhen', t.when)}{input('priorMembershipName', t.which, { required: true })}</div>}
        <Field label={t.languages}><MultiSelect lang={lang} options={languageOptions} values={arr('languages')} onChange={(x) => set('languages', x)} labels={multiLabels} required /></Field>
        <Field label={t.skills}><MultiSelect lang={lang} options={skillOptions} values={arr('skills')} onChange={(x) => set('skills', x)} labels={multiLabels} /></Field>
        {input('otherSkills', t.otherSkills)}
        <Field label={t.committees}><MultiSelect lang={lang} options={committeeOptions} values={arr('committees')} onChange={(x) => set('committees', x)} labels={multiLabels} required /></Field>
        <div className="field id-proof">
          <span className={`field-label ${collectNationalId ? 'is-req' : ''}`}>{t.idTitle}</span>
          {collectNationalId ? (
            <>
              <Field label={t.idDocType}><Select lang={lang} options={idDocTypeOptions} value={str('idDocType')} onChange={(x) => set('idDocType', x)} required placeholder={t.choose} /></Field>
              <div className="file-grid">
                <FileSlot lang={lang} field="idCopy" kind="idCopy" volunteerId={initial.id} current={v.idCopy as FileRef} label={t.idFront} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(x) => set('idCopy', x)} />
                {str('idDocType') !== 'passport' && (
                  <FileSlot lang={lang} field="idCopyBack" kind="idCopy" volunteerId={initial.id} current={v.idCopyBack as FileRef} label={t.idBack} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(x) => set('idCopyBack', x)} />
                )}
              </div>
              <span className="field-hint">{t.idHint}</span>
            </>
          ) : (
            <p className="field-hint">{t.idInPerson}</p>
          )}
          <p className="field-hint">{t.fee}</p>
        </div>
        <label className="check"><input type="checkbox" checked={Boolean(v.formConsent)} onChange={(e) => set('formConsent', e.target.checked)} required /><span>{t.consent}</span></label>
      </fieldset>

      <fieldset disabled={locked}>
        <legend>{t.extra}</legend>
        <div className="form-row">
          <Field label={t.phone}><input value={str('username')} onChange={(e) => set('username', e.target.value)} type="tel" dir="ltr" required /></Field>
          <Field label={t.birthDate}><input type="date" value={birth} onChange={(e) => set('birthDate', e.target.value)} required dir="ltr" /></Field>
        </div>
        {isMinor && <label className="check"><input type="checkbox" checked={Boolean(v.guardianConsent)} onChange={(e) => set('guardianConsent', e.target.checked)} required /><span>{t.guardian}</span></label>}
      </fieldset>

      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      {!locked && <button className="btn btn-primary btn-lg" disabled={busy} aria-busy={busy || undefined}>{submitting ? t.submit : t.saveEdit}</button>}
    </form>
  )
}
