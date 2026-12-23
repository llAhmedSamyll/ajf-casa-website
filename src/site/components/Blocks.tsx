import Link from 'next/link'
import type { ReactNode } from 'react'

import type { News, Opportunity, Partner, Project, SiteSetting } from '../../payload-types.ts'
import { asMedia, whatsappLink } from '../data.ts'
import { domainLabels, t } from '../dictionary.ts'
import { formatDate, formatNumber, href, type Lang } from '../i18n.ts'
import { CountUp } from './client.tsx'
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

export function ProjectCard({ lang, project, priority }: { lang: Lang; project: Project; priority?: boolean }) {
  const d = t(lang)
  const domain = project.domain ?? 'solidarity'
  return (
    <article className={`card tone-${domain}`}>
      <div className="card-media">
        <Img media={asMedia(project.cover)} fallback={domain} priority={priority} />
        {project.domain && <span className="chip chip-tone">{domainLabels[project.domain]?.[lang]}</span>}
      </div>
      <div className="card-body">
        <ul className="meta">
          {project.date && <li><Icon name="calendar" />{formatDate(lang, project.date, { month: 'long', year: 'numeric' })}</li>}
          {project.location && <li><Icon name="pin" />{project.location}</li>}
        </ul>
        <h3><Link className="card-link" href={href(lang, 'projects', project.slug ?? '')}>{project.title}</Link></h3>
        {project.summary && <p>{project.summary}</p>}
        {project.state === 'ongoing' && <span className="chip chip-ongoing" style={{ alignSelf: 'start' }}>{d.projects.ongoing}</span>}
      </div>
    </article>
  )
}

export function OpportunityCard({ lang, item }: { lang: Lang; item: Opportunity }) {
  const d = t(lang).volunteer
  const start = item.startsAt ? new Date(item.startsAt) : null
  const stateLabel = item.state === 'open' ? d.open : item.state === 'closed' ? d.closed : d.finished
  return (
    <article className="card opp-card tone-solidarity">
      <div className="card-media">
        <Img media={asMedia(item.cover)} fallback="social" />
        <span className={`chip ${item.state === 'open' ? 'chip-open' : 'chip-closed'}`}>{stateLabel}</span>
        {start && (
          <span className="date-badge" aria-hidden="true">
            <strong>{formatDate(lang, item.startsAt, { day: 'numeric' })}</strong>
            <span>{formatDate(lang, item.startsAt, { month: 'short' })}</span>
          </span>
        )}
      </div>
      <div className="card-body">
        <h3><Link className="card-link" href={href(lang, 'volunteer', item.slug ?? '')}>{item.title}</Link></h3>
        {item.summary && <p>{item.summary}</p>}
        <ul className="opp-facts">
          <li><Icon name="calendar" size={18} /><strong>{formatDate(lang, item.startsAt, { day: 'numeric', month: 'long', year: 'numeric' })}</strong></li>
          {item.location && <li><Icon name="pin" size={18} /><strong>{item.location}</strong></li>}
          <li><Icon name="clock" size={18} /><strong>{d.hoursUnit(formatNumber(lang, item.hours))}</strong></li>
          <li><Icon name="users" size={18} /><strong>{d.placesUnit(formatNumber(lang, item.capacity))}</strong></li>
        </ul>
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

export function Counters({ lang, settings }: { lang: Lang; settings: SiteSetting }) {
  const counters = (settings.counters ?? []).filter((c) => c.label)
  if (!counters.length) return null
  const locale = lang === 'ar' ? 'ar-MA' : 'fr-MA'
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
      <details className="sources">
        <summary>{t(lang).home.impactNote}</summary>
        <ul>
          {counters.map((c) => (
            <li key={c.id}>{c.label}: {c.source} · {formatDate(lang, c.updatedOn)}</li>
          ))}
        </ul>
      </details>
    </>
  )
}

export function Timeline({ settings, limit, withImages }: { settings: SiteSetting; limit?: number; withImages?: boolean }) {
  const items = settings.timeline ?? []
  const shown = limit ? items.slice(-limit) : items
  if (!shown.length) return null
  return (
    <ol className="timeline">
      {shown.map((item) => {
        const image = withImages ? asMedia(item.image) : null
        return (
          <li key={item.id} data-reveal>
            <div className="timeline-card">
              <span className="timeline-period">{item.period}</span>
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
              <strong>{platforms[s.platform].name}</strong>
              <span dir="ltr">{s.platform === 'whatsapp' ? (settings.contactPhone ?? '') : handleOf(s.url)}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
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
            {logo && <Img media={logo} alt={p.name} sizes="240px" />}
            <strong>{p.name}</strong>
          </>
        )
        return (
          <li key={p.id} data-reveal>
            {p.url ? (
              <a className="partner-card" href={p.url} target="_blank" rel="noopener noreferrer" title={t(lang).partners.visit}>{inner}</a>
            ) : (
              <div className="partner-card">{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
