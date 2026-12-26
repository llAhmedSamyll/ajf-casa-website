import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'

import { computeImpact, IMPACT_OPTIONS, type ImpactMetric } from './impactMetrics.ts'

const src = path.join(import.meta.dirname, '..')
const read = (f: string) => readFileSync(path.join(src, f), 'utf8')

describe('impact figures', () => {
  it('counts published records and credited participation, nothing it cannot know', async () => {
    const asked: Record<string, unknown> = {}
    const payload = {
      count: async ({ collection, where }: { collection: string; where: unknown }) => { asked[`${collection}:${JSON.stringify(where)}`] = true; return { totalDocs: 7 } },
      find: async () => ({ docs: [
        { id: 1, volunteer: 5, hoursCredited: 4 }, { id: 2, volunteer: { id: 5 }, hoursCredited: 2.5 }, { id: 3, volunteer: 6, hoursCredited: 3 },
        { id: 4, volunteer: null, volunteerName: 'حساب محذوف', hoursCredited: 1 }, { id: 5, volunteer: null, volunteerName: 'حساب محذوف', hoursCredited: 1 },
      ] }),
    }
    const all = IMPACT_OPTIONS.map((o) => o.value).filter((v) => v !== 'manual') as ImpactMetric[]
    const r = await computeImpact(payload as never, all)
    assert.deepEqual(r, { projects: 7, projectsDone: 7, activities: 7, members: 7, partners: 7, volunteers: 3, hours: 12 })
    for (const c of ['projects', 'opportunities', 'partners']) assert.ok(Object.keys(asked).filter((k) => k.startsWith(c)).every((k) => k.includes('"published":{"equals":true}')), c)
    assert.ok(!IMPACT_OPTIONS.some((o) => /أسرة|مستفيد|famille|bénéficiaire/i.test(o.label.ar + o.label.fr)))
  })
})

describe('phase 2026-12-26 rules', () => {
  it('the domain cards no longer carry "projects of this field"', () => {
    for (const f of ['site/dictionary.ts', 'app/(site)/[lang]/page.tsx', 'app/(site)/[lang]/domains/page.tsx']) assert.ok(!/مشاريع هذا المجال|Projets de ce domaine|domains\.see/.test(read(f)), f)
  })
  it('the "become a member" block is hidden from members, and «استمارتي» never falls back to the blank form', () => {
    assert.match(read('site/components/MembershipFile.tsx'), /<NotForMembers>\s*<section className="member-cta"/)
    const route = read('app/forms/membership/route.ts')
    assert.match(route, /if \(!own\) return pdf\(await readBlankForm/)
    assert.equal(route.match(/readBlankForm\(\)/g)!.length, 1)
  })
  it('back-to-site is on the sign-in page and in the dashboard header', () => {
    const c = read('payload.config.ts')
    assert.match(c, /beforeLogin: \['\/components\/admin\/BackToSite#BackToSiteLogin'\]/)
    assert.match(c, /actions: \[[^\]]*BackToSite#BackToSite'/)
  })
  it('hours are credited by one guarded statement', () => {
    assert.match(read('lib/attendance.ts'), /"attended_at" IS NOT NULL AND "credited_at" IS NULL/)
  })
})
