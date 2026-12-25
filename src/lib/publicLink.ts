import { href, type Lang, type RouteKey } from '../site/i18n.ts'

/** Collections whose records have their own page on the website, and the address family each one uses. */
export const PUBLIC_ROUTES: Record<string, RouteKey> = { pages: 'page', projects: 'projects', news: 'news', opportunities: 'volunteer' }

/** Address of a record on the website in one language, or null while it has no address. */
export function publicPath(collection: string, doc: { slug?: unknown; key?: unknown } | null | undefined, lang: Lang): string | null {
  const route = PUBLIC_ROUTES[collection]
  if (!route) return null
  // "About us" is written in Pages but shown on its own address.
  if (collection === 'pages' && doc?.key === 'about') return href(lang, 'about')
  return typeof doc?.slug === 'string' && doc.slug ? href(lang, route, doc.slug) : null
}
