import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/site/components/Blocks'
import { Img } from '@/site/components/Media'
import { Rich } from '@/site/components/Rich'
import { asMedia, getPage } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120
/** Pages are rendered on first visit, then cached; any slug may exist. */
export const dynamicParams = true
export const generateStaticParams = async () => []
type Props = PageProps<{ slug: string }>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLang(lang)) return {}
  const p = await getPage(lang, slug)
  return p ? pageMeta(lang, { key: 'page', slug, title: p.title, image: asMedia(p.cover) }) : {}
}

/** Any other page written in the dashboard: /ar/page/<address> and /fr/page/<address>. */
export default async function CmsPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  const page = await getPage(lang, decodeURIComponent(slug))
  if (!page) notFound()
  const cover = asMedia(page.cover)
  return (
    <>
      <PageHero title={page.title} crumbs={[{ href: href(lang), label: t(lang).nav.home }]} />
      <section className="section-tight">
        <div className="container" style={{ maxWidth: 860 }}>
          {cover && <div className="detail-cover"><Img media={cover} priority /></div>}
          <Rich data={page.body} />
        </div>
      </section>
    </>
  )
}
