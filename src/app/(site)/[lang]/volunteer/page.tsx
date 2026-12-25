import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Faq, FaqLocation, OpportunityCard, PageHero, SectionHead } from '@/site/components/Blocks'
import { MembershipCta } from '@/site/components/MembershipFile'
import { getAcceptedCounts, getOpportunities, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { formatDate, formatNumber, href, isLang } from '@/site/i18n'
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
  const [s, { docs }] = await Promise.all([getSettings(lang), getOpportunities(lang, { limit: 200 })])
  // An activity whose end time has passed is over, even before the nightly job marks it "finished".
  const over = (o: (typeof docs)[number]) => o.state === 'finished' || new Date(o.endsAt).getTime() < Date.now()
  const current = docs.filter((o) => !over(o)).sort((a, b) => Number(b.state === 'open') - Number(a.state === 'open'))
  const past = docs.filter(over).reverse()
  const counts = await getAcceptedCounts(current.map((o) => o.id))

  return (
    <>
      <PageHero title={d.volunteer.title} lead={d.volunteer.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container">
          <MembershipCta lang={lang} />
          {current.length ? (
            <div className="grid grid-3">{current.map((o) => <OpportunityCard key={o.id} lang={lang} item={o} accepted={counts[o.id]} />)}</div>
          ) : (
            <p className="empty">{d.volunteer.empty}</p>
          )}
          {past.length > 0 && (
            <details className="archive" open={!current.length}>
              <summary><h2>{d.volunteer.archive}</h2><span className="archive-n">{formatNumber(lang, past.length)}</span></summary>
              <ul>
                {past.map((o) => (
                  <li key={o.id}>
                    <Link href={href(lang, 'volunteer', o.slug ?? '')}>{o.title}</Link>
                    <span>{[formatDate(lang, o.startsAt), o.location].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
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
