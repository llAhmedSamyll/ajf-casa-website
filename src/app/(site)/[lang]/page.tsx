import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Counters, Faq, MoreLink, NewsCard, OpportunityCard, PartnerGrid, ProjectCard, SectionHead, SocialHub, Timeline } from '@/site/components/Blocks'
import { Icon } from '@/site/components/Icons'
import { Img } from '@/site/components/Media'
import { socialLinks } from '@/site/components/Shell'
import { asMedia, getNews, getOpportunities, getPartners, getProjects, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { formatNumber, href, isLang } from '@/site/i18n'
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
  const [s, projects, opps, news, partners] = await Promise.all([
    getSettings(lang),
    getProjects(lang, { limit: 3 }),
    getOpportunities(lang, { limit: 3, where: { state: { equals: 'open' } } }),
    getNews(lang, { limit: 3 }),
    getPartners(lang),
  ])
  const hero = asMedia(s.heroImage)
  const stat = s.counters?.find((c) => c.label)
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <section className="hero">
        <div className="hero-bg" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>{name}</h1>
            {s.slogan && <p className="hero-slogan">{s.slogan}</p>}
            {s.intro && <p className="hero-intro">{s.intro}</p>}
            <div className="hero-actions">
              <Link href={href(lang, 'volunteer')} className="btn btn-primary btn-lg">{d.cta.volunteer}</Link>
              <Link href={href(lang, 'donate')} className="btn btn-accent btn-lg"><Icon name="heart" size={20} />{d.cta.donate}</Link>
              <Link href={href(lang, 'projects')} className="btn btn-outline btn-lg">{d.cta.projects}</Link>
            </div>
          </div>
          <div className="hero-media">
            <span className="hero-shape hero-shape-1" aria-hidden="true" />
            <span className="hero-shape hero-shape-2" aria-hidden="true" />
            <div className="hero-arch">
              {hero ? (
                <Img media={hero} priority sizes="(max-width: 900px) 90vw, 520px" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="hero-mark" src="/brand/mark.webp" alt="" width={480} height={352} fetchPriority="high" />
              )}
            </div>
            {stat && (
              <div className="hero-stat">
                <strong>{formatNumber(lang, stat.value)}</strong>
                <span>{stat.label}</span>
              </div>
            )}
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

      {(s.domains?.length ?? 0) > 0 && (
        <section className="section" aria-labelledby="domains-title">
          <div className="container">
            <SectionHead id="domains-title" eyebrow={d.nav.domains} title={d.home.domains} lead={d.home.domainsLead} action={<MoreLink to={href(lang, 'domains')} label={d.cta.all} />} />
            <div className="grid grid-5">
              {s.domains!.map((x) => (
                <Link key={x.id} href={`${href(lang, 'projects')}?domain=${x.key}`} className={`domain-card tone-${x.key}`} data-reveal>
                  <span className="icon-bubble"><Icon name={x.key} size={28} /></span>
                  <h3>{x.title}</h3>
                  <span className="link-arrow">{d.domains.see} <Icon name="arrow" size={16} /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {opps.docs.length > 0 && (
        <section className="section section-alt" aria-labelledby="opps-title">
          <div className="container">
            <SectionHead id="opps-title" eyebrow={d.nav.volunteer} title={d.home.opportunities} lead={d.home.opportunitiesLead} action={<MoreLink to={href(lang, 'volunteer')} label={d.cta.all} />} />
            <div className="grid grid-3">
              {opps.docs.map((o) => <div key={o.id} data-reveal><OpportunityCard lang={lang} item={o} /></div>)}
            </div>
          </div>
        </section>
      )}

      {(s.counters?.length ?? 0) > 0 && (
        <section className="section" aria-labelledby="impact-title">
          <div className="container">
            <SectionHead id="impact-title" title={d.home.impact} />
            <Counters lang={lang} settings={s} />
          </div>
        </section>
      )}

      {projects.docs.length > 0 && (
        <section className="section section-alt" aria-labelledby="projects-title">
          <div className="container">
            <SectionHead id="projects-title" eyebrow={d.nav.projects} title={d.home.projects} action={<MoreLink to={href(lang, 'projects')} label={d.cta.all} />} />
            <div className="grid grid-3">
              {projects.docs.map((p) => <div key={p.id} data-reveal><ProjectCard lang={lang} project={p} /></div>)}
            </div>
          </div>
        </section>
      )}

      {(s.timeline?.length ?? 0) > 0 && (
        <section className="section" aria-labelledby="journey-title">
          <div className="container grid grid-2" style={{ alignItems: 'start' }}>
            <SectionHead id="journey-title" eyebrow="2016 — 2026" title={d.home.journey} lead={d.home.journeyLead} action={<MoreLink to={href(lang, 'about')} label={d.nav.about} />} />
            <Timeline settings={s} limit={4} />
          </div>
        </section>
      )}

      {news.docs.length > 0 && (
        <section className="section section-alt" aria-labelledby="news-title">
          <div className="container">
            <SectionHead id="news-title" eyebrow={d.nav.news} title={d.home.news} action={<MoreLink to={href(lang, 'news')} label={d.cta.all} />} />
            <div className="grid grid-3">
              {news.docs.map((n) => <div key={n.id} data-reveal><NewsCard lang={lang} item={n} /></div>)}
            </div>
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
            <SectionHead id="partners-title" title={d.home.partners} action={<MoreLink to={href(lang, 'partners')} label={d.cta.all} />} />
            <PartnerGrid lang={lang} partners={partners.docs} />
          </div>
        </section>
      )}

      {(s.faq?.length ?? 0) > 0 && (
        <section className="section" aria-labelledby="faq-title">
          <div className="container">
            <SectionHead id="faq-title" title={d.home.faq} />
            <Faq settings={s} />
          </div>
        </section>
      )}
    </>
  )
}
