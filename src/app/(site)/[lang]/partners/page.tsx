import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PageHero, PartnerGrid } from '@/site/components/Blocks'
import { Icon } from '@/site/components/Icons'
import { getPartners } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'partners', title: t(lang).partners.title, description: t(lang).partners.lead })
}

export default async function Partners({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const { docs } = await getPartners(lang)
  return (
    <>
      <PageHero title={d.partners.title} lead={d.partners.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container">
          {docs.length ? <PartnerGrid lang={lang} partners={docs} /> : <p className="empty">{d.partners.empty}</p>}
        </div>
      </section>
      <section className="section section-alt">
        <div className="container" style={{ maxWidth: 820, textAlign: 'center' }}>
          <span className="icon-bubble tone-social" style={{ margin: '0 auto 16px' }}><Icon name="building" size={28} /></span>
          <h2>{d.partners.callTitle}</h2>
          <p className="muted" style={{ fontSize: '1.1rem' }}>{d.partners.callText}</p>
          <Link href={href(lang, 'contact')} className="btn btn-primary">{d.cta.contact}</Link>
        </div>
      </section>
    </>
  )
}
