import type { Metadata } from 'next'

import type { Media } from '../payload-types.ts'
import { href, htmlLang, type Lang, type RouteKey } from './i18n.ts'

export function pageMeta(
  lang: Lang,
  { key, slug, title, description, image }: { key?: RouteKey; slug?: string; title?: string; description?: string | null; image?: Media | null },
): Metadata {
  const url = href(lang, key, slug)
  const og = image?.url ? [{ url: image.sizes?.card?.url || image.url, alt: image.alt ?? '' }] : [{ url: '/og.png', width: 1200, height: 630 }]
  return {
    ...(title ? { title } : {}),
    ...(description ? { description: description.slice(0, 300) } : {}),
    alternates: {
      canonical: url,
      languages: { 'ar-MA': href('ar', key, slug), 'fr-MA': href('fr', key, slug), 'x-default': href('ar', key, slug) },
    },
    openGraph: { type: 'website', url, locale: htmlLang(lang).replace('-', '_'), ...(title ? { title } : {}), ...(description ? { description } : {}), images: og },
  }
}

export type PageProps<P = object> = { params: Promise<{ lang: string } & P>; searchParams?: Promise<Record<string, string | string[] | undefined>> }
