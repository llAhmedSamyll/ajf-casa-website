import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'

import { PrintButton } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { getSettings, payloadClient } from '@/site/data'
import { formatDate, href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

export const metadata: Metadata = { robots: { index: false } }
export const revalidate = 3600
export const dynamicParams = true
export const generateStaticParams = async () => []

const siteUrl = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

/** Printable certificate; the QR code points back to this page, which proves it is genuine. */
export default async function Certificate({ params }: PageProps<{ code: string }>) {
  const { lang, code } = await params
  if (!isLang(lang) || !/^[A-Z0-9]{10}$/.test(code)) notFound()
  const payload = await payloadClient()
  const { docs } = await payload.find({ collection: 'applications', overrideAccess: true, depth: 0, limit: 1, where: { certificateCode: { equals: code } } })
  const app = docs[0]
  if (!app?.creditedAt) notFound()
  const t = ta(lang).cert
  const s = await getSettings(lang)
  const url = `${siteUrl}${href(lang, 'certificate', code)}`
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } })
  const event = (lang === 'fr' ? app.opportunityTitle?.fr : app.opportunityTitle?.ar) || ''
  return (
    <section className="section-tight certificate-page">
      <div className="container">
        <p className="cert-valid no-print"><span className="chip chip-open">✓ {t.valid}</span></p>
        <article className="certificate">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark.webp" alt="" className="cert-mark" width={480} height={352} />
          <p className="cert-org">{s.siteName}</p>
          <h1>{t.title}</h1>
          <p>{t.body}</p>
          <p className="cert-name">{app.volunteerName}</p>
          <p>{t.took}</p>
          <p className="cert-event">«{event}»</p>
          <p>{t.on} {formatDate(lang, app.opportunityTitle?.startsAt ?? app.creditedAt)} · {t.hours(app.hoursCredited ?? 0)}</p>
          <footer className="cert-foot">
            <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <div>
              <p>{t.verify}</p>
              <p dir="ltr" className="mono">{t.code}: {code}</p>
            </div>
          </footer>
        </article>
        <p style={{ textAlign: 'center', marginTop: 24 }}><PrintButton label={t.print} /></p>
      </div>
    </section>
  )
}
