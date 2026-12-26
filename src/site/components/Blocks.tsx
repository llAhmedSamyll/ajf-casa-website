import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import type { News, Opportunity, Partner, Project, SiteSetting } from '../../payload-types.ts'
import { asMedia, whatsappLink } from '../data.ts'
import { domainLabels, t } from '../dictionary.ts'
import { formatDate, formatNumber, href, whenParts, type Lang } from '../i18n.ts'
import type { ImpactCounter } from '../impact.ts'
import { orderJourney } from '../journey.ts'
import { mapLink } from '../location.ts'
import { safeLinkHref } from '../../lib/safeUrl.ts'
import { CountUp, ShareButton } from './client.tsx'
import { Icon, PlatformIcon, platforms } from './Icons.tsx'
import { Img } from './Media.tsx'
import { socialLinks } from './Shell.tsx'

export function SectionHead({ eyebrow, title, lead, action, id }: { eyebrow?: string; title: string; lead?: string | null; action?: ReactNode; id?: string }) {
  return (
    <div className="section-head" data-reveal>
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 id={id}>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
      {action}
    </div>
  )
}

export function MoreLink({ to, label }: { to: string; label: string }) {
  return (
    <Link href={to} className="link-arrow">
      {label} <Icon name="arrow" size={18} />
    </Link>
  )
}

export function PageHero({ title, lead, crumbs, children }: { title: string; lead?: string | null; crumbs?: { href: string; label: string }[]; children?: ReactNode }) {
  return (
    <section className="page-hero">
      <div className="container">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              {crumbs.map((c) => <li key={c.href}><Link href={c.href}>{c.label}</Link></li>)}
            </ol>
          </nav>
        )}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
        {children}
      </div>
    </section>
  )
}

/** Day, time and "Moroccan time" in one short line. */
export function When({ lang, start, end }: { lang: Lang; start: string; end?: string | null }) {
  const w = whenParts(lang, start, end)
  return <span className="when"><time dateTime={start}>{w.day}{lang === 'ar' ? '،' : ','} <bdi dir="ltr">{w.hours}</bdi></time> <small>{t(lang).volunteer.tzNote}</small></span>
}

type Trip = { departure?: string | null; return?: string | null; overnight?: string | null; costs?: string | null } | null | undefined

/** Practical details of a caravan: only what the team has filled in. Nothing filled in, nothing shown. */
export function TripDetails({ lang, trip }: { lang: Lang; trip: Trip }) {
  const v = t(lang).volunteer
  const rows = ([['departure', 'send'], ['return', 'undo'], ['overnight', 'moon'], ['costs', 'money']] as const).filter(([k]) => trip?.[k]?.trim())
  if (!rows.length) return null
  return (
    <section className="trip" aria-labelledby="trip-title">
      <h2 id="trip-title" className="detail-h2">{v.trip}</h2>
      <dl>{rows.map(([k, icon]) => <div key={k}><Icon name={icon} size={18} /><dt>{v[k]}</dt><dd>{trip![k]}</dd></div>)}</dl>
    </section>
  )
}

/** Where "volunteer" leads from an ongoing project: its own mission when one is linked and public, else all missions. */
export function joinHref(lang: Lang, project: Project) {
  const o = project.opportunity && typeof project.opportunity === 'object' ? project.opportunity : null
  return href(lang, 'volunteer', o?.published && o.slug ? o.slug : undefined)
}

export function ProjectCard({ lang, project, priority }: { lang: Lang; project: Project; priority?: boolean }) {
  const d = t(lang)
  const domain = project.domain ?? 'solidarity'
  const ongoing = project.state === 'ongoing'
  return (
    <article className={`card tone-${domain}`}>
      <div className="card-media">
        <Img media={asMedia(project.cover)} fallback={domain} priority={priority} />
        {project.domain && <span className="chip chip-tone">{domainLabels[project.domain]?.[lang]}</span>}
      </div>
      <div className="card-body">
        <ul className="meta">
          {project.date && <li><Icon name="calendar" /><time dateTime={project.date}>{formatDate(lang, project.date)}</time></li>}
          {project.location && <li><Icon name="pin" />{project.location}</li>}
        </ul>
        <h3><Link className="card-link" href={href(lang, 'projects', project.slug ?? '')}>{project.title}</Link></h3>
        {project.summary && <p>{project.summary}</p>}
        {project.results && <p className="card-results"><Icon name="chart" size={16} /><span><span className="sr-only">{d.projects.results}: </span>{project.results}</span></p>}
        <div className="card-foot">
          <span className={`chip ${ongoing ? 'chip-ongoing' : 'chip-done'}`}>{ongoing ? d.projects.ongoing : d.projects.completed}</span>
          {ongoing && <Link className="btn btn-primary btn-sm card-join" href={joinHref(lang, project)}><Icon name="hand" size={16} />{d.projects.join}</Link>}
        </div>
      </div>
    </article>
  )
}

