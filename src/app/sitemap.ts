import type { MetadataRoute } from 'next'

import { getNews, getOpportunities, getPages, getProjects } from '@/site/data'
import { href, type RouteKey } from '@/site/i18n'

const site = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
export const revalidate = 3600

const entry = (key?: RouteKey, slug?: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({
  url: `${site}${href('ar', key, slug)}`,
  lastModified,
  alternates: { languages: { 'ar-MA': `${site}${href('ar', key, slug)}`, 'fr-MA': `${site}${href('fr', key, slug)}` } },
})

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: (RouteKey | undefined)[] = [undefined, 'about', 'domains', 'projects', 'volunteer', 'news', 'donate', 'partners', 'contact']
  try {
    const [projects, news, opps, pages] = await Promise.all([getProjects('ar', { limit: 500 }), getNews('ar', { limit: 500 }), getOpportunities('ar', { limit: 500 }), getPages('ar')])
    return [
      ...fixed.map((k) => entry(k)),
      ...projects.docs.map((p) => entry('projects', p.slug ?? '', p.updatedAt)),
      ...news.docs.map((n) => entry('news', n.slug ?? '', n.updatedAt)),
      ...opps.docs.map((o) => entry('volunteer', o.slug ?? '', o.updatedAt)),
      ...pages.docs.filter((p) => p.key !== 'about').map((p) => entry('page', p.slug ?? '', p.updatedAt)),
    ]
  } catch {
    return fixed.map((k) => entry(k))
  }
}
