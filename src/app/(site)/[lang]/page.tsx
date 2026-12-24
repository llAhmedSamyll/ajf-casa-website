import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Counters, Faq, FaqLocation, MoreLink, NewsCard, OpportunityCard, PartnerGrid, ProjectCard, SectionHead, SocialHub, Timeline } from '@/site/components/Blocks'
import { Icon } from '@/site/components/Icons'
import { HeroCarousel, type Slide } from '@/site/components/HeroCarousel'
import { VideoFeature } from '@/site/components/VideoFeature'
import { socialLinks } from '@/site/components/Shell'
import { asMedia, getAcceptedCounts, getNews, getOpportunities, getPartners, getProjects, getSettings, payloadClient } from '@/site/data'
import { getPublicDonation } from '@/lib/donation'
import { t } from '@/site/dictionary'
import { dirOf, href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  const s = await getSettings(lang)
  return pageMeta(lang, { description: s.intro, image: asMedia(s.heroImage) })
}

const siteUrl = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

export default async function Home({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const [s, projects, opps, news, partners, donation] = await Promise.all([
    getSettings(lang),
    getProjects(lang, { limit: 6 }),
    getOpportunities(lang, { limit: 3, where: { state: { equals: 'open' } } }),
    getNews(lang, { limit: 3 }),
    getPartners(lang),
    payloadClient().then((p) => getPublicDonation(p, lang)),
  ])
  const latest = projects.docs.slice(0, 3)
  const counts = await getAcceptedCounts(opps.docs.map((o) => o.id))
  const video = s.video?.show && s.video.url ? s.video : null
  const videoProject = video?.project && typeof video.project === 'object' ? video.project : null
  // Carousel: the photos chosen in Site settings; otherwise the share image and the latest project covers.
  const chosen: Slide[] = (s.heroSlides ?? []).flatMap((row, i) => {
    const media = asMedia(row.image)
    if (!media?.url) return []
    const project = row.project && typeof row.project === 'object' ? row.project : null
    return [{ id: row.id ?? `s${i}`, media, caption: row.caption ?? project?.title ?? null, href: project?.slug ? href(lang, 'projects', project.slug) : null }]
  })
  const fallback: Slide[] = [
    ...(asMedia(s.heroImage)?.url ? [{ id: 'hero', media: asMedia(s.heroImage)!, caption: null, href: null }] : []),
    ...projects.docs.flatMap((p) => {
      const media = asMedia(p.cover)
      return media?.url ? [{ id: `p${p.id}`, media, caption: p.title, href: href(lang, 'projects', p.slug ?? '') }] : []
    }),
  ]
  const slides = (chosen.length ? chosen : fallback).slice(0, 8)
  const name = s.siteName || (lang === 'ar' ? 'جمعية شباب المستقبل' : 'Association Jeunesse de Futur')

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name,
    alternateName: ['AJF CASA', lang === 'ar' ? 'Association Jeunesse de Futur' : 'جمعية شباب المستقبل'],
    url: `${siteUrl}${href(lang)}`,
    logo: `${siteUrl}/brand/mark.png`,
    slogan: s.slogan ?? undefined,
    description: s.intro ?? undefined,
    email: s.contactEmail ?? undefined,
    address: { '@type': 'PostalAddress', addressLocality: 'Casablanca', addressCountry: 'MA' },
    sameAs: socialLinks(s).filter((l) => l.platform !== 'whatsapp').map((l) => l.url),
  }

  return (
    <>
      <div className="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <section className={`hero ${slides.length ? 'hero-photo' : 'hero-plain'}`} aria-labelledby="hero-title">
        {slides.length > 0 ? (
          <HeroCarousel
            dir={dirOf(lang)}
            slides={slides.map((x) => ({ ...x, media: { url: x.media.url, alt: x.media.alt, width: x.media.width, height: x.media.height, focalX: x.media.focalX, focalY: x.media.focalY, sizes: x.media.sizes } }))}
            labels={{ ...d.carousel, goTo: d.carousel.goTo('{n}'), of: d.carousel.of('{a}', '{b}') }}
          />
        ) : (
          <div className="hero-plain-art" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.webp" alt="" width={480} height={352} />
          </div>
        )}
        <div className="container hero-content">
          <div className="hero-copy">
            <h1 id="hero-title">{name}</h1>
            {s.slogan && <p className="hero-slogan">{s.slogan}</p>}
            {s.intro && <p className="hero-intro">{s.intro}</p>}
            <div className="hero-actions">
              <Link href={href(lang, 'volunteer')} className="btn btn-primary btn-lg">{d.cta.volunteer}</Link>
              <Link href={href(lang, 'donate')} className="btn btn-accent btn-lg"><Icon name="heart" size={20} />{d.cta.donate}</Link>
              <Link href={href(lang, 'projects')} className="btn btn-glass btn-lg">{d.cta.projects}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="paths" aria-labelledby="paths-title">
        <h2 id="paths-title" className="sr-only">{d.paths.title}</h2>
        <div className="container grid grid-3">
          {([
            ['volunteer', 'hand', 'tone-environment', d.paths.volunteer],
            ['donate', 'box', 'tone-solidarity', d.paths.donate],
            ['projects', 'heart', 'tone-health', d.paths.projects],
          ] as const).map(([key, icon, tone, copy]) => (
            <Link key={key} href={href(lang, key)} className={`path-card ${tone}`} data-reveal>
              <span className="icon-bubble"><Icon name={icon} size={28} /></span>
              <span><h3>{copy.title}</h3><p>{copy.text}</p></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Authorised campaign running: the bank details button. This page is cached for two minutes, so it
          carries no bank data itself: the button opens the same popup on the donate page, which is never cached
          (law 18.18: details disappear the day the campaign ends). */}
      {donation && (
        <section className="home-campaign" aria-labelledby="campaign-title">
          <div className="container">
            <div className="home-campaign-card" data-reveal>
              <span className="icon-bubble tone-solidarity"><Icon name="heart" size={26} /></span>
              <div className="home-campaign-text">
                <h2 id="campaign-title">{d.donate.homeTitle}</h2>
                <p>{d.donate.homeText}</p>
              </div>
              <div className="home-campaign-actions">
                <Link href={`${href(lang, 'donate')}#bank`} className="btn btn-primary btn-lg bank-open"><Icon name="card" size={22} /><span>{d.donate.showDetails}</span></Link>
                <Link href={href(lang, 'donate')} className="link-arrow">{d.donate.moreWays} <Icon name="arrow" size={16} /></Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {video && (
        <section className="section video-section" aria-labelledby="video-title">
          <div className="container">
            <SectionHead id="video-title" eyebrow={d.video.eyebrow} title={d.video.title} />
            <div className="video-stage" data-reveal>
              <VideoFeature url={video.url!} poster={asMedia(video.poster) ?? asMedia(videoProject?.cover)} title={video.title || videoProject?.title || d.video.title} duration={video.duration} playLabel={d.video.play} />
            </div>
            {(video.title || videoProject?.title || video.text) && (
              <div className="video-caption" data-reveal>
                {(video.title || videoProject?.title) && <h3>{video.title || videoProject?.title}</h3>}
                {video.text && <p>{video.text}</p>}
              </div>
            )}
            {videoProject?.slug && <div className="section-foot"><MoreLink to={href(lang, 'projects', videoProject.slug)} label={d.video.project} /></div>}
          </div>
        </section>
      )}

      {(s.domains?.length ?? 0) > 0 && (
        <section className="section" aria-labelledby="domains-title">
          <div className="container">
            <SectionHead id="domains-title" eyebrow={d.nav.domains} title={d.home.domains} lead={d.home.domainsLead} />
            <div className="grid grid-5">
              {s.domains!.map((x) => (
                <Link key={x.id} href={`${href(lang, 'projects')}?domain=${x.key}`} className={`domain-card tone-${x.key}`} data-reveal>
                  <span className="icon-bubble"><Icon name={x.key} size={28} /></span>
                  <h3>{x.title}</h3>
                  <span className="link-arrow">{d.domains.see} <Icon name="arrow" size={16} /></span>
                </Link>
              ))}
            </div>
            <div className="section-foot"><MoreLink to={href(lang, 'domains')} label={d.cta.all} /></div>
          </div>
        </section>
      )}

      {(s.counters?.length ?? 0) > 0 && (
        <section className="section section-alt" aria-labelledby="impact-title">
          <div className="container">
            <SectionHead id="impact-title" title={d.home.impact} />
            <Counters lang={lang} settings={s} />
          </div>
        </section>
      )}

      {opps.docs.length > 0 && (
        <section className="section" aria-labelledby="opps-title">
          <div className="container">
            <SectionHead id="opps-title" eyebrow={d.nav.volunteer} title={d.home.opportunities} lead={d.home.opportunitiesLead} />
            <div className="grid grid-3">
              {opps.docs.map((o) => <div key={o.id} data-reveal><OpportunityCard lang={lang} item={o} accepted={counts[o.id]} /></div>)}
            </div>
            <div className="section-foot"><MoreLink to={href(lang, 'volunteer')} label={d.cta.all} /></div>
          </div>
        </section>
      )}

      {latest.length > 0 && (
        <section className="section section-alt" aria-labelledby="projects-title">
          <div className="container">
            <SectionHead id="projects-title" eyebrow={d.nav.projects} title={d.home.projects} />
            <div className="grid grid-3">
              {latest.map((p) => <div key={p.id} data-reveal><ProjectCard lang={lang} project={p} /></div>)}
            </div>
            <div className="section-foot"><MoreLink to={href(lang, 'projects')} label={d.cta.all} /></div>
          </div>
        </section>
      )}

      {(s.timeline?.length ?? 0) > 0 && (
        <section className="section home-about" aria-labelledby="journey-title">
          <div className="container">
            <SectionHead id="journey-title" eyebrow={d.nav.about} title={d.home.journey} lead={d.home.journeyLead} />
            <div className="home-timeline"><Timeline lang={lang} settings={s} limit={4} /></div>
            <div className="section-foot"><MoreLink to={href(lang, 'about')} label={d.home.aboutMore} /></div>
          </div>
        </section>
      )}

      {news.docs.length > 0 && (
        <section className="section section-alt" aria-labelledby="news-title">
          <div className="container">
            <SectionHead id="news-title" eyebrow={d.nav.news} title={d.home.news} />
            <div className="grid grid-3">
              {news.docs.map((n) => <div key={n.id} data-reveal><NewsCard lang={lang} item={n} /></div>)}
            </div>
            <div className="section-foot"><MoreLink to={href(lang, 'news')} label={d.cta.all} /></div>
          </div>
        </section>
      )}

      {socialLinks(s).length > 0 && (
        <section className="section section-tight" aria-labelledby="social-title">
          <div className="container">
            <SectionHead id="social-title" title={d.home.social} lead={d.home.socialLead} />
            <SocialHub lang={lang} settings={s} />
          </div>
        </section>
      )}

      {partners.docs.length > 0 && (
        <section className="section section-tight section-alt" aria-labelledby="partners-title">
          <div className="container">
            <SectionHead id="partners-title" title={d.home.partners} />
            <PartnerGrid lang={lang} partners={partners.docs} />
            <div className="section-foot"><MoreLink to={href(lang, 'partners')} label={d.cta.all} /></div>
          </div>
        </section>
      )}

      {(s.faq?.length ?? 0) > 0 && (
        <section className="section" aria-labelledby="faq-title">
          <div className="container">
            <SectionHead id="faq-title" title={d.home.faq} />
            <Faq settings={s} />
            <FaqLocation lang={lang} settings={s} />
          </div>
        </section>
      )}
      </div>
    </>
  )
}
