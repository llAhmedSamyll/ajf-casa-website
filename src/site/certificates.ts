import QRCode from 'qrcode'

import { payloadClient } from './data.ts'
import { href, type Lang } from './i18n.ts'

const siteUrl = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

/** One issued certificate by its secret code (the one in the QR), or null. Read by the page and by its PDF file. */
export async function findCertificate(lang: Lang, code: string) {
  if (!/^[A-Z0-9]{10}$/.test(code)) return null
  const payload = await payloadClient()
  const { docs } = await payload.find({ collection: 'applications', overrideAccess: true, depth: 0, limit: 1, where: { certificateCode: { equals: code } } })
  const app = docs[0]
  if (!app?.creditedAt) return null
  return {
    reference: app.certificateNumber || code,
    volunteerName: app.volunteerName,
    event: (lang === 'fr' ? app.opportunityTitle?.fr : app.opportunityTitle?.ar) || app.opportunityTitle?.ar || app.opportunityTitle?.fr || '',
    startsAt: app.opportunityTitle?.startsAt ?? app.creditedAt,
    endsAt: app.opportunityTitle?.endsAt ?? null,
    hours: app.hoursCredited ?? 0,
    /** What the QR opens: this certificate's page, which proves it is genuine. */
    url: `${siteUrl}${href(lang, 'certificate', code)}`,
  }
}

export const qrSvg = (url: string) => QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } })
