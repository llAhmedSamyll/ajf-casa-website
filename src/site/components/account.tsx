'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

import { shrinkImage } from '../../lib/shrinkImage.ts'
import {
  committeeOptions, languageOptions, maritalStatusOptions, skillOptions, yesNoOptions, type Option,
} from '../../lib/officialForm.ts'
import { looksLikeEmail, normalizePhone } from '../../lib/phone.ts'
import { pickLang, ta } from '../accountDictionary.ts'
import { href, type Lang } from '../i18n.ts'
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

function Alert({ tone, children }: { tone: 'ok' | 'err'; children: ReactNode }) {
  return <p className={`form-alert ${tone === 'ok' ? 'is-ok' : 'is-err'}`} role={tone === 'err' ? 'alert' : 'status'}>{children}</p>
}

const safeNext = (lang: Lang) => {
  if (typeof window === 'undefined') return href(lang, 'account')
  const n = new URLSearchParams(window.location.search).get('next')
  return n && n.startsWith('/') && !n.startsWith('//') ? n : href(lang, 'account')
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
    router.push(safeNext(lang))
    router.refresh()
  }
  return (
    <form className="form" onSubmit={submit}>
      <Field label={t.identifier}><input name="identifier" required autoComplete="username" dir="ltr" /></Field>
      <Field label={t.password}><input name="password" type="password" required autoComplete="current-password" dir="ltr" /></Field>
      {error && <Alert tone="err">{error}</Alert>}
      <button className="btn btn-primary btn-lg" disabled={busy}>{t.submit}</button>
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
    setBusy(true)
    const res = await postJSON('/api/volunteers', {
      email, username, password,
      firstName: String(f.get('firstName') ?? '').trim(), familyName: String(f.get('familyName') ?? '').trim(),
      privacyConsent: f.get('privacy') === 'on', website: f.get('website'),
    })
    if (!res.ok) {
      setBusy(false)
      const msg = await errorOf(res, lang)
      return setError(/unique|already|déjà|موجود|مسجل/i.test(msg) || res.status === 409 ? t.taken : msg)
    }
    await postJSON('/api/volunteers/login', { email, password })
    router.push(href(lang, 'account', 'profile'))
    router.refresh()
  }
  return (
    <form className="form" onSubmit={submit}>
      <div className="form-row">
        <Field label={t.firstName}><input name="firstName" required autoComplete="given-name" /></Field>
        <Field label={t.familyName}><input name="familyName" required autoComplete="family-name" /></Field>
      </div>
      <Field label={t.email}><input name="email" type="email" required autoComplete="email" dir="ltr" /></Field>
      <Field label={t.phone} hint={t.phoneHint}><input name="phone" type="tel" required autoComplete="tel" dir="ltr" /></Field>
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
      <button className="btn btn-primary btn-lg" disabled={busy}>{t.submit}</button>
      <p className="form-links"><span>{t.haveAccount} <Link href={href(lang, 'account', 'login')}>{ta(lang).login.submit}</Link></span></p>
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
      router.push(href(lang, 'account'))
      router.refresh()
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
      await postJSON('/api/volunteers/logout', {}).catch(() => null)
      router.push(href(lang))
      router.refresh()
    }}>{ta(lang).signOut}</button>
  )
}

/** Header link: "Mon espace" when a volunteer is signed in, else "Espace bénévole". Keeps pages cacheable. */
export function AccountLink({ lang, className = 'btn btn-outline btn-sm hide-sm', compact }: { lang: Lang; className?: string; compact?: boolean }) {
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    fetch('/api/volunteers/me', { credentials: 'include' }).then((r) => r.json()).then((d) => setSignedIn(Boolean(d?.user))).catch(() => null)
  }, [])
  const t = ta(lang)
  return (
    <Link href={href(lang, 'account', signedIn ? undefined : 'login')} className={className} title={compact ? (signedIn ? t.account : t.signIn) : undefined}>
      <Icon name="users" size={compact ? 22 : 18} /><span className={compact ? 'sr-only' : undefined}>{signedIn ? t.account : t.signIn}</span>
    </Link>
  )
}

type Me = { id: number; profileComplete?: boolean | null } | null