/** Places: a bar with the percentage filled, then needed / accepted / left as three plain numbers. */
export function FillBar({ lang, accepted, capacity }: { lang: Lang; accepted: number; capacity: number }) {
  const v = t(lang).volunteer
  const cap = Math.max(1, capacity)
  const pct = Math.min(100, Math.round((accepted / cap) * 100))
  const left = Math.max(0, cap - accepted)
  return (
    <div className={`fill ${left === 0 ? 'fill-full' : ''}`}>
      <div className="fill-head">
        <span>{left === 0 ? v.full : v.fillLabel}</span>
        <strong className="fill-pct">{formatNumber(lang, pct)}%</strong>
      </div>
      <div className="fill-bar" role="progressbar" aria-label={v.fillLabel} aria-valuemin={0} aria-valuemax={cap} aria-valuenow={Math.min(accepted, cap)} aria-valuetext={`${pct}%`}>
        <span style={{ inlineSize: `${pct}%` }} />
      </div>
      <dl className="fill-nums">
        <div><dt>{v.needed}</dt><dd>{formatNumber(lang, cap)}</dd></div>
        <div><dt>{v.accepted}</dt><dd>{formatNumber(lang, accepted)}</dd></div>
        <div className="is-left"><dt>{v.left}</dt><dd>{formatNumber(lang, left)}</dd></div>
      </dl>
    </div>
  )
}

export function OpportunityCard({ lang, item, accepted = 0 }: { lang: Lang; item: Opportunity; accepted?: number }) {
  const d = t(lang)
  const v = d.volunteer
  const stateLabel = item.state === 'open' ? v.open : item.state === 'closed' ? v.closed : v.finished
  const domain = item.domain ?? 'social'
  const link = href(lang, 'volunteer', item.slug ?? '')
  const when = whenParts(lang, item.startsAt, item.endsAt)
  return (
    <article className={`card opp-card tone-${domain}`}>
      <div className="card-media">
        <Img media={asMedia(item.cover)} fallback={domain} />
        <span className={`chip ${item.state === 'open' ? 'chip-open' : 'chip-closed'}`}>{stateLabel}</span>
        <ShareButton title={item.title} label={d.cta.share} done={d.cta.copied} path={link} iconOnly />
        {item.startsAt && (
          <span className="date-badge" aria-hidden="true">
            <strong>{formatDate(lang, item.startsAt, { day: 'numeric' })}</strong>
            <span>{formatDate(lang, item.startsAt, { month: 'short' })}</span>
          </span>
        )}
      </div>
      <div className="card-body">
        <div className="opp-chips">
          {item.domain && <span className="chip chip-tone">{domainLabels[item.domain]?.[lang]}</span>}
          {item.location && <span className="chip chip-plain"><Icon name="pin" size={15} />{item.location}</span>}
        </div>
        <h3><Link className="card-link" href={link}>{item.title}</Link></h3>
        <ul className="opp-rows">
          <li><Icon name="calendar" size={18} /><time dateTime={item.startsAt}>{when.day}</time></li>
          <li><Icon name="clock" size={18} /><span className="when"><bdi dir="ltr">{when.hours}</bdi> <small>{v.tzNote}</small></span></li>
          <li><Icon name="check" size={18} /><span>{v.hoursUnit(formatNumber(lang, item.hours))}</span></li>
        </ul>
        <FillBar lang={lang} accepted={accepted} capacity={item.capacity} />
      </div>
    </article>
  )
}

