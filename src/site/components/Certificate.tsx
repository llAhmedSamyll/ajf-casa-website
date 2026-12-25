import { Icon } from './Icons.tsx'
import { ta } from '../accountDictionary.ts'
import { formatDate, type Lang } from '../i18n.ts'
import { PrintButton } from './account.tsx'

export type CertificateData = {
  code: string
  orgName?: string | null
  volunteerName?: string | null
  event: string
  date?: string | null
  hours: number
  qrSvg: string
}

/**
 * The volunteer certificate as shown on screen and printed / saved as PDF (one A4 landscape page).
 * Kept free of data fetching so the exact markup can be checked on its own.
 */
export function CertificateView({ lang, data }: { lang: Lang; data: CertificateData }) {
  const t = ta(lang).cert
  // Very long names or event titles get a smaller print size, so the PDF always stays on one page.
  const nameLen = (data.volunteerName ?? '').length
  const eventLen = data.event.length
  const fit = [nameLen > 60 ? 'is-name-xl' : nameLen > 34 ? 'is-name-long' : '', eventLen > 170 ? 'is-event-xl' : eventLen > 90 ? 'is-event-long' : ''].filter(Boolean).join(' ')
  return (
    <section className="section-tight certificate-page">
      <div className="container">
        <p className="cert-valid no-print"><span className="chip chip-open"><Icon name="check" size={14} /> {t.valid}</span></p>
        <article className={`certificate ${fit}`.trim()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark.webp" alt="" className="cert-mark" width={480} height={352} />
          <p className="cert-org">{data.orgName}</p>
          <h1>{t.title}</h1>
          <p>{t.body}</p>
          <p className="cert-name">{data.volunteerName}</p>
          <p>{t.took}</p>
          <p className="cert-event">«{data.event}»</p>
          <p>{t.on} {formatDate(lang, data.date)} · {t.hours(data.hours)}</p>
          <footer className="cert-foot">
            <div className="qr" dangerouslySetInnerHTML={{ __html: data.qrSvg }} />
            <div>
              <p>{t.verify}</p>
              <p>{t.code}: <span dir="ltr" className="mono">{data.code}</span></p>
            </div>
          </footer>
        </article>
        <div className="cert-actions no-print"><PrintButton label={t.print} lang={lang} /></div>
      </div>
    </section>
  )
}
