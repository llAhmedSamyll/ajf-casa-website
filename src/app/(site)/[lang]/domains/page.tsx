import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PageHero } from '@/site/components/Blocks'
import { Icon } from '@/site/components/Icons'
import { getProjects, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { formatNumber, href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'domains', title: t(lang).domains.title, description: t(lang).domains.lead })
}

export default async function Domains({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const [s, projects] = await Promise.all([getSettings(lang), getProjects(lang, { limit: 200 })])
  const count = (key: string) => projects.docs.filter((p) => p.domain === key).length

  return (
    <>
      <PageHero title={d.domains.title} lead={d.domains.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container grid grid-2">
          {(s.domains ?? []).map((x) => (
            <article key={x.id} id={x.key} className={`domain-card tone-${x.key}`} data-reveal>
              <span className="icon-bubble"><Icon name={x.key} size={30} /></span>
              <h2 style={{ fontSize: '1.4rem' }}>{x.title}</h2>
              {x.text && <p>{x.text}</p>}
              <Link className="link-arrow" href={`${href(lang, 'projects')}?domain=${x.key}`}>
                {d.domains.see}{count(x.key) > 0 ? ` (${formatNumber(lang, count(x.key))})` : ''} <Icon name="arrow" size={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
