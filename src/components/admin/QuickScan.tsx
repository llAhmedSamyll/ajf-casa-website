'use client'
import jsQR from 'jsqr'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Fa } from '../Fa.tsx'
import { viewFile } from '../FileViewer.tsx'

type Lang = 'ar' | 'fr'
type Toast = { tone: 'ok' | 'warn' | 'err'; text: string }

const T = {
  ar: {
    title: 'ماسح QR', event: 'رمز حضور النشاط: يسجّل الحضور', card: 'بطاقة العضوية: تفتح ملف العضو', today: (n: number) => `${n === 1 ? 'نشاط واحد' : `${n} أنشطة`} اليوم`, noneToday: 'لا نشاط اليوم', page: 'شاشة الحضور',
    scan: 'مسح الآن', manual: 'أو أدخل المرجع: AJF-26-…', go: 'تأكيد', close: 'إغلاق الكاميرا', aim: 'وجّه الكاميرا نحو رمز QR',
    opening: 'بطاقة عضو: فتح الملف…', unknown: 'رمز غير معروف', noCamera: 'تعذّر فتح الكاميرا. اسمح للمتصفح باستعمالها أو أدخل المرجع.',
    present: (n: string, o: string) => `${n} — تم تسجيل الحضور (${o})`, already: (n: string) => `${n}: الحضور مسجل مسبقًا`,
    reasons: { invalid: 'رمز غير صالح', notFound: 'طلب غير موجود', notAccepted: 'الطلب غير مقبول', wrongEvent: 'رمز لنشاط آخر', outsideWindow: 'خارج وقت النشاط', closed: 'النشاط مغلق' } as Record<string, string>,
  },
  fr: {
    title: 'Scanner QR', event: 'Code de présence : enregistre la présence', card: 'Carte de membre : ouvre le dossier', today: (n: number) => `${n} mission${n > 1 ? 's' : ''} aujourd’hui`, noneToday: 'Pas de mission aujourd’hui', page: 'Écran de présence',
    scan: 'Scanner', manual: 'ou la référence : AJF-26-…', go: 'Valider', close: 'Fermer la caméra', aim: 'Visez le code QR',
    opening: 'Carte de membre : ouverture du dossier…', unknown: 'Code inconnu', noCamera: 'Caméra indisponible. Autorisez-la ou saisissez la référence.',
    present: (n: string, o: string) => `${n} — présence enregistrée (${o})`, already: (n: string) => `${n} : présence déjà enregistrée`,
    reasons: { invalid: 'Code invalide', notFound: 'Candidature introuvable', notAccepted: 'Candidature non acceptée', wrongEvent: 'Code d’une autre mission', outsideWindow: 'Hors horaires', closed: 'Mission clôturée' } as Record<string, string>,
  },
}

const memberTokenOf = (code: string) => /\/member\/(AJFM1\.[\w.-]+)/.exec(code)?.[1] ?? (/^AJFM1\.[\w.-]+$/.test(code) ? code : null)

/**
 * One-tap scanner on the admin home. A member card opens the member file; an attendance code (or a
 * typed application reference) records the presence for its mission, without choosing the mission first.
 */
