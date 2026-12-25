'use client'
import { useRef, useState, type FormEvent } from 'react'

import { ATTACHMENT_ACCEPT, attachmentType, cleanContact, CONTACT_LIMITS, contactProblem, MAX_ATTACHMENT_BYTES } from '../../lib/contactForm.ts'
import { shrinkImage } from '../../lib/shrinkImage.ts'
import { pickLang } from '../accountDictionary.ts'
import { t } from '../dictionary.ts'
import type { Lang } from '../i18n.ts'
import { Icon } from './Icons.tsx'

/** "Contact us": name, subject, message, one optional attachment. Sent as an e-mail to the association; nothing is stored. */
export function ContactForm({ lang }: { lang: Lang }) {
  const d = t(lang).contact.form
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const pick = async (chosen: File | null) => {
    setError('')
    if (input.current) input.current.value = '' // the same file can be chosen again after a correction
    if (!chosen) return setFile(null)
    const type = attachmentType(new Uint8Array(await chosen.slice(0, 16).arrayBuffer()))
    if (!type) return setError(d.errors.fileType)
    // Phone photos are often larger than the limit: reduce them here instead of refusing them.
    let ready = chosen
    if (chosen.size > MAX_ATTACHMENT_BYTES && type.ext !== 'pdf') {
      const small = await shrinkImage(chosen, MAX_ATTACHMENT_BYTES).catch(() => chosen)
      ready = new File([small], chosen.name, { type: small.type })
    }
    if (ready.size > MAX_ATTACHMENT_BYTES) return setError(d.errors.fileSize)
    setFile(ready)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (state === 'sending') return
    const form = e.currentTarget
    const raw = new FormData(form)
    const fields = cleanContact({ name: raw.get('name'), subject: raw.get('subject'), message: raw.get('message') })
    const problem = contactProblem(fields)
    if (problem) {
      setError(d.errors[problem])
      return form.querySelector<HTMLElement>(`[name="${problem}"]`)?.focus()
    }
    const body = new FormData()
    for (const [k, v] of Object.entries(fields)) body.set(k, v)
    body.set('website', String(raw.get('website') ?? ''))
    if (file) body.set('file', file, file.name)
    setError('')
    setState('sending')
    try {
      const res = await fetch('/api/contact', { method: 'POST', body })
      if (res.ok) { setFile(null); return setState('sent') }
      const json = (await res.json().catch(() => null)) as { errors?: { message?: string }[] } | null
      setError(res.status === 413 ? d.errors.fileSize : pickLang(json?.errors?.[0]?.message, lang) || d.errors.other)
    } catch {
      setError(d.errors.network)
    }
    setState('idle')
  }

  return (
    <section className="contact-form" aria-labelledby="contact-form-title">
      <h2 id="contact-form-title">{d.title}</h2>
      {state === 'sent' ? (
        <div className="contact-sent">
          <p className="form-alert is-ok" role="status">{d.sent}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setState('idle')}>{d.again}</button>
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          <label className="field"><span className="field-label">{d.name}</span><input name="name" required autoComplete="name" maxLength={CONTACT_LIMITS.name[1]} /></label>
          <label className="field"><span className="field-label">{d.subject}</span><input name="subject" required maxLength={CONTACT_LIMITS.subject[1]} /></label>
          <label className="field">
            <span className="field-label">{d.message}</span>
            <textarea name="message" required maxLength={CONTACT_LIMITS.message[1]} dir="auto" aria-describedby="contact-reply" />
            <span className="field-hint" id="contact-reply">{d.reply}</span>
          </label>
          <div className="field">
            <span className="field-label" id="contact-file-label">{d.file}</span>
            <div className="contact-file">
              <input ref={input} id="contact-file" type="file" accept={ATTACHMENT_ACCEPT} aria-describedby="contact-file-hint" onChange={(e) => void pick(e.target.files?.[0] ?? null)} />
              <label htmlFor="contact-file" className="btn btn-ghost btn-sm"><Icon name="upload" size={16} />{d.choose}</label>
              {file && <><bdi className="contact-file-name">{file.name}</bdi><button type="button" className="btn btn-ghost btn-sm" aria-label={d.remove} onClick={() => void pick(null)}><Icon name="close" size={16} /></button></>}
            </div>
            <span className="field-hint" id="contact-file-hint">{d.fileHint}</span>
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
          {error && <p className="form-alert is-err" role="alert">{error}</p>}
          <button className="btn btn-primary btn-lg" disabled={state === 'sending'} aria-busy={state === 'sending' || undefined}>{state === 'sending' ? d.sending : d.send}</button>
        </form>
      )}
    </section>
  )
}
