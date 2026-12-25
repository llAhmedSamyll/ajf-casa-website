import config from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type { Media, News, Opportunity, Page, Partner, Project, SiteSetting } from '../payload-types.ts'
import type { Lang } from './i18n.ts'
import { orderProjects } from './projects.ts'

/**
 * Every read runs with visitor permissions (overrideAccess: false, no user), so the collections'
 * own access rules decide what is public: unpublished items can never leak onto the site.
 */
const visitor = { overrideAccess: false, fallbackLocale: false as const }

export const payloadClient = cache(() => getPayload({ config }))

/**
 * Site settings are admin-only through the API and the admin; the website reads them here, on the
 * server, to show their public content (name, contact, FAQ, journey…). Nothing private is stored there.
 */
export const getSettings = cache(async (lang: Lang): Promise<SiteSetting> => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'site-settings', locale: lang, depth: 1, overrideAccess: true, fallbackLocale: false })
})

type ListArgs = { limit?: number; where?: Where; sort?: string; page?: number }

async function list<T>(collection: 'projects' | 'news' | 'opportunities' | 'partners' | 'pages', lang: Lang, args: ListArgs = {}) {
  const payload = await payloadClient()
  const res = await payload.find({ collection, locale: lang, depth: 1, limit: args.limit ?? 50, page: args.page, where: args.where, sort: args.sort, ...visitor })
  return res as unknown as { docs: T[]; totalDocs: number; totalPages: number; page?: number }
}

/** Ongoing projects first, then the newest; projects without a date come last. */
export const getProjects = cache(async (lang: Lang, args: ListArgs = {}) => {
  const all = await list<Project>('projects', lang, { sort: '-date', ...args, limit: 500 })
  return { ...all, docs: orderProjects(all.docs).slice(0, args.limit ?? 50) }
})
export const getNews = cache((lang: Lang, args: ListArgs = {}) => list<News>('news', lang, { sort: '-publishedAt', ...args }))
export const getOpportunities = cache((lang: Lang, args: ListArgs = {}) => list<Opportunity>('opportunities', lang, { sort: 'startsAt', ...args }))
export const getPartners = cache((lang: Lang) => list<Partner>('partners', lang, { sort: 'order', limit: 100 }))

async function bySlug<T>(collection: 'projects' | 'news' | 'opportunities' | 'pages', lang: Lang, slug: string) {
  const { docs } = await list<T>(collection, lang, { where: { slug: { equals: slug } }, limit: 1 })
  return docs[0] ?? null
}
export const getProject = cache((lang: Lang, slug: string) => bySlug<Project>('projects', lang, slug))
export const getArticle = cache((lang: Lang, slug: string) => bySlug<News>('news', lang, slug))
export const getOpportunity = cache((lang: Lang, slug: string) => bySlug<Opportunity>('opportunities', lang, slug))
export const getPage = cache((lang: Lang, slug: string) => bySlug<Page>('pages', lang, slug))
export const getPages = cache((lang: Lang) => list<Page>('pages', lang, { limit: 200 }))
export const getPageByKey = cache(async (lang: Lang, key: NonNullable<Page['key']>) => {
  const { docs } = await list<Page>('pages', lang, { where: { key: { equals: key } }, limit: 1 })
  return docs[0] ?? null
})

/** Which keyed pages exist, for footer links. */
export const getKeyedPages = cache(async (lang: Lang) => {
  const { docs } = await list<Page>('pages', lang, { where: { key: { exists: true } }, limit: 10 })
  return docs
})

export const asMedia = (m: unknown): Media | null => (m && typeof m === 'object' && 'url' in m ? (m as Media) : null)

/** Moroccan numbers typed as 06…/07…/05… become 2126…; "+" and "00" prefixes are dropped. */
export function whatsappNumber(phone?: string | null) {
  let d = (phone ?? '').replace(/[^\d+]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  else if (d.startsWith('00')) d = d.slice(2)
  else if (/^0[5-7]\d{8}$/.test(d)) d = `212${d.slice(1)}`
  return /^\d{8,15}$/.test(d) ? d : null
}
export const whatsappLink = (phone: string | null | undefined, text?: string) => {
  const n = whatsappNumber(phone)
  return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null
}

/**
 * Accepted volunteers per mission, for the "places filled" bar. Counts only (no names); read with
 * system rights because applications themselves are private.
 */
export const getAcceptedCounts = cache(async (ids: number[]): Promise<Record<number, number>> => {
  if (!ids.length) return {}
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 0, limit: 0, pagination: false,
    where: { and: [{ opportunity: { in: ids } }, { status: { equals: 'accepted' } }] },
    select: { opportunity: true },
  })
  const out: Record<number, number> = {}
  for (const a of res.docs as { opportunity?: number | { id: number } | null }[]) {
    const id = typeof a.opportunity === 'object' ? a.opportunity?.id : a.opportunity
    if (id) out[id] = (out[id] ?? 0) + 1
  }
  return out
})
