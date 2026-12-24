import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'
import '@fontsource-variable/manrope'
import '../site.css'

import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { FileViewerHost } from '@/components/FileViewer'
import { ArrivalRefresh } from '@/site/components/ArrivalRefresh'
import { FloatingGuard, RevealOnScroll, ScrollState, ServiceWorker } from '@/site/components/client'
import { Footer, Header, WhatsAppFloat } from '@/site/components/Shell'
import { getKeyedPages, getSettings } from '@/site/data'
import { t } from '@/site/dictionary'
import { dirOf, href, htmlLang, isLang, locales } from '@/site/i18n'

export const generateStaticParams = () => locales.map((lang) => ({ lang }))

type Props = { children: ReactNode; params: Promise<{ lang: string }> }

const siteUrl = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')

/** iPhone screens as CSS width, CSS height and pixel ratio (files in public/icons/launch). */
const launchScreens = [
  [440, 956, 3], [430, 932, 3], [428, 926, 3], [420, 912, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3],
  [402, 874, 3], [393, 852, 3], [390, 844, 3], [375, 812, 3], [375, 667, 2], [320, 568, 2],
] as const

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
    // iPhone launch screens: the full logo, one image per screen size (iOS shows none if no size matches).
    appleWebApp: {
      capable: true, title: 'AJF CASA',
      startupImage: launchScreens.map(([w, h, d]) => ({
        url: `/icons/launch/${w * d}x${h * d}.png`,
        media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait)`,
      })),
    },
    // iOS reads launch images only with its own older tag, which Next no longer writes.
    other: { 'apple-mobile-web-app-capable': 'yes' },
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

/**
 * Runs before first paint so a saved or system dark theme never flashes light. A page shown inside
 * the in-page file viewer (a certificate, say) is marked so it drops the site header and footer.
 * The installed app's launch screen shows once per opening, not on every page.
 */
const themeScript = `(function(){try{if(sessionStorage.getItem('ajf-launched'))document.documentElement.classList.add('is-launched');sessionStorage.setItem('ajf-launched','1')}catch(e){}try{if(window.self!==window.top)document.documentElement.classList.add('is-embedded')}catch(e){}try{var t=localStorage.getItem('ajf-theme');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()`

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
        {/* Installed app only (see .launch in site.css): the full logo with its writing while the app opens. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="launch" aria-hidden="true"><img src="/brand/logo-full.webp" alt="" width={960} height={698} fetchPriority="low" /></div>
        <a href="#main" className="skip-link">{d.skip}</a>
        <ScrollState />
        <ArrivalRefresh />
        <RevealOnScroll />
        <ServiceWorker />
        <Header lang={lang} settings={settings} />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer lang={lang} settings={settings} extraLinks={extraLinks} />
        <FloatingGuard><WhatsAppFloat lang={lang} settings={settings} /></FloatingGuard>
        <FileViewerHost lang={lang} intercept />
      </body>
    </html>
  )
}
