import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero, SectionHead, SocialHub } from '@/site/components/Blocks'
import { ContactForm } from '@/site/components/ContactForm'
import { Icon, PlatformIcon } from '@/site/components/Icons'
import { getSettings, whatsappLink } from '@/site/data'
import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'
import { ASSOCIATION_MAP_EMBED } from '@/site/location'

export const revalidate = 120

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'contact', title: t(lang).contact.title, description: t(lang).contact.lead })
}

export default async function Contact({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const s = await getSettings(lang)
  const wa = whatsappLink(s.contactPhone)

  return (
    <>
      <PageHero title={d.contact.title} lead={d.contact.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />
      <section className="section-tight">
        <div className="container contact-layout">
          <div className="contact-ways">
            {wa && (
              <a className="contact-card" href={wa} target="_blank" rel="noopener noreferrer">
                <span className="icon-bubble tone-environment"><PlatformIcon platform="whatsapp" size={26} /></span>
                <span><h2>{d.contact.whatsapp}</h2><p dir="ltr">{s.contactPhone}</p></span>
              </a>
            )}
            {s.contactPhone && (
              <a className="contact-card" href={`tel:${s.contactPhone.replace(/\s/g, '')}`}>
                <span className="icon-bubble tone-social"><Icon name="phone" size={26} /></span>
                <span><h2>{d.contact.phone}</h2><p dir="ltr">{s.contactPhone}</p></span>
              </a>
            )}
            {s.contactEmail && (
              <a className="contact-card" href={`mailto:${s.contactEmail}`}>
                <span className="icon-bubble tone-solidarity"><Icon name="mail" size={26} /></span>
                <span><h2>{d.contact.email}</h2><p dir="ltr">{s.contactEmail}</p></span>
              </a>
            )}
            <div className="contact-card">
              <span className="icon-bubble tone-health"><Icon name="pin" size={26} /></span>
              <span>
                <h2>{d.contact.address}</h2>
                <p style={{ whiteSpace: 'pre-line' }}>{s.headquarters?.trim() || d.location.fallback}</p>
              </span>
            </div>
            <div className="contact-map">
              <iframe src={ASSOCIATION_MAP_EMBED} title={d.contact.mapTitle} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            </div>
          </div>
          <ContactForm lang={lang} />
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <SectionHead title={d.contact.social} />
          <SocialHub lang={lang} settings={s} />
        </div>
      </section>
    </>
  )
}
