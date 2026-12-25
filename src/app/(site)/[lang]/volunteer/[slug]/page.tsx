import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { HelpTip } from '@/components/HelpTip'
import { DetailHero, FactsBar, FillBar, TripDetails, WhatsAppButton, When } from '@/site/components/Blocks'
import { ShareButton } from '@/site/components/client'
import { ApplyBox } from '@/site/components/account'
import { Rich } from '@/site/components/Rich'
import { asMedia, getAcceptedCounts, getOpportunity, getSettings } from '@/site/data'
import { domainLabels, t } from '@/site/dictionary'
import { formatNumber, href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120
/** Pages are rendered on first visit, then cached; any slug may exist. */
export const dynamicParams = true
export const generateStaticParams = async () => []
type Props = PageProps<{ slug: string }>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLang(lang)) return {}
  const o = await getOpportunity(lang, slug)
  return o ? pageMeta(lang, { key: 'volunteer', slug, title: o.title, description: o.summary, image: asMedia(o.cover) }) : {}
}

export default async function OpportunityPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  const [item, s] = await Promise.all([getOpportunity(lang, decodeURIComponent(slug)), getSettings(lang)])
  if (!item) notFound()
  const d = t(lang)
  const v = d.volunteer
  const open = item.state === 'open'
  const skills = (item.skills ?? []).map((x) => x.name).filter(Boolean)
  const accepted = (await getAcceptedCounts([item.id]))[item.id] ?? 0
  const hasTrip = Object.values({ ...item.trip }).some((x) => typeof x === 'string' && x.trim())
  const hasMain = Boolean((item.body as { root?: { children?: unknown[] } } | null)?.root?.children?.length) || skills.length > 0 || hasTrip

  const facts = [
    { icon: 'clock', label: v.when, value: <When lang={lang} start={item.startsAt} end={item.endsAt} /> },
    item.location && { icon: 'pin', label: v.where, value: item.location },
    { icon: 'check', label: v.hours, value: v.hoursUnit(formatNumber(lang, item.hours)) },
  ].filter(Boolean) as { icon: string; label: string; value: React.ReactNode }[]

  return (
    <article className={`detail tone-${item.domain ?? 'social'}`}>
      <DetailHero
        title={item.title}
        lead={item.summary}
        cover={asMedia(item.cover)}
        tone={item.domain ?? 'social'}
        crumbs={[{ href: href(lang), label: d.nav.home }, { href: href(lang, 'volunteer'), label: d.nav.volunteer }]}
        chips={
          <>
            <span className={`chip ${open ? 'chip-open' : 'chip-closed'}`}>{open ? v.open : item.state === 'closed' ? v.closed : v.finished}</span>
            {item.domain && <span className="chip chip-tone">{domainLabels[item.domain]?.[lang]}</span>}
          </>
        }
      />
      <FactsBar label={v.title} items={facts} action={<ShareButton title={item.title} label={d.cta.share} done={d.cta.copied} />} />
      <section className="section-tight">
        <div className={`container detail-layout ${hasMain ? '' : 'detail-solo'}`}>
          {hasMain && <div className="detail-main">
            <TripDetails lang={lang} trip={item.trip} />
            <Rich data={item.body} />
            {skills.length > 0 && (
              <>
                <h2 className="detail-h2" style={{ marginTop: 32 }}>{v.skills}</h2>
                <ul className="tags">{skills.map((k) => <li key={k}>{k}</li>)}</ul>
              </>
            )}
          </div>}
          <aside className="detail-aside">
            <div className="join-card">
              <div className="join-info">
                <h2>{v.places} {open && <HelpTip label={v.what}>{v.applyNote}</HelpTip>}</h2>
                <FillBar lang={lang} accepted={accepted} capacity={item.capacity} />
              </div>
              <div className="join-actions">
                <ApplyBox lang={lang} opportunityId={item.id} open={open && new Date(item.endsAt).getTime() > Date.now() && (!item.applyUntil || new Date(item.applyUntil).getTime() > Date.now())} />
                <WhatsAppButton lang={lang} settings={s} text={v.applyMsg(item.title)} label={d.cta.whatsapp} className="btn btn-ghost" />
              </div>
            </div>
          </aside>
        </div>
      </section>
    </article>
  )
}
