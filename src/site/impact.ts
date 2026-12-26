import type { SiteSetting } from '../payload-types.ts'
import { computeImpact, type ImpactMetric } from '../lib/impactMetrics.ts'
import { payloadClient } from './data.ts'
import type { Lang } from './i18n.ts'

export type ImpactCounter = { id?: string | null; label: string; value: number; source: string; updatedOn: string }

/**
 * The impact figures of the home page: typed ones as saved, automatic ones counted now. Publishing or unpublishing
 * refreshes the cached page at once (hooks/revalidate.ts); the other totals follow within two minutes.
 */
export async function getImpactCounters(settings: SiteSetting, lang: Lang): Promise<ImpactCounter[]> {
  const rows = (settings.counters ?? []).filter((c) => c.label)
  const metrics = rows.flatMap((c) => (c.auto && c.auto !== 'manual' ? [c.auto as ImpactMetric] : []))
  const live = metrics.length ? await computeImpact(await payloadClient(), metrics) : {}
  return rows.flatMap((c) => {
    if (!c.auto || c.auto === 'manual') return typeof c.value === 'number' ? [{ id: c.id, label: c.label!, value: c.value, source: c.source ?? '', updatedOn: c.updatedOn ?? new Date().toISOString() }] : []
    const value = live[c.auto as ImpactMetric] ?? 0
    return value > 0 ? [{ id: c.id, label: c.label!, value, source: lang === 'ar' ? 'بيانات الموقع' : 'données du site', updatedOn: new Date().toISOString() }] : []
  })
}
