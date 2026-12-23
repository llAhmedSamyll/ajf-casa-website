import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/site/components/Blocks'
import { ShareButton } from '@/site/components/client'
import { Img } from '@/site/components/Media'
import { Rich } from '@/site/components/Rich'
import { asMedia, getArticle } from '@/site/data'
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
  return (
    <>
      <PageHero title={a.title} lead={a.summary} crumbs={[{ href: href(lang), label: d.nav.home }, { href: href(lang, 'news'), label: d.nav.news }]}>
        <p className="muted" style={{ marginTop: 12 }}>{d.news.published} <time dateTime={a.publishedAt}>{formatDate(lang, a.publishedAt)}</time></p>
      </PageHero>
      <section className="section-tight">
        <div className="container" style={{ maxWidth: 860 }}>
          {cover && <div className="detail-cover"><Img media={cover} priority sizes="(max-width: 900px) 100vw, 860px" /></div>}
          <Rich data={a.body} />
          <div style={{ marginTop: 32 }}><ShareButton title={a.title} label={d.cta.share} done={d.cta.copied} /></div>
        </div>
      </section>
    </>
  )
}
