import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Counters, PageHero, SectionHead, Timeline } from '@/site/components/Blocks'
import { Img } from '@/site/components/Media'
import { Rich } from '@/site/components/Rich'
import { asMedia, getPageByKey, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { getImpactCounters } from '@/site/impact'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  const [page, s] = await Promise.all([getPageByKey(lang, 'about'), getSettings(lang)])
  return pageMeta(lang, { key: 'about', title: page?.title || t(lang).nav.about, description: s.intro, image: asMedia(page?.cover) })
}

export default async function About({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const [page, s] = await Promise.all([getPageByKey(lang, 'about'), getSettings(lang)])
  const cover = asMedia(page?.cover)
  const counters = await getImpactCounters(s, lang)

  return (
    <>
      <PageHero title={page?.title || d.nav.about} lead={s.intro} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container">
          {cover && <div className="detail-cover"><Img media={cover} priority sizes="(max-width: 1200px) 100vw, 1200px" /></div>}
          {page ? <Rich data={page.body} /> : <p className="empty">{d.about.fallback}</p>}
        </div>
      </section>
      {counters.length > 0 && (
        <section className="section-tight">
          <div className="container"><Counters lang={lang} counters={counters} /></div>
        </section>
      )}
      {(s.timeline?.length ?? 0) > 0 && (
        <section className="section section-alt" aria-labelledby="journey">
          <div className="container" style={{ maxWidth: 860 }}>
            <SectionHead id="journey" title={d.about.journey} lead={d.home.journeyLead} />
            <Timeline lang={lang} settings={s} withImages />
          </div>
        </section>
      )}
    </>
  )
}
