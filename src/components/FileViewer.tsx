'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'

import { Fa } from './Fa.tsx'

/**
 * Full-screen file viewer shown on top of the current page — for every photo, identity copy,
 * certificate, member file, form or other document, in the site and in the admin.
 *
 * Viewing never opens a new tab: on a phone, a new tab followed by "back" drops people out of the
 * system. Opening pushes one history entry, so the phone/browser back button closes the viewer and
 * leaves the person on exactly the same page, tab and scroll position. Download and print stay
 * available inside the viewer where the file allows them.
 */

export type ViewKind = 'image' | 'pdf' | 'page' | 'other'
export type ViewRequest = { url: string; name?: string; kind?: ViewKind; download?: boolean | string; printable?: boolean }
type L = 'ar' | 'fr'

const EVENT = 'ajf-view'
const IMAGE = /\.(jpe?g|png|webp|gif|avif|svg)(\?|#|$)/i
const PDF = /\.pdf(\?|#|$)/i

const copy = {
  ar: {
    close: 'إغلاق', zoomIn: 'تكبير', zoomOut: 'تصغير', reset: 'الحجم الأصلي', download: 'تحميل', print: 'طباعة / PDF', loading: 'جارٍ الفتح…',
    file: 'ملف', hint: 'كبّر بإصبعين أو بنقرتين، واسحب للتحريك.',
    noPdf: 'هذا الجهاز لا يعرض ملفات PDF داخل الصفحة.', noPdfHint: 'حمّل الملف لفتحه في تطبيق الملفات. ستبقى في نفس الصفحة.',
    noPreview: 'لا يمكن عرض هذا النوع من الملفات داخل الصفحة.', noPreviewHint: 'حمّل الملف لفتحه على جهازك. ستبقى في نفس الصفحة.',
    failed: 'تعذر فتح الملف.', failedHint: 'قد لا تملك صلاحية الاطلاع عليه، أو أنه لم يعد موجودًا.',
  },
  fr: {
    close: 'Fermer', zoomIn: 'Agrandir', zoomOut: 'Réduire', reset: 'Taille réelle', download: 'Télécharger', print: 'Imprimer / PDF', loading: 'Ouverture…',
    file: 'Fichier', hint: 'Zoomez à deux doigts ou d’un double appui, faites glisser pour déplacer.',
    noPdf: 'Cet appareil n’affiche pas les PDF dans la page.', noPdfHint: 'Téléchargez le fichier pour l’ouvrir dans votre application de fichiers. Vous restez sur la même page.',
    noPreview: 'Ce type de fichier ne peut pas s’afficher dans la page.', noPreviewHint: 'Téléchargez-le pour l’ouvrir sur votre appareil. Vous restez sur la même page.',
    failed: 'Impossible d’ouvrir ce fichier.', failedHint: 'Vous n’avez peut-être pas l’autorisation de le voir, ou il n’existe plus.',
  },
}

/** Opens the viewer from anywhere (the host must be mounted once on the page). */
export function viewFile(request: ViewRequest) {
  window.dispatchEvent(new CustomEvent<ViewRequest>(EVENT, { detail: request }))
}

export function guessKind(url: string, mimeType?: string | null): ViewKind {
  const m = mimeType ?? ''
  if (m.startsWith('image/') || IMAGE.test(url)) return 'image'
  if (m.includes('pdf') || PDF.test(url)) return 'pdf'
  const path = safePath(url)
  if (/^\/member\/[^/]+(\/form)?\/?$/.test(path) || /^\/(ar|fr)\/certificate\//.test(path)) return 'page'
  if (/^\/api\/[a-z-]+\/file\//.test(path)) return 'other'
  return 'page'
}

function safePath(url: string) {
  try { return new URL(url, window.location.href).pathname } catch { return '' }
}

/** Which same-origin links are files to view in place (used to catch links rendered by Payload itself). */
function viewable(a: HTMLAnchorElement): ViewRequest | null {
  if (a.hasAttribute('download') || a.dataset.noViewer !== undefined) return null
  let u: URL
  try { u = new URL(a.href) } catch { return null }
  if (u.origin !== window.location.origin) return null
  const p = u.pathname
  const isFile = /^\/api\/(volunteer-files|private-files|media)\/file\//.test(p)
  const isPage = /^\/member\/[^/]+(\/form)?\/?$/.test(p) || /^\/(ar|fr)\/certificate\/[^/]+\/?$/.test(p)
  if (!isFile && !isPage) return null
  const name = (a.getAttribute('aria-label') || a.title || a.textContent || '').replace(/[↗⤓▤]/g, '').trim() || decodeURIComponent(p.split('/').pop() ?? '')
  const kind = guessKind(u.href)
  return { url: u.pathname + u.search, name, kind, download: isFile, printable: isPage }
}

/** A link that opens a file in the viewer; without JavaScript it still opens in the same tab. */
export function ViewFileLink({ url, name, kind, download, printable, className, title, tip, children, stopPropagation }: ViewRequest & {
  /** Icon-only link: its name, read aloud and shown in a bubble. */
  tip?: string; className?: string; title?: string; children: ReactNode; stopPropagation?: boolean
}) {
  const onClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (stopPropagation) e.stopPropagation()
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    viewFile({ url, name, kind: kind ?? guessKind(url), download, printable })
  }
  return <a href={url} className={className} title={title} data-tip={tip} aria-label={tip} onClick={onClick} data-no-viewer="" aria-haspopup="dialog">{children}</a>
}

type Zoom = { s: number; x: number; y: number }
const ZMAX = 5

/**
 * Mount once per page. `intercept` also catches plain links to private files, member files, forms
 * and certificates (including those Payload renders itself) so none of them opens a new tab.
 */
export function FileViewerHost({ lang, intercept = false }: { lang: L; intercept?: boolean }) {
  const t = copy[lang]
  const [req, setReq] = useState<ViewRequest | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [zoom, setZoom] = useState<Zoom>({ s: 1, x: 0, y: 0 })
  const pushed = useRef(false)
  const lastFocus = useRef<HTMLElement | null>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ dist: number; s: number; x: number; y: number; px: number; py: number } | null>(null)
  const lastTap = useRef(0)
  const savedOverflow = useRef('')

  const open = useCallback((r: ViewRequest) => {
    lastFocus.current = document.activeElement as HTMLElement | null
    setReq({ ...r, kind: r.kind ?? guessKind(r.url) })
    setState('loading')
    setZoom({ s: 1, x: 0, y: 0 })
    if (!pushed.current) {
      // One extra history entry: "back" closes the viewer instead of leaving the page.
      window.history.pushState({ ...(window.history.state ?? {}), ajfViewer: Date.now() }, '')
      pushed.current = true
    }
  }, [])

  const finish = useCallback(() => {
    pushed.current = false
    setReq(null)
  }, [])

  const close = useCallback(() => {
    if (pushed.current && window.history.state?.ajfViewer) window.history.back() // popstate → finish()
    else finish()
  }, [finish])

  useEffect(() => {
    const onView = (e: Event) => open((e as CustomEvent<ViewRequest>).detail)
    const onPop = () => { if (pushed.current) finish() }
    window.addEventListener(EVENT, onView)
    window.addEventListener('popstate', onPop)
    return () => { window.removeEventListener(EVENT, onView); window.removeEventListener('popstate', onPop) }
  }, [open, finish])

  useEffect(() => {
    if (!intercept) return
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const r = viewable(a)
      if (!r) return
      e.preventDefault()
      e.stopPropagation()
      open(r)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [intercept, open])

  // While open: keep the page from scrolling behind, focus the close button, return focus after.
  useEffect(() => {
    if (!req) return
    const root = document.documentElement
    savedOverflow.current = root.style.overflow
    root.style.overflow = 'hidden'
    closeBtn.current?.focus()
    return () => {
      root.style.overflow = savedOverflow.current
      lastFocus.current?.focus?.({ preventScroll: true })
    }
  }, [req])

  const setScale = useCallback((s: number) => setZoom((z) => {
    const next = Math.min(ZMAX, Math.max(1, s))
    return next === 1 ? { s: 1, x: 0, y: 0 } : { s: next, x: z.x * (next / z.s), y: z.y * (next / z.s) }
  }), [])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return }
    if (req?.kind === 'image' && (e.key === '+' || e.key === '=')) setScale(zoom.s * 1.5)
    if (req?.kind === 'image' && e.key === '-') setScale(zoom.s / 1.5)
    if (e.key === 'Tab' && dialog.current) {
      const items = [...dialog.current.querySelectorAll<HTMLElement>('button, a[href], iframe, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled'))
      if (!items.length) return
      const first = items[0]!, last = items[items.length - 1]!
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
  }

  /* Pinch, pan and double-tap zoom for photos and identity copies. */
  const onPointerDown = (e: React.PointerEvent) => {
    if (req?.kind !== 'image' || state !== 'ready') return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...pointers.current.values()]
    if (pts.length === 2) gesture.current = { dist: Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y), s: zoom.s, x: zoom.x, y: zoom.y, px: 0, py: 0 }
    else if (pts.length === 1) gesture.current = { dist: 0, s: zoom.s, x: zoom.x, y: zoom.y, px: e.clientX, py: e.clientY }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...pointers.current.values()]
    const g = gesture.current
    if (pts.length >= 2 && g.dist) {
      const d = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y)
      const s = Math.min(ZMAX, Math.max(1, g.s * (d / g.dist)))
      setZoom(s === 1 ? { s: 1, x: 0, y: 0 } : { s, x: g.x * (s / g.s), y: g.y * (s / g.s) })
    } else if (pts.length === 1 && zoom.s > 1) {
      setZoom({ s: zoom.s, x: g.x + (e.clientX - g.px), y: g.y + (e.clientY - g.py) })
    }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const wasSingle = pointers.current.size === 1
    const g = gesture.current
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 0) gesture.current = null
    else if (pointers.current.size === 1) { const p = [...pointers.current.values()][0]!; gesture.current = { dist: 0, s: zoom.s, x: zoom.x, y: zoom.y, px: p.x, py: p.y } }
    if (wasSingle && g && Math.abs(e.clientX - g.px) < 8 && Math.abs(e.clientY - g.py) < 8) {
      const now = Date.now()
      if (now - lastTap.current < 320) { setScale(zoom.s > 1 ? 1 : 2.5); lastTap.current = 0 } else lastTap.current = now
    }
  }
  const onWheel = (e: React.WheelEvent) => {
    if (req?.kind !== 'image' || state !== 'ready') return
    setScale(zoom.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2))
  }

  if (!req) return null
  const kind = req.kind ?? 'page'
  const pdfInline = kind === 'pdf' && typeof navigator !== 'undefined' && (navigator as Navigator & { pdfViewerEnabled?: boolean }).pdfViewerEnabled === true
  const canFrame = kind === 'page' || pdfInline
  const fileName = typeof req.download === 'string' ? req.download : (req.name || '').trim()
  const showDownload = Boolean(req.download) && kind !== 'page'
  const print = () => {
    const w = frame.current?.contentWindow as (Window & { ajfPrint?: () => void }) | null | undefined
    if (!w) return
    try { if (w.ajfPrint) w.ajfPrint(); else w.print() } catch { /* cross-origin: nothing to print */ }
  }

  return (
    <div className="fv" role="dialog" aria-modal="true" aria-label={req.name || t.file} ref={dialog} onKeyDown={onKey} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <style>{CSS}</style>
      <div className="fv__bar">
        <button ref={closeBtn} type="button" className="fv__btn fv__close" onClick={close} aria-label={t.close}>
          <Fa name="close" size={17} /><span className="fv__label">{t.close}</span>
        </button>
        <p className="fv__title" title={req.name}>{req.name || t.file}</p>
        <div className="fv__tools">
          {kind === 'image' && state === 'ready' && (
            <>
              <button type="button" className="fv__btn" onClick={() => setScale(zoom.s / 1.5)} disabled={zoom.s <= 1} aria-label={t.zoomOut}><Fa name="zoomOut" size={16} /></button>
              <button type="button" className="fv__btn fv__pct" onClick={() => setScale(1)} aria-label={t.reset} disabled={zoom.s === 1}>{Math.round(zoom.s * 100)}%</button>
              <button type="button" className="fv__btn" onClick={() => setScale(zoom.s * 1.5)} disabled={zoom.s >= ZMAX} aria-label={t.zoomIn}><Fa name="zoomIn" size={16} /></button>
            </>
          )}
          {/* Pages shown here (member file, form, certificate) carry their own print button; PDFs get one here. */}
          {kind === 'pdf' && pdfInline && state === 'ready' && (
            <button type="button" className="fv__btn" onClick={print}><Fa name="print" size={16} /><span className="fv__label">{t.print}</span></button>
          )}
          {showDownload && (
            <a className="fv__btn" href={req.url} download={fileName || ''} data-no-viewer=""><Fa name="download" size={16} /><span className="fv__label">{t.download}</span></a>
          )}
        </div>
      </div>

      <div
        className={`fv__stage fv__stage--${kind}`}
        onClick={(e) => { if (e.target === e.currentTarget && kind === 'image') close() }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel}
      >
        {state === 'loading' && (kind === 'image' || canFrame) && <p className="fv__loading" role="status">{t.loading}</p>}
        {kind === 'image' && state !== 'error' && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={req.url} alt={req.name || ''} draggable={false}
            onLoad={() => setState('ready')} onError={() => setState('error')}
            style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})`, opacity: state === 'ready' ? 1 : 0, cursor: zoom.s > 1 ? 'grab' : 'zoom-in' }}
          />
        )}
        {canFrame && state !== 'error' && (
          <iframe key={req.url} ref={frame} src={req.url} title={req.name || t.file} onLoad={() => setState('ready')} style={{ opacity: state === 'ready' ? 1 : 0 }} />
        )}
        {(state === 'error' || (!canFrame && kind !== 'image')) && (
          <div className="fv__msg" role={state === 'error' ? 'alert' : undefined}>
            <span className="fv__icon" aria-hidden="true"><Fa name={state === 'error' ? 'warning' : 'file'} size={24} /></span>
            <p className="fv__msgTitle">{state === 'error' ? t.failed : kind === 'pdf' ? t.noPdf : t.noPreview}</p>
            <p>{state === 'error' ? t.failedHint : kind === 'pdf' ? t.noPdfHint : t.noPreviewHint}</p>
            {state !== 'error' && req.download && (
              <a className="fv__btn fv__btn--primary" href={req.url} download={fileName || ''} data-no-viewer=""><Fa name="download" size={16} />{t.download}{fileName ? ` — ${fileName}` : ''}</a>
            )}
            <button type="button" className="fv__btn" onClick={close}>{t.close}</button>
          </div>
        )}
      </div>
      {kind === 'image' && state === 'ready' && zoom.s === 1 && <p className="fv__hint">{t.hint}</p>}
    </div>
  )
}

const CSS = `
.fv{position:fixed;inset:0;z-index:100000;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;background:#0B1510;isolation:isolate;color:#fff;font-family:var(--font-text,inherit);font-size:15px}
.fv__bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;padding:max(8px,env(safe-area-inset-top)) 10px 8px;background:rgb(0 0 0 / .35)}
.fv__title{flex:1 1 0;min-width:0;margin:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fv__tools{display:flex;gap:6px;flex:none}
.fv__btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;padding:6px 12px;border-radius:12px;border:1px solid rgb(255 255 255 / .28);background:rgb(255 255 255 / .1);color:#fff;font:inherit;font-weight:700;font-size:15px;text-decoration:none;cursor:pointer;white-space:nowrap}
.fv__btn:hover{background:rgb(255 255 255 / .2)}
.fv__btn:focus-visible{outline:3px solid #FFB27A;outline-offset:2px}
.fv__btn:disabled{opacity:.4;cursor:default}
.fv__btn svg{flex:none}
.fv__close{background:#fff;color:#14231A;border-color:#fff}
.fv__close:hover{background:#EEF7F1}
.fv__btn--primary{background:#1B6B3D;border-color:#1B6B3D}
.fv__pct{min-width:62px;font-variant-numeric:tabular-nums}
.fv__stage{position:relative;display:grid;place-items:center;overflow:hidden;min-height:0}
.fv__stage--image{touch-action:none;padding:8px}
.fv__stage img{max-width:100%;max-height:100%;object-fit:contain;user-select:none;-webkit-user-select:none;transition:opacity .15s;transform-origin:center;will-change:transform;border-radius:4px}
.fv__stage iframe{width:100%;height:100%;border:0;background:#fff;transition:opacity .15s}
.fv__loading{position:absolute;margin:0;font-weight:700;opacity:.85}
.fv__msg{display:grid;justify-items:center;gap:12px;max-width:420px;margin:16px;padding:24px;border-radius:18px;background:#fff;color:#14231A;text-align:center;line-height:1.6}
.fv__msg p{margin:0}.fv__msg .fv__btn:not(.fv__btn--primary){background:#fff;color:#14231A;border-color:#CBD3CE}
.fv__msg .fv__btn{width:100%;white-space:normal}
.fv__msgTitle{font-weight:800;font-size:17px}
.fv__icon{display:grid;place-items:center;width:56px;height:56px;border-radius:14px;background:#EEF7F1;color:#134D2C;font-weight:800}
.fv__hint{margin:0;padding:8px 14px max(10px,env(safe-area-inset-bottom));text-align:center;font-size:13.5px;opacity:.8}
@media (max-width:480px){.fv__tools{flex-basis:100%;justify-content:center}.fv__tools:empty{display:none}}
@media (max-width:560px){.fv__label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.fv__btn{padding:6px 10px}.fv__pct{min-width:54px;font-size:14px}.fv__msg .fv__btn .fv__label{position:static;width:auto;height:auto;clip:auto}}
`
