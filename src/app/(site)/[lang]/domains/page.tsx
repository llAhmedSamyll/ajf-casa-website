import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { PageHero } from '@/site/components/Blocks'
import { Icon } from '@/site/components/Icons'
import { getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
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
  const s = await getSettings(lang)

  return (
    <>
      <PageHero title={d.domains.title} lead={d.domains.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container grid grid-2">
          {(s.domains ?? []).map((x) => (
            <article key={x.id} id={x.key} className={`domain-card tone-${x.key}`} data-reveal>
              <span className="icon-bubble"><Icon name={x.key} size={30} /></span>
              {/* The whole card opens the projects of this field; the title is its link. */}
              <h2 className="domain-title"><Link href={`${href(lang, 'projects')}?domain=${x.key}`}>{x.title}</Link></h2>
              {x.text && <p>{x.text}</p>}
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