/** Apply box on an opportunity page: login → complete profile → apply → status. */
export function ApplyBox({ lang, opportunityId, open }: { lang: Lang; opportunityId: number; open: boolean }) {
  const t = ta(lang)
  const [me, setMe] = useState<Me | undefined>(undefined)
  const [existing, setExisting] = useState<{ reference: string; status: string } | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      const d = await fetch('/api/volunteers/me', { credentials: 'include' }).then((r) => r.json()).catch(() => null)
      const user = d?.user ?? null
      setMe(user)
      if (!user) return
      const q = new URLSearchParams({ 'where[opportunity][equals]': String(opportunityId), depth: '0', limit: '1' })
      const a = await fetch(`/api/applications?${q}`, { credentials: 'include' }).then((r) => r.json()).catch(() => null)
      const doc = a?.docs?.[0]
      if (doc) setExisting({ reference: doc.reference, status: doc.status })
    })()
  }, [opportunityId])

  if (me === undefined) return null
  const here = typeof window !== 'undefined' ? window.location.pathname : ''
  if (existing) return <Alert tone="ok">{t.apply.already(t.dash.status[existing.status] ?? existing.status)} · {existing.reference}</Alert>
  if (!open) return <Alert tone="err">{t.apply.closed}</Alert>
  if (!me) {
    return (
      <div className="apply-box">
        <Link className="btn btn-primary" href={`${href(lang, 'account', 'login')}?next=${encodeURIComponent(here)}`}>{t.apply.login}</Link>
        <Link className="btn btn-ghost" href={`${href(lang, 'account', 'register')}?next=${encodeURIComponent(here)}`}>{t.apply.register}</Link>
      </div>
    )
  }
  if (!me.profileComplete) return <Link className="btn btn-primary" href={href(lang, 'account', 'profile')}>{t.apply.complete}</Link>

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
      } else if (res.status === 409) {
        const body = await res.clone().json().catch(() => null)
        if (body?.application) setExisting(body.application)
        else setMessage({ tone: 'err', text: await errorOf(res, lang) })
      } else setMessage({ tone: 'err', text: await errorOf(res, lang) })
    }}>
      <Field label={t.apply.motivation}><textarea name="motivation" rows={3} maxLength={1500} /></Field>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <button className="btn btn-primary" disabled={busy}>{t.apply.submit}</button>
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
      if (res.ok) { router.push(href(lang)); router.refresh() }
    }}>
      <Field label={t.deleteConfirm}><input value={value} onChange={(e) => setValue(e.target.value)} dir="ltr" autoComplete="off" /></Field>
      <button className="btn btn-danger btn-sm" disabled={value !== 'DELETE'}>{t.deleteButton}</button>
    </form>
  )
}

export function PrintButton({ label }: { label: string }) {
  return <button type="button" className="btn btn-primary no-print" onClick={() => window.print()}><Icon name="copy" size={18} />{label}</button>
}

/* ---------------- Profile (official form) ---------------- */

type Profile = Record<string, unknown> & { id: number }
type FileRef = { id: number; filename?: string; url?: string } | number | null | undefined

function Choices({ name, options, lang, values, onChange, multiple }: { name: string; options: Option[]; lang: Lang; values: string[]; onChange: (v: string[]) => void; multiple?: boolean }) {
  return (
    <div className="choices" role={multiple ? 'group' : 'radiogroup'}>
      {options.map((o) => {
        const on = values.includes(o.value)
        return (
          <label key={o.value} className={`choice${on ? ' is-on' : ''}`}>
            <input
              type={multiple ? 'checkbox' : 'radio'} name={name} value={o.value} checked={on}
              onChange={() => onChange(multiple ? (on ? values.filter((v) => v !== o.value) : [...values, o.value]) : [o.value])}
            />
            <span>{o.label[lang]}</span>
          </label>
        )
      })}
    </div>
  )
}

function FileInput({ lang, kind, current, label, hint, accept, onUploaded }: {
  lang: Lang; kind: 'photo' | 'idCopy'; current: FileRef; label: string; hint?: string; accept: string; onUploaded: (id: number) => void
}) {
  const t = ta(lang).profile
  const [state, setState] = useState<'idle' | 'busy' | 'done' | string>('idle')
  const cur = typeof current === 'object' && current ? current : null
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="file-row">
        {kind === 'photo' && cur?.url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cur.url} alt="" className="avatar" width={72} height={72} />
        )}
        {kind === 'idCopy' && cur && <span className="chip chip-open"><Icon name="check" size={16} />{cur.filename}</span>}
        <label className="btn btn-ghost btn-sm">
          <input type="file" accept={accept} hidden onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            setState('busy')
            const blob = await shrinkImage(file)
            const form = new FormData()
            form.append('file', blob, file.name)
            form.append('_payload', JSON.stringify({ kind }))
            const res = await fetch('/api/volunteer-files', { method: 'POST', credentials: 'include', body: form })
            if (!res.ok) return setState(await errorOf(res, lang))
            const { doc } = await res.json()
            onUploaded(doc.id)
            setState('done')
          }} />
          {state === 'busy' ? '…' : cur ? t.change : t.upload}
        </label>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
      {state !== 'idle' && state !== 'busy' && state !== 'done' && <span className="field-error">{state}</span>}
    </div>
  )
}

