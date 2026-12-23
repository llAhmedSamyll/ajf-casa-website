import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ForgotForm } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'
import { mailConfigured } from '@/lib/mail'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Forgot({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const t = ta(lang).forgot
  return (
    <section className="section-tight auth-page">
      <div className="container auth-card">
        <h1>{t.title}</h1>
        <p className="muted">{t.lead}</p>
        <ForgotForm lang={lang} available={mailConfigured()} />
      </div>
    </section>
  )
}
