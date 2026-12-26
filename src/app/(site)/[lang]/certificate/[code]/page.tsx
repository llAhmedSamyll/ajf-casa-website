import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { findCertificate, qrSvg } from '@/site/certificates'
import { CertificateView } from '@/site/components/Certificate'
import { href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

export const metadata: Metadata = { robots: { index: false } }
export const revalidate = 3600
export const dynamicParams = true
export const generateStaticParams = async () => []

/** Printable certificate; the QR code points back to this page, which proves it is genuine. */
export default async function Certificate({ params }: PageProps<{ code: string }>) {
  const { lang, code } = await params
  if (!isLang(lang)) notFound()
  const c = await findCertificate(lang, code)
  if (!c) notFound()
  const { url, ...data } = c
  return <CertificateView lang={lang} data={{ ...data, qrSvg: await qrSvg(url), pdfUrl: `${href(lang, 'certificate', code)}/pdf` }} />
}
