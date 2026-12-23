import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Where } from 'payload'

import { PageHero, ProjectCard } from '@/site/components/Blocks'
import { getProjects } from '@/site/data'
import { domainLabels, t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'projects', title: t(lang).projects.title, description: t(lang).projects.lead })
}

const DOMAINS = Object.keys(domainLabels)
const STATES = ['ongoing', 'completed'] as const

export default async function Projects({ params, searchParams }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const q = (await searchParams) ?? {}
  const domain = typeof q.domain === 'string' && DOMAINS.includes(q.domain) ? q.domain : undefined
  const state = typeof q.state === 'string' && (STATES as readonly string[]).includes(q.state) ? q.state : undefined
  const where: Where = { and: [domain ? { domain: { equals: domain } } : {}, state ? { state: { equals: state } } : {}] }
  const { docs } = await getProjects(lang, { limit: 60, where })
  const base = href(lang, 'projects')
  const link = (next: { domain?: string; state?: string }) => {
    const p = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][])
    return p.size ? `${base}?${p}` : base
  }

  return (
    <>
      <PageHero title={d.projects.title} lead={d.projects.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container">
          <div className="filter-group">
            <nav className="filters" aria-label={d.projects.domain}>
              <Link href={link({ state })} aria-current={!domain}>{d.projects.all}</Link>
              {DOMAINS.map((k) => (
                <Link key={k} href={link({ domain: k, state })} aria-current={domain === k}>{domainLabels[k][lang]}</Link>
              ))}
            </nav>
            <nav className="filters" aria-label={d.projects.status}>
              <Link href={link({ domain })} aria-current={!state}>{d.projects.all}</Link>
              {STATES.map((k) => (
                <Link key={k} href={link({ domain, state: k })} aria-current={state === k}>{d.projects[k]}</Link>
              ))}
            </nav>
          </div>
          {docs.length ? (
            <div className="grid grid-3">
              {docs.map((p, i) => <ProjectCard key={p.id} lang={lang} project={p} priority={i < 3} />)}
            </div>
          ) : (
            <p className="empty">{d.projects.empty}</p>
          )}
        </div>
      </section>
    </>
  )
}
