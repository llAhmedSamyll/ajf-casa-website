import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DetailHero, NewsCard } from '@/site/components/Blocks'
import { ShareButton } from '@/site/components/client'
import { Icon } from '@/site/components/Icons'
import { Rich } from '@/site/components/Rich'
import { asMedia, getArticle, getNews } from '@/site/data'
import { t } from '@/site/dictionary'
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
  const a = await getArticle(lang, slug)
  return a ? pageMeta(lang, { key: 'news', slug, title: a.title, description: a.summary, image: asMedia(a.cover) }) : {}
}

export default async function Article({ params }: Props) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  const a = await getArticle(lang, decodeURIComponent(slug))
  if (!a) notFound()
  const d = t(lang)
  const cover = asMedia(a.cover)
  const more = (await getNews(lang, { limit: 3, where: { id: { not_equals: a.id } } })).docs
  return (
    <article className="detail">
      <DetailHero
        title={a.title}
        lead={a.summary}
        cover={cover}
        tone="education"
        crumbs={[{ href: href(lang), label: d.nav.home }, { href: href(lang, 'news'), label: d.nav.news }]}
        chips={<span className="chip chip-light"><Icon name="calendar" size={16} />{d.news.published} <time dateTime={a.publishedAt}>{formatDate(lang, a.publishedAt)}</time></span>}
      />
      <section className="section-tight">
        <div className="container detail-narrow">
          <Rich data={a.body} />
          <div className="detail-share"><ShareButton title={a.title} label={d.cta.share} done={d.cta.copied} /></div>
        </div>
      </section>
      {more.length > 0 && (
        <section className="section section-alt" aria-labelledby="more-news">
          <div className="container">
            <div className="section-head"><div><h2 id="more-news">{d.news.more}</h2></div></div>
            <div className="grid grid-3">{more.map((n) => <NewsCard key={n.id} lang={lang} item={n} />)}</div>
          </div>
        </section>
      )}
    </article>
  )
}
