import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero, WhatsAppButton } from '@/site/components/Blocks'
import { ShareButton } from '@/site/components/client'
import { Icon } from '@/site/components/Icons'
import { Img } from '@/site/components/Media'
import { Rich } from '@/site/components/Rich'
import { asMedia, getOpportunity, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { formatDate, formatNumber, href, isLang } from '@/site/i18n'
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

const dateTime = { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' } as const

export default async function OpportunityPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  const [item, s] = await Promise.all([getOpportunity(lang, decodeURIComponent(slug)), getSettings(lang)])
  if (!item) notFound()
  const d = t(lang)
  const v = d.volunteer
  const open = item.state === 'open'
  const skills = (item.skills ?? []).map((x) => x.name).filter(Boolean)

  return (
    <>
      <PageHero title={item.title} lead={item.summary} crumbs={[{ href: href(lang), label: d.nav.home }, { href: href(lang, 'volunteer'), label: d.nav.volunteer }]}>
        <p style={{ marginTop: 16 }}>
          <span className={`chip ${open ? 'chip-open' : 'chip-closed'}`}>{open ? v.open : item.state === 'closed' ? v.closed : v.finished}</span>
        </p>
      </PageHero>
      <section className="section-tight">
        <div className="container detail-grid">
          <div>
            <div className="detail-cover tone-social"><Img media={asMedia(item.cover)} fallback="social" priority sizes="(max-width: 900px) 100vw, 800px" /></div>
            <Rich data={item.body} />
            {skills.length > 0 && (
              <>
                <h2 style={{ marginTop: 32, fontSize: '1.3rem' }}>{v.skills}</h2>
                <ul className="tags">{skills.map((k) => <li key={k}>{k}</li>)}</ul>
              </>
            )}
          </div>
          <aside className="aside-card" aria-label={v.title}>
            <dl className="facts">
              <div><dt><Icon name="calendar" size={16} /> {v.when}</dt><dd>{formatDate(lang, item.startsAt, dateTime)}<br />→ {formatDate(lang, item.endsAt, dateTime)}</dd></div>
              {item.location && <div><dt><Icon name="pin" size={16} /> {v.where}</dt><dd>{item.location}</dd></div>}
              <div><dt><Icon name="clock" size={16} /> {v.hours}</dt><dd>{v.hoursUnit(formatNumber(lang, item.hours))}</dd></div>
              <div><dt><Icon name="users" size={16} /> {v.places}</dt><dd>{v.placesUnit(formatNumber(lang, item.capacity))}</dd></div>
            </dl>
            {open && (
              <>
                <WhatsAppButton lang={lang} settings={s} text={v.applyMsg(item.title)} label={v.apply} />
                {s.contactEmail && (
                  <a className="btn btn-ghost" href={`mailto:${s.contactEmail}?subject=${encodeURIComponent(item.title)}`}><Icon name="mail" size={18} />{d.contact.email}</a>
                )}
                <p className="muted" style={{ margin: 0, fontSize: '.92rem' }}>{v.applyNote}</p>
              </>
            )}
            <ShareButton title={item.title} label={d.cta.share} done={d.cta.copied} />
          </aside>
        </div>
      </section>
    </>
  )
}
