'use client'
import jsQR from 'jsqr'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Fa } from '../Fa.tsx'

type Event = { id: number; title: string; startsAt: string; endsAt: string; hours: number; accepted: number; present: number }
type Result = { tone: 'ok' | 'warn' | 'err'; text: string }

const copy = {
  ar: {
    title: 'مسح الحضور', intro: 'امسح رمز حضور النشاط (من «أنشطتي التطوعية» في حساب المتطوع): المسح = تأكيد الحضور، وتُحتسب الساعات في نهاية اليوم. بطاقة العضو (QR الأخضر الكبير) تفتح ملف الانخراط.',
    none: 'لا يوجد نشاط جارٍ الآن. يظهر الماسح قبل بداية النشاط بثلاث ساعات ويختفي بعد إغلاقه.',
    event: 'النشاط', start: 'تشغيل الكاميرا', stop: 'إيقاف الكاميرا', manual: 'أو أدخل مرجع الطلب (AJF-…)', check: 'تأكيد',
    present: 'حاضر', of: 'من', accepted: 'مقبول', close: 'إغلاق النشاط واحتساب الساعات الآن',
    confirmClose: 'سيتم احتساب الساعات للحاضرين وإصدار الشهادات وأرشفة النشاط. متابعة؟', closed: (n: number, h: number) => `تم احتساب ${h} ساعة لـ ${n} متطوع وأُرشف النشاط.`,
    ok: (n: string) => `${n}: تم تسجيل الحضور`, already: (n: string) => `${n}: الحضور مسجل مسبقًا`, noCamera: 'تعذّر فتح الكاميرا. اسمح للمتصفح باستعمالها أو أدخل المرجع يدويًا.',
    memberCard: 'بطاقة عضو: فتح ملف الانخراط…',
    closeFailed: 'لم يُغلق النشاط. حاول مرة أخرى.',
    reasons: { invalid: 'رمز غير صالح', notFound: 'طلب غير موجود', notAccepted: 'الطلب غير مقبول لهذا النشاط', wrongEvent: 'هذا الرمز لنشاط آخر', outsideWindow: 'خارج وقت النشاط', closed: 'النشاط مغلق' } as Record<string, string>,
  },
  fr: {
    title: 'Scanner la présence', intro: 'Scannez le code de présence de la mission (dans « Mon bénévolat », compte du bénévole) : le scan vaut présence, heures créditées en fin de journée. La carte de membre (grand QR vert) ouvre le dossier d’adhésion.',
    none: 'Aucune mission en cours. Le scanner apparaît 3 h avant le début et disparaît après la clôture.',
    event: 'Mission', start: 'Ouvrir la caméra', stop: 'Fermer la caméra', manual: 'ou saisissez la référence (AJF-…)', check: 'Valider',
    present: 'présents', of: 'sur', accepted: 'acceptés', close: 'Clôturer et créditer les heures maintenant',
    confirmClose: 'Les heures seront créditées aux présents, les attestations émises et la mission archivée. Continuer ?', closed: (n: number, h: number) => `${h} h créditées à ${n} bénévole(s), mission archivée.`,
    ok: (n: string) => `${n} : présence enregistrée`, already: (n: string) => `${n} : présence déjà enregistrée`, noCamera: 'Caméra indisponible. Autorisez-la ou saisissez la référence.',
    memberCard: 'Carte de membre : ouverture du dossier…',
    closeFailed: 'Mission non clôturée. Réessayez.',
    reasons: { invalid: 'Code invalide', notFound: 'Candidature introuvable', notAccepted: 'Candidature non acceptée', wrongEvent: 'Code d’une autre mission', outsideWindow: 'Hors horaires de la mission', closed: 'Mission clôturée' } as Record<string, string>,
  },
}

