import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ProfileForm } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { payloadClient } from '@/site/data'
import { href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'
import { currentVolunteer } from '@/site/volunteer'
import { getVolunteerRules } from '@/globals/VolunteerSettings'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Profile({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const me = await currentVolunteer()
  if (!me) redirect(`${href(lang, 'account', 'login')}?next=${encodeURIComponent(href(lang, 'account', 'profile'))}`)
  const rules = await getVolunteerRules(await payloadClient())
  const t = ta(lang).profile
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav aria-label="breadcrumb"><ol className="breadcrumb"><li><a href={href(lang, 'account')}>{ta(lang).account}</a></li></ol></nav>
          <h1>{t.title}</h1>
          <p>{t.lead}</p>
        </div>
      </section>
      <section className="section-tight">
        <div className="container" style={{ maxWidth: 860 }}>
          <ProfileForm lang={lang} initial={me as never} collectNationalId={rules.collectNationalId} />
        </div>
      </section>
    </>
  )
}
