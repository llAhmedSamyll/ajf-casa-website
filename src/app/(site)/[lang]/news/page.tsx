import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { NewsCard, PageHero } from '@/site/components/Blocks'
import { getNews } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'news', title: t(lang).news.title, description: t(lang).news.lead })
}

export default async function NewsList({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const { docs } = await getNews(lang, { limit: 60 })
  return (
    <>
      <PageHero title={d.news.title} lead={d.news.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container">
          {docs.length ? <div className="grid grid-3">{docs.map((n) => <NewsCard key={n.id} lang={lang} item={n} />)}</div> : <p className="empty">{d.news.empty}</p>}
        </div>
      </section>
    </>
  )
}
