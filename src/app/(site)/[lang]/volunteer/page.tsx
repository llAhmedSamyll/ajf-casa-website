import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Faq, FaqLocation, OpportunityCard, PageHero, SectionHead, WhatsAppButton } from '@/site/components/Blocks'
import { MembershipFile } from '@/site/components/MembershipFile'
import { getAcceptedCounts, getOpportunities, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'volunteer', title: t(lang).volunteer.title, description: t(lang).volunteer.lead })
}

export default async function Volunteer({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const [s, { docs }] = await Promise.all([getSettings(lang), getOpportunities(lang, { limit: 60 })])
  const current = docs.filter((o) => o.state !== 'finished')
  const past = docs.filter((o) => o.state === 'finished').reverse()
  const counts = await getAcceptedCounts(docs.map((o) => o.id))

  return (
    <>
      <PageHero title={d.volunteer.title} lead={d.volunteer.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container">
          {current.length ? (
            <div className="grid grid-3">{current.map((o) => <OpportunityCard key={o.id} lang={lang} item={o} accepted={counts[o.id]} />)}</div>
          ) : (
            <p className="empty">{d.volunteer.empty}</p>
          )}
          {past.length > 0 && (
            <>
              <h2 style={{ marginTop: 56 }}>{d.volunteer.finished}</h2>
              <div className="grid grid-3">{past.map((o) => <OpportunityCard key={o.id} lang={lang} item={o} accepted={counts[o.id]} />)}</div>
            </>
          )}
        </div>
      </section>
      <section className="section section-alt" aria-labelledby="membership">
        <div className="container grid grid-2" style={{ alignItems: 'center' }}>
          <div>
            <SectionHead id="membership" title={d.volunteer.membership.title} lead={d.volunteer.membership.text} />
            <WhatsAppButton lang={lang} settings={s} text={d.volunteer.membership.title} />
          </div>
          <MembershipFile lang={lang} />
        </div>
      </section>
      {(s.faq?.length ?? 0) > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead title={d.home.faq} />
            <Faq settings={s} />
            <FaqLocation lang={lang} settings={s} />
          </div>
        </section>
      )}
    </>
  )
}
