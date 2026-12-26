import type { Payload, Where } from 'payload'

/**
 * Impact figures the website can count exactly from its own records. Families helped, people reached, cities or
 * years are NOT here on purpose: the site does not record them, so they stay typed by hand with their source.
 */
export const IMPACT_OPTIONS = [
  { value: 'manual', label: { ar: 'يدوي: أكتب العدد', fr: 'Manuel : je saisis le chiffre' } },
  { value: 'projects', label: { ar: 'تلقائي: المشاريع المنشورة', fr: 'Automatique : projets publiés' } },
  { value: 'projectsDone', label: { ar: 'تلقائي: المشاريع المنجزة المنشورة', fr: 'Automatique : projets réalisés publiés' } },
  { value: 'activities', label: { ar: 'تلقائي: أنشطة التطوع المنتهية', fr: 'Automatique : missions bénévoles terminées' } },
  { value: 'volunteers', label: { ar: 'تلقائي: المتطوعون المشاركون (حضور مسجل)', fr: 'Automatique : bénévoles ayant participé (présence scannée)' } },
  { value: 'hours', label: { ar: 'تلقائي: ساعات التطوع المحتسبة', fr: 'Automatique : heures de bénévolat créditées' } },
  { value: 'members', label: { ar: 'تلقائي: الأعضاء المنخرطون', fr: 'Automatique : membres adhérents' } },
  { value: 'partners', label: { ar: 'تلقائي: الشركاء المنشورون', fr: 'Automatique : partenaires publiés' } },
] as const
export type ImpactMetric = Exclude<(typeof IMPACT_OPTIONS)[number]['value'], 'manual'>

const published: Where = { published: { equals: true } }
const COUNTS: Partial<Record<ImpactMetric, { collection: 'projects' | 'opportunities' | 'volunteers' | 'partners'; where: Where }>> = {
  projects: { collection: 'projects', where: published },
  projectsDone: { collection: 'projects', where: { and: [published, { state: { equals: 'completed' } }] } },
  activities: { collection: 'opportunities', where: { and: [published, { state: { equals: 'finished' } }] } },
  members: { collection: 'volunteers', where: { memberStatus: { equals: 'member' } } },
  partners: { collection: 'partners', where: published },
}

/** Totals only, no names. */
export async function computeImpact(payload: Payload, metrics: ImpactMetric[]): Promise<Partial<Record<ImpactMetric, number>>> {
  const out: Partial<Record<ImpactMetric, number>> = {}
  const wanted = new Set(metrics)
  await Promise.all([...wanted].map(async (m) => {
    const c = COUNTS[m]
    if (c) out[m] = (await payload.count({ collection: c.collection, where: c.where, overrideAccess: true })).totalDocs
  }))
  if (wanted.has('volunteers') || wanted.has('hours')) {
    const { docs } = await payload.find({ collection: 'applications', overrideAccess: true, depth: 0, limit: 0, pagination: false, where: { creditedAt: { exists: true } }, select: { volunteer: true, volunteerName: true, hoursCredited: true } })
    const rows = docs as { id: number; volunteer?: number | { id: number } | null; volunteerName?: string | null; hoursCredited?: number | null }[]
    if (wanted.has('hours')) out.hours = Math.round(rows.reduce((s, r) => s + (r.hoursCredited ?? 0), 0))
    // After an account is deleted, its credited participations keep only the name printed on the certificate.
    if (wanted.has('volunteers')) out.volunteers = new Set(rows.map((r) => (typeof r.volunteer === 'object' ? r.volunteer?.id : r.volunteer) ?? `name:${r.volunteerName ?? ''}`)).size
  }
  return out
}
