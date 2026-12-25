import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Where } from 'payload'

import { HelpTip } from '@/components/HelpTip'
import { DetailHero, FactsBar, joinHref, ProjectCard, TripDetails } from '@/site/components/Blocks'
import { ShareButton } from '@/site/components/client'
import { Gallery } from '@/site/components/Gallery'
import { Icon } from '@/site/components/Icons'
import { Rich } from '@/site/components/Rich'
import { asMedia, getOpportunities, getProject, getProjects } from '@/site/data'
import { domainLabels, t } from '@/site/dictionary'
import { dirOf, formatDate, formatNumber, href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120
/** Pages are rendered on first visit, then cached; any slug may exist. */
export const dynamicParams = true
export const generateStaticParams = async () => []
type Props = PageProps<{ slug: string }>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLang(lang)) return {}
  const p = await getProject(lang, slug)
  return p ? pageMeta(lang, { key: 'projects', slug, title: p.title, description: p.summary, image: asMedia(p.cover) }) : {}
}

const hasText = (body: unknown) => Boolean((body as { root?: { children?: unknown[] } } | null)?.root?.children?.length)

export default async function ProjectPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  const project = await getProject(lang, decodeURIComponent(slug))
  if (!project) notFound()
  const d = t(lang)
  const domain = project.domain ?? 'solidarity'
  const cover = asMedia(project.cover)
  const photos = (project.photos ?? []).map(asMedia).filter((m) => m !== null && m.id !== cover?.id) as NonNullable<ReturnType<typeof asMedia>>[]

  const sameDomain: Where = project.domain ? { domain: { equals: project.domain } } : {}
  const [related, others, next] = await Promise.all([
    getProjects(lang, { limit: 3, where: { and: [{ id: { not_equals: project.id } }, sameDomain] } }),
    getProjects(lang, { limit: 6, where: { id: { not_equals: project.id } } }),
    getOpportunities(lang, { limit: 1, where: { and: [{ state: { equals: 'open' } }, { endsAt: { greater_than: new Date().toISOString() } }] } }),
  ])
  // Same domain first, then the most recent others, so the section is never a lone card.
  const relatedDocs = [...related.docs, ...others.docs.filter((o) => !related.docs.some((r) => r.id === o.id))].slice(0, 3)
  // An ongoing project shows its own linked mission; otherwise the next open one.
  const linked = project.state === 'ongoing' && project.opportunity && typeof project.opportunity === 'object' && project.opportunity.published && project.opportunity.title ? project.opportunity : null
  const upcoming = linked ?? next.docs[0]
  const ongoing = project.state === 'ongoing'
  const hasTrip = Object.values({ ...project.trip }).some((x) => typeof x === 'string' && x.trim())
  const hasMain = hasText(project.body) || photos.length > 0 || hasTrip

  const facts = [
    project.domain && { icon: domain, label: d.projects.domain, value: domainLabels[project.domain]?.[lang] },
    project.date && { icon: 'calendar', label: d.projects.date, value: <time dateTime={project.date}>{formatDate(lang, project.date)}</time> },
    project.location && { icon: 'pin', label: d.projects.place, value: project.location },
    project.results && { icon: 'chart', label: d.projects.results, value: project.results },
    { icon: ongoing ? 'clock' : 'check', label: d.projects.status, value: ongoing ? d.projects.ongoing : d.projects.completed },
  ].filter(Boolean) as { icon: string; label: string; value: React.ReactNode }[]

  return (
    <article className={`detail tone-${domain}`}>
      <DetailHero
        title={project.title}
        lead={project.summary}
        cover={cover}
        tone={domain}
        crumbs={[{ href: href(lang), label: d.nav.home }, { href: href(lang, 'projects'), label: d.nav.projects }]}
        chips={
          <>
            {project.domain && <span className="chip chip-tone">{domainLabels[project.domain]?.[lang]}</span>}
            <span className={`chip ${ongoing ? 'chip-ongoing' : 'chip-done'}`}>{ongoing ? d.projects.ongoing : d.projects.completed}</span>
          </>
        }
      />
      <FactsBar label={d.projects.title} items={facts} action={<ShareButton title={project.title} label={d.cta.share} done={d.cta.copied} />} />

      <section className="section-tight">
        <div className={`container detail-layout ${hasMain ? '' : 'detail-solo'}`}>
          {hasMain && <div className="detail-main">
            <TripDetails lang={lang} trip={project.trip} />
            {hasText(project.body) && (
              <section aria-labelledby="about-project">
                <h2 id="about-project" className="detail-h2">{d.projects.about}</h2>
                <Rich data={project.body} />
              </section>
            )}
            {photos.length > 0 && (
              <section aria-labelledby="project-photos" className="detail-gallery">
                <div className="detail-h2-row">
                  <h2 id="project-photos" className="detail-h2">{d.projects.gallery}</h2>
                  <span className="muted">{d.projects.photoCount(formatNumber(lang, photos.length))}</span>
                </div>
                <Gallery
                  dir={dirOf(lang)}
                  photos={photos.map(({ id, url, alt, width, height, focalX, focalY, sizes }) => ({ id, url, alt, width, height, focalX, focalY, sizes }))}
                  labels={{ open: d.gallery.open('{n}'), prev: d.gallery.prev, next: d.gallery.next, close: d.gallery.close, of: d.gallery.of('{a}', '{b}'), more: d.gallery.more('{n}') }}
                />
              </section>
            )}
          </div>}

          <aside className="detail-aside">
            <div className="join-card">
              <div className="join-info">
              <span className="join-icon" aria-hidden="true"><Icon name="hand" size={26} /></span>
              <h2>{d.projects.joinTitle} <HelpTip label={d.volunteer.what}>{d.projects.joinText}</HelpTip></h2>
              {upcoming && (
                <Link className="join-next" href={href(lang, 'volunteer', upcoming.slug ?? '')}>
                  <span className="join-date" aria-hidden="true">
                    <strong>{formatDate(lang, upcoming.startsAt, { day: 'numeric' })}</strong>
                    <span>{formatDate(lang, upcoming.startsAt, { month: 'short' })}</span>
                  </span>
                  <span>
                    <small>{d.projects.nextActivity}</small>
                    <strong>{upcoming.title}</strong>
                  </span>
                </Link>
              )}
              </div>
              <div className="join-actions">
                <Link className="btn btn-primary" href={ongoing ? joinHref(lang, project) : href(lang, 'volunteer')}>{ongoing ? d.projects.join : d.cta.volunteer}</Link>
                <Link className="btn btn-ghost" href={href(lang, 'donate')}><Icon name="heart" size={18} />{d.cta.donate}</Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {relatedDocs.length > 0 && (
        <section className="section section-alt" aria-labelledby="related-projects">
          <div className="container">
            <div className="section-head">
              <div><h2 id="related-projects">{d.projects.related}</h2></div>
              <Link href={href(lang, 'projects')} className="link-arrow">{d.projects.seeAll} <Icon name="arrow" size={18} /></Link>
            </div>
            <div className="grid grid-3">{relatedDocs.map((p) => <ProjectCard key={p.id} lang={lang} project={p} />)}</div>
          </div>
        </section>
      )}
    </article>
  )
}