export function QuickScan({ lang, today }: { lang: Lang; today: number }) {
  const t = T[lang]
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [manual, setManual] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const frame = useRef(0)
  const last = useRef({ code: '', at: 0 })
  const busy = useRef(false)
  const closeBtn = useRef<HTMLButtonElement>(null)

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
    setOpen(false)
  }, [])

  const handle = useCallback(async (raw: string) => {
    const code = raw.trim()
    if (!code || busy.current) return
    const now = Date.now()
    if (last.current.code === code && now - last.current.at < 3000) return
    last.current = { code, at: now }
    const member = memberTokenOf(code)
    if (member) {
      setToast({ tone: 'ok', text: t.opening })
      navigator.vibrate?.(80)
      stop()
      // The member file opens on top of the dashboard; back / close returns to the scanner.
      viewFile({ url: `/member/${encodeURIComponent(member)}`, kind: 'page', printable: true, name: lang === 'fr' ? 'Dossier d’adhésion' : 'ملف الانخراط' })
      setToast(null)
      return
    }
    if (!/^AJF1\./.test(code) && !/^AJF-\d{2}-[A-Z0-9]{6}$/i.test(code)) {
      setToast({ tone: 'err', text: t.unknown })
      navigator.vibrate?.([200, 80, 200])
      return
    }
    busy.current = true
    try {
      const res = await fetch('/api/attendance/scan', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
      const r = await res.json().catch(() => ({}))
      if (r.ok) {
        setToast({ tone: r.already ? 'warn' : 'ok', text: r.already ? t.already(r.volunteerName) : t.present(r.volunteerName, r.opportunity) })
        navigator.vibrate?.(r.already ? [60, 60, 60] : 120)
      } else {
        setToast({ tone: 'err', text: t.reasons[r.reason] ?? r.errors?.[0]?.message ?? t.unknown })
        navigator.vibrate?.([200, 80, 200])
      }
    } finally {
      busy.current = false
    }
  }, [stop, t])

  const start = async () => {
    setToast(null)
    setOpen(true)
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      stream.current = s
      const v = video.current
      if (!v) return
      v.srcObject = s
      await v.play()
      const loop = () => {
        const c = canvas.current
        if (!stream.current || !c) return
        if (v.readyState >= 2) {
          const scale = Math.min(1, 640 / (v.videoWidth || 640))
          const w = Math.round((v.videoWidth || 640) * scale), h = Math.round((v.videoHeight || 480) * scale)
          c.width = w; c.height = h
          const ctx = c.getContext('2d', { willReadFrequently: true })
          if (ctx) {
            ctx.drawImage(v, 0, 0, w, h)
            const found = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })
            if (found?.data) void handle(found.data)
          }
        }
        frame.current = requestAnimationFrame(loop)
      }
      frame.current = requestAnimationFrame(loop)
    } catch {
      setToast({ tone: 'err', text: t.noCamera })
      stop()
    }
  }

  useEffect(() => {
    if (!open) return
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') stop() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, stop])
  useEffect(() => () => stop(), [stop])
  // "Scan next" from a member file comes back with ?scan=1: open the camera straight away.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('scan') === '1') void start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section className="ajf-qs" aria-labelledby="ajf-qs-title">
      <div className="ajf-qs__head">
        <span className="ajf-qs__mark"><Fa name="qrcode" size={26} /></span>
        <div>
          <h2 id="ajf-qs-title">{t.title} <span className={`ajf-badge ${today ? 'is-ok' : 'is-off'}`}>{today ? t.today(today) : t.noneToday}</span></h2>
          <ul>
            <li><Fa name="calendarCheck" size={13} /> {t.event}</li>
            <li><Fa name="idCard" size={13} /> {t.card}</li>
          </ul>
        </div>
      </div>
      <div className="ajf-qs__do">
        <button type="button" className="ajf-btn ajf-btn--primary ajf-qs__go" onClick={() => void start()}><Fa name="camera" size={18} /> <span>{t.scan}</span></button>
        <form className="ajf-qs__manual" onSubmit={(e) => { e.preventDefault(); void handle(manual.toUpperCase()); setManual('') }}>
          <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder={t.manual} aria-label={t.manual} />
          <button type="submit" className="ajf-btn">{t.go}</button>
        </form>
        <a className="ajf-link" href="/admin/scan">{t.page}</a>
      </div>
      {toast && !open && <p className={`ajf-qs__toast is-${toast.tone}`} role="status">{toast.text}</p>}

      {open && (
        <div className="ajf-qs__overlay" role="dialog" aria-modal="true" aria-label={t.title}>
          <video ref={video} playsInline muted />
          <canvas ref={canvas} hidden />
          <div className="ajf-qs__frame" aria-hidden="true" />
          <p className="ajf-qs__aim">{t.aim}</p>
          {toast && <p className={`ajf-qs__toast is-${toast.tone}`} role="status">{toast.text}</p>}
          <button ref={closeBtn} type="button" className="ajf-qs__close" onClick={stop}><Fa name="close" size={16} /> {t.close}</button>
        </div>
      )}
    </section>
  )
}