export function NewsCard({ lang, item }: { lang: Lang; item: News }) {
  return (
    <article className="card">
      <div className="card-media"><Img media={asMedia(item.cover)} fallback="education" /></div>
      <div className="card-body">
        <ul className="meta"><li><Icon name="calendar" /><time dateTime={item.publishedAt}>{formatDate(lang, item.publishedAt)}</time></li></ul>
        <h3><Link className="card-link" href={href(lang, 'news', item.slug ?? '')}>{item.title}</Link></h3>
        {item.summary && <p>{item.summary}</p>}
      </div>
    </article>
  )
}

export function Counters({ lang, counters }: { lang: Lang; counters: ImpactCounter[] }) {
  if (!counters.length) return null
  const locale = lang === 'ar' ? 'ar-MA' : 'fr-MA'
  // One line for all the numbers: each source named once, with the latest update.
  const sources = [...new Set(counters.map((c) => c.source.trim()).filter(Boolean))].join(lang === 'ar' ? '، ' : ', ')
  const updated = counters.map((c) => c.updatedOn).sort().at(-1)
  return (
    <>
      <ul className="stats" role="list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {counters.map((c) => (
          <li className="stat" key={c.id} data-reveal>
            <span className="stat-value"><CountUp value={c.value} locale={locale} /></span>
            <span className="stat-label">{c.label}</span>
          </li>
        ))}
      </ul>
      <p className="sources">{t(lang).home.impactNote(sources, formatDate(lang, updated, { month: 'long', year: 'numeric' }))}</p>
    </>
  )
}

/**
 * The journey, ordered by the dates typed in each entry (see journey.ts): new or edited entries
 * take their place automatically, and current / upcoming ones get a small label.
 */
