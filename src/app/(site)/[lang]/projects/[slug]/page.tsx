import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero, ProjectCard } from '@/site/components/Blocks'
import { ShareButton } from '@/site/components/client'
import { Img } from '@/site/components/Media'
import { Rich } from '@/site/components/Rich'
import { asMedia, getProject, getProjects } from '@/site/data'
import { domainLabels, t } from '@/site/dictionary'
import { formatDate, href, isLang } from '@/site/i18n'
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

export default async function ProjectPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  const project = await getProject(lang, decodeURIComponent(slug))
  if (!project) notFound()
  const d = t(lang)
  const domain = project.domain ?? 'solidarity'
  const photos = (project.photos ?? []).map(asMedia).filter((m) => m !== null)
  const related = (await getProjects(lang, { limit: 4, where: { and: [{ id: { not_equals: project.id } }, project.domain ? { domain: { equals: project.domain } } : {}] } })).docs.slice(0, 3)

  return (
    <>
      <PageHero title={project.title} lead={project.summary} crumbs={[{ href: href(lang), label: d.nav.home }, { href: href(lang, 'projects'), label: d.nav.projects }]} />
      <section className="section-tight">
        <div className="container detail-grid">
          <div>
            <div className={`detail-cover tone-${domain}`}><Img media={asMedia(project.cover)} fallback={domain} priority sizes="(max-width: 900px) 100vw, 800px" /></div>
            <Rich data={project.body} />
            {photos.length > 0 && (
              <>
                <h2 style={{ marginTop: 40 }}>{d.projects.photos}</h2>
                <div className="gallery">{photos.map((m) => <Img key={m.id} media={m} sizes="(max-width: 760px) 50vw, 260px" />)}</div>
              </>
            )}
          </div>
          <aside className="aside-card" aria-label={d.projects.title}>
            <dl className="facts">
              {project.domain && <div><dt>{d.projects.domain}</dt><dd>{domainLabels[project.domain]?.[lang]}</dd></div>}
              {project.date && <div><dt>{d.projects.date}</dt><dd>{formatDate(lang, project.date)}</dd></div>}
              {project.location && <div><dt>{d.projects.place}</dt><dd>{project.location}</dd></div>}
              <div><dt>{d.projects.status}</dt><dd>{project.state === 'ongoing' ? d.projects.ongoing : d.projects.completed}</dd></div>
            </dl>
            <ShareButton title={project.title} label={d.cta.share} done={d.cta.copied} />
          </aside>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <h2>{d.projects.related}</h2>
            <div className="grid grid-3">{related.map((p) => <ProjectCard key={p.id} lang={lang} project={p} />)}</div>
          </div>
        </section>
      )}
    </>
  )
}
