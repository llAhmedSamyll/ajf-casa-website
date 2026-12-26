import type { CSSProperties, ReactNode } from 'react'

import { CERT_FIELDS, CERT_QR, certDate, certHours, certSize, TEMPLATE, type CertField } from '../../lib/certificate.ts'
import { Icon } from './Icons.tsx'
import { ta } from '../accountDictionary.ts'
import type { Lang } from '../i18n.ts'
import { PrintButton } from './account.tsx'

export type CertificateData = {
  /** Printed number, e.g. AJF-2027-0001. */
  reference: string
  volunteerName?: string | null
  event: string
  startsAt?: string | null
  endsAt?: string | null
  hours: number
  qrSvg: string
  pdfUrl: string
}

/** Places are in pixels of the template; --cu is one of those pixels at the size shown. */
const at = (x: number, y: number, w: number, h: number) => ({ '--x': x, '--y': y, '--w': w, '--h': h }) as CSSProperties

function Field({ field, label, children }: { field: CertField; label: string; children: string }) {
  const f = CERT_FIELDS[field]
  return (
    <p className={`cert-field cert-${field}`} style={{ ...at(f.x, f.cy - f.h / 2, f.w, f.h), '--s': certSize(field, children) } as CSSProperties}>
      <span className="sr-only">{label}: </span><bdi>{children}</bdi>
    </p>
  )
}

/**
 * The volunteer certificate as shown on screen and printed (one A4 landscape page): the association's fixed template
 * with the person's details on it. The PDF file is made by lib/certificatePdf.ts from the same measured places.
 * Kept free of data fetching so the exact markup can be checked on its own.
 */
export function CertificateView({ lang, data }: { lang: Lang; data: CertificateData }): ReactNode {
  const t = ta(lang).cert
  return (
    <section className="section-tight certificate-page">
      <div className="container">
        <p className="cert-valid no-print"><span className="chip chip-open"><Icon name="check" size={14} /> {t.valid}</span></p>
        <div className="certificate-frame">
          <article className="certificate" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="cert-template" src={`/certificates/${TEMPLATE.file}`} alt="" width={TEMPLATE.w} height={TEMPLATE.h} />
            <h1 className="sr-only">{t.title}</h1>
            <Field field="name" label={t.to}>{data.volunteerName?.trim() || '—'}</Field>
            <Field field="event" label={t.took}>{data.event || '—'}</Field>
            <Field field="date" label={t.on}>{certDate(data.startsAt, data.endsAt)}</Field>
            <Field field="duration" label={t.duration}>{certHours(lang, data.hours)}</Field>
            <Field field="reference" label={t.code}>{data.reference}</Field>
            <div className="cert-qr" style={{ ...at(CERT_QR.x, CERT_QR.y, CERT_QR.box, CERT_QR.box), '--p': CERT_QR.pad } as CSSProperties} role="img" aria-label={t.verify} dangerouslySetInnerHTML={{ __html: data.qrSvg }} />
          </article>
        </div>
        <div className="cert-actions no-print">
          <a className="btn btn-primary" href={data.pdfUrl} download><Icon name="download" size={18} />{t.pdf}</a>
          <PrintButton label={t.print} plain />
        </div>
      </div>
    </section>
  )
}
