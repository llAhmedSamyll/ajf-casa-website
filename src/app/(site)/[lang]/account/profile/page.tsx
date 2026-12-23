import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { MembershipFile } from '@/site/components/MembershipFile'
import { ProfileForm } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { payloadClient } from '@/site/data'
import { href, isLang } from '@/site/i18n'
import { Icon } from '@/site/components/Icons'
import { currentVolunteer } from '@/site/volunteer'
import { getVolunteerRules } from '@/globals/VolunteerSettings'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Profile({ params, searchParams }: Props) {
  const { lang } = await params
  const notice = (await searchParams).notice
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
          {notice === 'welcome' && <p className="flow-banner" role="status"><Icon name="check" size={20} /><span>{ta(lang).flow.welcome}</span></p>}
          <ProfileForm lang={lang} initial={me as never} collectNationalId={rules.collectNationalId} />
          <div style={{ marginTop: 32 }}>
            <MembershipFile lang={lang} status={{ filePhotos: me.filePhotos, fileIdCopy: me.fileIdCopy, fileForm: me.fileForm, feePaidYear: me.feePaidYear }} />
          </div>
        </div>
      </section>
    </>
  )
}
