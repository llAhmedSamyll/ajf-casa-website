import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'

import { CertificateView } from '@/site/components/Certificate'
import { getSettings, payloadClient } from '@/site/data'
import { href, isLang } from '@/site/i18n'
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
  const s = await getSettings(lang)
  const url = `${siteUrl}${href(lang, 'certificate', code)}`
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } })
  const event = (lang === 'fr' ? app.opportunityTitle?.fr : app.opportunityTitle?.ar) || ''
  return (
    <CertificateView
      lang={lang}
      data={{ code, orgName: s.siteName, volunteerName: app.volunteerName, event, date: app.opportunityTitle?.startsAt ?? app.creditedAt, hours: app.hoursCredited ?? 0, qrSvg: qr }}
    />
  )
}
