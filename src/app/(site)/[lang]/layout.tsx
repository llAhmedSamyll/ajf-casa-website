import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'
import '@fontsource-variable/manrope'
import '../site.css'

import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { FloatingGuard, RevealOnScroll, ScrollState, ServiceWorker } from '@/site/components/client'
import { Footer, Header, WhatsAppFloat } from '@/site/components/Shell'
import { getKeyedPages, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { dirOf, href, htmlLang, isLang, locales } from '@/site/i18n'

export const generateStaticParams = () => locales.map((lang) => ({ lang }))

type Props = { children: ReactNode; params: Promise<{ lang: string }> }

const siteUrl = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  const settings = await getSettings(lang)
  const name = settings.siteName || (lang === 'ar' ? 'جمعية شباب المستقبل' : 'Association Jeunesse de Futur')
  return {
    metadataBase: new URL(siteUrl),
    title: { default: settings.slogan ? `${name} — ${settings.slogan}` : name, template: `%s | ${name}` },
    description: settings.intro || t(lang).meta.description,
    applicationName: name,
    appleWebApp: { capable: true, title: 'AJF CASA' },
    openGraph: { siteName: name, locale: htmlLang(lang).replace('-', '_'), type: 'website', images: [{ url: '/og.png', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image' },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF8F2' },
    { media: '(prefers-color-scheme: dark)', color: '#0D1913' },
  ],
}

/** Runs before first paint so a saved or system dark theme never flashes light. */
const themeScript = `(function(){try{var t=localStorage.getItem('ajf-theme');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()`

export default async function SiteLayout({ children, params }: Props) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const [settings, keyed] = await Promise.all([getSettings(lang), getKeyedPages(lang)])
  const d = t(lang)
  const extraLinks = keyed.filter((p) => p.key !== 'about' && p.slug).map((p) => ({ href: href(lang, 'page', p.slug!), label: p.title }))

  return (
    <html lang={htmlLang(lang)} dir={dirOf(lang)} data-lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="skip-link">{d.skip}</a>
        <ScrollState />
        <RevealOnScroll />
        <ServiceWorker />
        <Header lang={lang} settings={settings} />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer lang={lang} settings={settings} extraLinks={extraLinks} />
        <FloatingGuard><WhatsAppFloat lang={lang} settings={settings} /></FloatingGuard>
      </body>
    </html>
  )
}