export function ProfileForm({ lang, initial, collectNationalId }: { lang: Lang; initial: Profile; collectNationalId: boolean }) {
  const t = ta(lang).profile
  const router = useRouter()
  const [v, setV] = useState<Profile>(initial)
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
      'priorMembershipWhen', 'priorMembershipName', 'languages', 'skills', 'otherSkills', 'committees', 'formConsent', 'guardianConsent', 'email']
    const data: Record<string, unknown> = Object.fromEntries(keys.map((k) => [k, v[k] ?? null]))
    data.birthDate = birth ? new Date(`${birth}T12:00:00Z`).toISOString() : null
    const phone = normalizePhone(str('username'))
    if (phone) data.username = phone
    if (collectNationalId && str('nationalId') && !str('nationalId').includes('•')) data.nationalId = str('nationalId')
    for (const k of ['photo', 'idCopy']) {
      const f = v[k] as FileRef
      if (f !== undefined) data[k] = typeof f === 'object' && f ? f.id : f
    }
    const res = await postJSON(`/api/volunteers/${initial.id}`, data, 'PATCH')
    setBusy(false)
    if (!res.ok) return setStatus({ tone: 'err', text: await errorOf(res, lang) })
    setStatus({ tone: 'ok', text: t.saved })
    router.refresh()
  }

  return (
    <form className="form profile-form" onSubmit={save}>
      <fieldset>
        <legend>{t.official}</legend>
        <FileInput lang={lang} kind="photo" current={v.photo as FileRef} label={t.photo} hint={t.photoHint} accept="image/jpeg,image/png,image/webp"
          onUploaded={(id) => set('photo', id)} />
        <div className="form-row">{input('familyName', t.familyName, { required: true })}{input('firstName', t.firstName, { required: true })}</div>
        <div className="form-row">{input('educationLevel', t.educationLevel, { required: true })}{input('specialization', t.specialization)}</div>
        {input('profession', t.profession, { required: true })}
        {collectNationalId && (
          <Field label={t.nationalId} hint={t.nationalIdHint}>
            <input value={str('nationalId')} onChange={(e) => set('nationalId', e.target.value.toUpperCase())} dir="ltr" autoComplete="off" placeholder="AB123456" />
          </Field>
        )}
        <Field label={t.address}><textarea value={str('address')} onChange={(e) => set('address', e.target.value)} rows={2} required /></Field>
        {input('email', t.email, { type: 'email', dir: 'ltr', required: true })}
        <Field label={t.maritalStatus}><Choices name="maritalStatus" lang={lang} options={maritalStatusOptions} values={str('maritalStatus') ? [str('maritalStatus')] : []} onChange={(x) => set('maritalStatus', x[0])} /></Field>
        <Field label={t.priorMembership}><Choices name="priorMembership" lang={lang} options={yesNoOptions} values={str('priorMembership') ? [str('priorMembership')] : []} onChange={(x) => set('priorMembership', x[0])} /></Field>
        {str('priorMembership') === 'yes' && <div className="form-row">{input('priorMembershipWhen', t.when)}{input('priorMembershipName', t.which, { required: true })}</div>}
        <Field label={t.languages}><Choices name="languages" lang={lang} multiple options={languageOptions} values={arr('languages')} onChange={(x) => set('languages', x)} /></Field>
        <Field label={t.skills}><Choices name="skills" lang={lang} multiple options={skillOptions} values={arr('skills')} onChange={(x) => set('skills', x)} /></Field>
        {input('otherSkills', t.otherSkills)}
        <Field label={t.committees}><Choices name="committees" lang={lang} multiple options={committeeOptions} values={arr('committees')} onChange={(x) => set('committees', x)} /></Field>
        <div className="field">
          <span className="field-label">{t.documents}</span>
          {collectNationalId && (
            <FileInput lang={lang} kind="idCopy" current={v.idCopy as FileRef} label={t.idCopy} accept="image/jpeg,image/png,image/webp,application/pdf" onUploaded={(id) => set('idCopy', id)} />
          )}
          <p className="field-hint">{t.fee}</p>
        </div>
        <label className="check"><input type="checkbox" checked={Boolean(v.formConsent)} onChange={(e) => set('formConsent', e.target.checked)} required /><span>{t.consent}</span></label>
      </fieldset>

      <fieldset>
        <legend>{t.extra}</legend>
        <div className="form-row">
          <Field label={t.phone}><input value={str('username')} onChange={(e) => set('username', e.target.value)} type="tel" dir="ltr" required /></Field>
          <Field label={t.birthDate}><input type="date" value={birth} onChange={(e) => set('birthDate', e.target.value)} required dir="ltr" /></Field>
        </div>
        {isMinor && <label className="check"><input type="checkbox" checked={Boolean(v.guardianConsent)} onChange={(e) => set('guardianConsent', e.target.checked)} required /><span>{t.guardian}</span></label>}
      </fieldset>

      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      <button className="btn btn-primary btn-lg" disabled={busy}>{t.save}</button>
    </form>
  )
}
