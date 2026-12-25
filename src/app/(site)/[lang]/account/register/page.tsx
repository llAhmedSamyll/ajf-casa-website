import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { RegisterForm } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { getPageByKey, payloadClient } from '@/site/data'
import { href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'
import { getVolunteerRules } from '@/globals/VolunteerSettings'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Register({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const t = ta(lang).register
  const [rules, privacy] = await Promise.all([payloadClient().then(getVolunteerRules), getPageByKey(lang, 'privacy')])
  return (
    <section className="section-tight auth-page">
      <div className="container auth-card is-wide">
        <h1>{t.title}</h1>
        <p className="muted">{t.lead}</p>
        <RegisterForm lang={lang} open={rules.applicationsOpen} privacyHref={privacy?.slug ? href(lang, 'page', privacy.slug) : undefined} />
      </div>
    </section>
  )
}