export function ScanClient({ lang }: { lang: 'ar' | 'fr' }) {
  const t = copy[lang]
  const [events, setEvents] = useState<Event[] | null>(null)
  const [eventId, setEventId] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const [manual, setManual] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const last = useRef<{ code: string; at: number }>({ code: '', at: 0 })
  const busy = useRef(false)

  const load = useCallback(async () => {
    const res = await fetch(`/api/attendance/events?lang=${lang}`, { credentials: 'include' })
    const data = (await res.json()) as { events?: Event[] }
    setEvents(data.events ?? [])
    setEventId((cur) => cur ?? data.events?.[0]?.id ?? null)
  }, [lang])
  useEffect(() => { void load() }, [load])

  const push = (r: Result) => setResults((list) => [r, ...list].slice(0, 8))

  const submit = useCallback(async (code: string) => {
    // Member card (not attendance): open the member's file instead of recording a presence.
    const member = /\/member\/(AJFM1\.[\w.-]+)/.exec(code)?.[1] ?? (/^AJFM1\./.test(code) ? code : null)
    if (member) {
      push({ tone: 'warn', text: t.memberCard })
      window.location.href = `/member/${encodeURIComponent(member)}`
      return
    }
    if (busy.current || !eventId) return
    busy.current = true
    try {
      const res = await fetch('/api/attendance/scan', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, opportunity: eventId }),
      })
      const r = await res.json()
      if (r.ok) {
        push({ tone: r.already ? 'warn' : 'ok', text: r.already ? t.already(r.volunteerName) : t.ok(r.volunteerName) })
        navigator.vibrate?.(r.already ? [60, 60, 60] : 120)
        if (!r.already) void load()
      } else {
        push({ tone: 'err', text: t.reasons[r.reason] ?? r.errors?.[0]?.message ?? 'Erreur' })
        navigator.vibrate?.([200, 80, 200])
      }
    } finally {
      busy.current = false
    }
  }, [eventId, load, t])

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
    setRunning(false)
  }, [])
  useEffect(() => stop, [stop])

  const start = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      if (video.current) {
        video.current.srcObject = stream.current
        await video.current.play()
      }
      setRunning(true)
    } catch {
      push({ tone: 'err', text: t.noCamera })
    }
  }

  useEffect(() => {
    if (!running) return
    let raf = 0
    let lastTick = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - lastTick < 200 || !video.current || !canvas.current || video.current.readyState < 2) return
      lastTick = now
      const v = video.current
      const c = canvas.current
      const w = 480
      const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(v, 0, 0, w, h)
      const found = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })
      if (!found?.data) return
      const code = found.data.trim()
      if (code === last.current.code && Date.now() - last.current.at < 4000) return
      last.current = { code, at: Date.now() }
      void submit(code)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, submit])

  const close = async () => {
    if (!eventId || !window.confirm(t.confirmClose)) return
    stop()
    const res = await fetch('/api/attendance/close', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ opportunity: eventId }),
    }).catch(() => null)
    const r = (await res?.json().catch(() => null)) as { credited?: number; hours?: number; errors?: { message?: string }[] } | null
    if (!res?.ok || !r) {
      const both = (r?.errors?.[0]?.message ?? '').split(' / ')
      return push({ tone: 'err', text: (lang === 'fr' ? both[1] : both[0]) || t.closeFailed })
    }
    push({ tone: 'ok', text: t.closed(r.credited ?? 0, r.hours ?? 0) })
    setEventId(null)
    void load()
  }

  const current = events?.find((e) => e.id === eventId)
  return (
    <div className="ajf-scan" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <h1>{t.title}</h1>
      <p className="ajf-scan__intro">{t.intro}</p>
      {events === null ? null : events.length === 0 ? (
        <p className="ajf-scan__none">{t.none}</p>
      ) : (
        <>
          <label className="ajf-scan__field">
            <span>{t.event}</span>
            <select value={eventId ?? ''} onChange={(e) => { stop(); setEventId(Number(e.target.value)) }}>
              {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </label>
          {current && (
            <p className="ajf-scan__count"><strong>{current.present}</strong> {t.present} {t.of} <strong>{current.accepted}</strong> {t.accepted} · {current.hours} h</p>
          )}
          <div className="ajf-scan__camera" hidden={!running}>
            <video ref={video} playsInline muted />
            <span className="ajf-scan__frame" aria-hidden="true" />
          </div>
          <canvas ref={canvas} hidden />
          <div className="ajf-scan__actions">
            {running ? <button type="button" className="ajf-btn" onClick={stop}>{t.stop}</button>
              : <button type="button" className="ajf-btn ajf-btn--primary" onClick={start}><Fa name="camera" size={16} /> {t.start}</button>}
          </div>
          <form className="ajf-scan__manual" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { void submit(manual.trim().toUpperCase()); setManual('') } }}>
            <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder={t.manual} aria-label={t.manual} dir="ltr" />
            <button type="submit" className="ajf-btn">{t.check}</button>
          </form>
          <ul className="ajf-scan__results" aria-live="polite">
            {results.map((r, i) => <li key={i} className={`is-${r.tone}`}><Fa name={r.tone === 'ok' ? 'ok' : r.tone === 'warn' ? 'info' : 'warning'} size={16} /> {r.text}</li>)}
          </ul>
          <button type="button" className="ajf-btn ajf-scan__close" onClick={close}>{t.close}</button>
        </>
      )}
    </div>
  )
}