export function Timeline({ lang, settings, limit, withImages }: { lang: Lang; settings: SiteSetting; limit?: number; withImages?: boolean }) {
  const shown = orderJourney(settings.timeline, { limit })
  if (!shown.length) return null
  const labels = t(lang).journey
  return (
    <ol className={`timeline${shown.length === 1 ? ' timeline-single' : ''}`}>
      {shown.map(({ item, state }) => {
        const image = withImages ? asMedia(item.image) : null
        const badge = state === 'current' ? labels.current : state === 'upcoming' ? labels.upcoming : null
        return (
          <li key={item.id} data-reveal data-state={state}>
            <div className="timeline-card">
              <span className="timeline-period">
                {item.period}
                {badge && <span className={`timeline-badge is-${state}`}>{badge}</span>}
              </span>
              <span className="timeline-text">{item.text}</span>
              {image && <Img media={image} sizes="(max-width: 760px) 100vw, 600px" />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

const handleOf = (url: string) => {
  try {
    const u = new URL(url)
    const part = u.pathname.split('/').filter(Boolean)[0]
    return part ? (part.startsWith('@') ? part : `@${part}`) : u.hostname
  } catch {
    return url
  }
}

export function SocialHub({ lang, settings }: { lang: Lang; settings: SiteSetting }) {
  const links = socialLinks(settings)
  if (!links.length) return null
  return (
    <ul className="social-grid" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {links.map((s) => (
        <li key={s.platform} data-reveal>
          <a className="social-card" href={s.url} target="_blank" rel="noopener noreferrer" style={{ ['--brand' as string]: platforms[s.platform].hex }}>
            <span className="social-logo"><PlatformIcon platform={s.platform} size={26} /></span>
            <span>
              <strong>{s.platform === 'whatsapp' ? t(lang).home.write : t(lang).home.follow(platforms[s.platform].name)}</strong>
              <span dir="ltr">{s.platform === 'whatsapp' ? (settings.contactPhone ?? '') : handleOf(s.url)}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** "Open in maps" link for the association (pin from location.ts, else the headquarters address). */
export function MapLink({ lang, settings, className = 'link-arrow' }: { lang: Lang; settings: SiteSetting; className?: string }) {
  const url = mapLink(settings.headquarters)
  if (!url) return null
  const m = t(lang).location
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      <Icon name="pin" size={18} />
      <span>{m.open}</span>
      <Icon name="external" size={16} />
      <span className="sr-only"> ({m.newTab})</span>
    </a>
  )
}

/** Under the FAQ: where the association is, with the maps link. Hidden when nothing is known. */
export function FaqLocation({ lang, settings }: { lang: Lang; settings: SiteSetting }) {
  if (!mapLink(settings.headquarters)) return null
  const m = t(lang).location
  return (
    <div className="faq-location" data-reveal>
      <span className="icon-bubble tone-health"><Icon name="pin" size={22} /></span>
      <div>
        <strong>{m.where}</strong>
        <p>{settings.headquarters?.trim() || m.fallback}</p>
        <MapLink lang={lang} settings={settings} />
      </div>
    </div>
  )
}

export function Faq({ settings }: { settings: SiteSetting }) {
  const items = settings.faq ?? []
  if (!items.length) return null
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.id} data-reveal>
          <summary>{f.question}</summary>
          <p>{f.answer}</p>
        </details>
      ))}
    </div>
  )
}

export function WhatsAppButton({ lang, settings, text, label, className = 'btn btn-primary' }: { lang: Lang; settings: SiteSetting; text?: string; label?: string; className?: string }) {
  const link = whatsappLink(settings.contactPhone, text)
  if (!link) return null
  return (
    <a className={className} href={link} target="_blank" rel="noopener noreferrer">
      <PlatformIcon platform="whatsapp" size={20} />
      <span>{label ?? t(lang).cta.whatsapp}</span>
    </a>
  )
}

export function PartnerGrid({ lang, partners }: { lang: Lang; partners: Partner[] }) {
  return (
    <ul className="grid grid-4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {partners.map((p) => {
        const logo = p.logoAllowed ? asMedia(p.logo) : null
        const inner = (
          <>
            {logo ? <Img media={logo} alt={p.name} sizes="240px" whole /> : <Icon name="building" size={26} />}
            <strong>{p.name}</strong>
          </>
        )
        const site = safeLinkHref(p.url)
        return (
          <li key={p.id} data-reveal>
            {site && /^https?:/i.test(site) ? (
              <a className="partner-card" href={site} target="_blank" rel="noopener noreferrer" title={t(lang).partners.visit}>{inner}</a>
            ) : (
              <div className="partner-card">{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Frame ratio for a cover photo: its own shape, kept between 4:5 and 3:2 so the crop stays mild. */
function frameRatio(m: { width?: number | null; height?: number | null }) {
  const r = m.width && m.height ? m.width / m.height : 4 / 3
  return Math.min(1.5, Math.max(0.8, r)).toFixed(3)
}

/**
 * Header of a project, news or volunteer page: the cover photo shown beside the title on a dark band
 * made from the same photo (blurred). The photo is never squeezed into a fixed wide frame, so tall
 * phone photos keep the people in view. Without a photo the band keeps the domain colour.
 */
export function DetailHero({ title, lead, crumbs, chips, cover, tone = 'solidarity', children }: {
  title: string; lead?: string | null; crumbs: { href: string; label: string }[]
  chips?: ReactNode; cover?: ReturnType<typeof asMedia>; tone?: string; children?: ReactNode
}) {
  const backdrop = cover?.sizes?.card?.url ?? cover?.url
  return (
    <header className={`dh tone-${tone} ${cover ? 'dh-has-cover' : 'dh-no-cover'}`}>
      <div className="dh-backdrop" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {backdrop ? <img src={backdrop} alt="" /> : <Icon name={tone} size={420} />}
      </div>
      <div className="container dh-grid">
        <div className="dh-text">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">{crumbs.map((c) => <li key={c.href}><Link href={c.href}>{c.label}</Link></li>)}</ol>
          </nav>
          {chips && <div className="dh-chips">{chips}</div>}
          <h1>{title}</h1>
          {lead && <p className="dh-lead">{lead}</p>}
          {children}
        </div>
        {cover && (
          <figure className="dh-media" style={{ '--ar': frameRatio(cover) } as CSSProperties}>
            <Img media={cover} priority sizes="(max-width: 900px) 100vw, 600px" />
          </figure>
        )}
      </div>
    </header>
  )
}

/** Key facts under a detail header (date, place, status...), with an optional action at the end. */
export function FactsBar({ items, action, label }: { items: { icon: string; label: string; value: ReactNode }[]; action?: ReactNode; label: string }) {
  if (!items.length && !action) return null
  return (
    <div className="container">
      <section className="facts-bar" aria-label={label}>
        <dl>
          {items.map((f) => (
            <div key={f.label}>
              <span className="facts-icon" aria-hidden="true"><Icon name={f.icon} size={20} /></span>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        {action && <div className="facts-action">{action}</div>}
      </section>
    </div>
  )
}
