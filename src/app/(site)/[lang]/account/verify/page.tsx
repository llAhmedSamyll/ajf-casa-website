import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ConfirmEmail } from '@/site/components/account'
import { isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

export const metadata: Metadata = { robots: { index: false }, referrer: 'no-referrer' }

/** Opened from the confirmation e-mail. The token is sent by the page itself, so a mail scanner that only fetches the address confirms nothing. */
export default async function Verify({ params, searchParams }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const token = (await searchParams)?.token
  return (
    <section className="section-tight auth-page">
      <div className="container auth-card">
        <ConfirmEmail lang={lang} token={typeof token === 'string' ? token.slice(0, 600) : ''} />
      </div>
    </section>
  )
}
