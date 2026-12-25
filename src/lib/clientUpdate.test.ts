import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { afterEach, describe, it } from 'node:test'
import type { CollectionConfig, Field } from 'payload'

import { Applications } from '../collections/Applications.ts'
import { AuditLogs } from '../collections/AuditLogs.ts'
import { collectsNationalId, getVolunteerRules } from '../globals/VolunteerSettings.ts'
import { formatTime, href, switchPath, whenParts } from '../site/i18n.ts'
import { orderProjects } from '../site/projects.ts'
import { decorateCollection } from './adminUi.ts'
import { auditActions, auditSummary } from './auditLabels.ts'
import { publicPath } from './publicLink.ts'
import { isAbandonedAccount } from './retention.ts'
import { guardianConsentMissing, volunteerProfileMissing } from './volunteerProfile.ts'

// Next resolves "next/cache" by itself; plain Node needs the file name.
registerHooks({ resolve: (name, context, next) => next(name === 'next/cache' ? 'next/cache.js' : name, context) })
const { News, Opportunities, Pages, Partners, Projects } = await import('../collections/content.ts')
const { Media, PrivateFiles, VolunteerFiles } = await import('../collections/files.ts')
const { Users } = await import('../collections/Users.ts')
const { Volunteers } = await import('../collections/Volunteers.ts')

const all: CollectionConfig[] = [Applications, AuditLogs, News, Opportunities, Pages, Partners, Projects, Media, PrivateFiles, VolunteerFiles, Users, Volunteers]
type Loose = Record<string, any>
/** Finds a field by path the way the database query does: rows, tabs and folded sections add nothing to the path. */
function find(fields: Field[], path: string[]): Loose | null {
  for (const f of fields as Loose[]) {
    if (f.name === path[0]) return path.length === 1 ? f : f.fields ? find(f.fields, path.slice(1)) : null
    if (!f.name || f.type === 'row' || f.type === 'collapsible' || f.type === 'tabs') {
      const inside = find([...(f.fields ?? []), ...(f.tabs ?? []).flatMap((t: Loose) => t.fields)], path)
      if (inside) return inside
    }
  }
  return null
}

describe('list search never names something that cannot be searched (applications search hung blank)', () => {
  for (const c of all) it(c.slug, () => {
    for (const name of c.admin?.listSearchableFields ?? []) {
      const f = find(c.fields, name.split('.'))
      assert.ok(f || (c.auth && ['email', 'username'].includes(name)), `${c.slug}.${name} does not exist`)
      if (f) assert.ok(['text', 'textarea', 'email'].includes(f.type), `${c.slug}.${name} is a ${f.type}`)
    }
  })
})

describe('public addresses of written pages', () => {
  it('the same address family in Arabic and French', () => {
    assert.equal(href('ar', 'page', 'my2utvaz'), '/ar/page/my2utvaz')
    assert.equal(href('fr', 'page', 'my2utvaz'), '/fr/page/my2utvaz')
    assert.equal(switchPath('/ar/page/my2utvaz', 'fr'), '/fr/page/my2utvaz')
  })
  it('the link shown in the dashboard is the real one', () => {
    assert.equal(publicPath('pages', { slug: 'x1' }, 'ar'), '/ar/page/x1')
    assert.equal(publicPath('pages', { slug: 'x1', key: 'about' }, 'fr'), '/fr/a-propos')
    assert.equal(publicPath('projects', { slug: 'x1' }, 'fr'), '/fr/projets/x1')
    assert.equal(publicPath('pages', {}, 'ar'), null)
    assert.equal(publicPath('media', { slug: 'x1' }, 'ar'), null)
  })
})

describe('national IDs are never collected silently', () => {
  const key = process.env.FIELD_ENCRYPTION_KEY
  afterEach(() => { if (key === undefined) delete process.env.FIELD_ENCRYPTION_KEY; else process.env.FIELD_ENCRYPTION_KEY = key })
  it('needs the switch, the CNDP confirmation and the encryption key together', async () => {
    process.env.FIELD_ENCRYPTION_KEY = Buffer.alloc(32, 1).toString('base64')
    assert.equal(collectsNationalId({ collectNationalId: true }), false) // switched on before the confirmation existed
    assert.equal(collectsNationalId({ collectNationalId: true, nationalIdDeclared: false }), false)
    assert.equal(collectsNationalId({ nationalIdDeclared: true }), false)
    assert.equal(collectsNationalId({ collectNationalId: true, nationalIdDeclared: true }), true)
    const rules = await getVolunteerRules({ findGlobal: async () => ({ collectNationalId: true }) })
    assert.equal(rules.collectNationalId, false)
    delete process.env.FIELD_ENCRYPTION_KEY
    assert.equal(collectsNationalId({ collectNationalId: true, nationalIdDeclared: true }), false)
  })
})

describe('under 18: a guardian must agree', () => {
  const years = (n: number) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - n); return d.toISOString() }
  it('asked only for minors', () => {
    assert.equal(guardianConsentMissing({ birthDate: years(16) }), true)
    assert.equal(guardianConsentMissing({ birthDate: years(16), guardianConsent: false }), true)
    assert.equal(guardianConsentMissing({ birthDate: years(16), guardianConsent: true }), false)
    assert.equal(guardianConsentMissing({ birthDate: years(18) }), false)
    assert.equal(guardianConsentMissing({}), false)
  })
  it('a minor whose consent is missing is never cleaned up as an abandoned account', () => {
    const v = { firstName: 'A', familyName: 'B', email: 'a@b.test', educationLevel: 'bac', birthDate: years(16), gender: 'female', memberStatus: 'applicant' }
    assert.deepEqual(volunteerProfileMissing(v), [])
    assert.equal(isAbandonedAccount(v), false)
  })
})

describe('projects and times on the site', () => {
  it('ongoing first, then newest, undated last', () => {
    const p = (id: string, state: string | null, date: string | null) => ({ id, state, date })
    const ids = orderProjects([p('old', 'completed', '2020-01-01'), p('none', 'completed', null), p('new', 'completed', '2026-01-01'), p('now', 'ongoing', '2019-01-01'), p('now2', 'ongoing', null), p('nostate', null, '2021-01-01')]).map((x) => x.id)
    assert.deepEqual(ids, ['now', 'now2', 'new', 'nostate', 'old', 'none'])
  })
  it('Moroccan time: GMT+1 before 20 September 2026, GMT since', () => {
    assert.equal(formatTime('fr', '2026-06-15T09:00:00Z'), '10:00')
    assert.equal(formatTime('fr', '2026-12-30T09:00:00Z'), '09:00')
  })
  it('one line: day and hours, the year only when it is another one', () => {
    const now = new Date('2026-12-25T12:00:00Z')
    const a = whenParts('ar', '2026-12-30T09:00:00Z', '2026-12-30T13:00:00Z', now)
    assert.equal(a.hours, '09:00–13:00')
    assert.ok(!a.day.includes('2026'))
    assert.ok(whenParts('fr', '2027-01-05T09:00:00Z', '2027-01-05T13:00:00Z', now).day.includes('2027'))
    assert.equal(whenParts('fr', '2026-12-30T07:00:00Z', '2026-12-31T19:00:00Z', now).hours, '07:00')
  })
})

describe('dashboard rules applied to every record type', () => {
  it('explanations go into "?", dates into Moroccan time, stored fields stay the same', () => {
    for (const c of all) {
      const d = decorateCollection(c)
      const names = (fields: Field[]): string[] => (fields as Loose[]).flatMap((f) => (f.type === 'ui' ? [] : [...(f.name ? [f.name] : []), ...names(f.fields ?? []), ...(f.tabs ?? []).flatMap((t: Loose) => names(t.fields))]))
      assert.deepEqual(names(d.fields).filter((n) => !['createdAt', 'updatedAt'].includes(n)), names(c.fields), c.slug)
      assert.equal(d.access, c.access)
      assert.equal(d.hooks, c.hooks)
    }
  })
  it('the operations log speaks plain Arabic and French', () => {
    for (const [ar, fr] of Object.values(auditActions)) { assert.match(ar, /[\u0600-\u06FF]/); assert.ok(fr.length > 3) }
    assert.equal(auditSummary('submitted → accepted', 'ar'), 'من «جديد» إلى «مقبول»')
    assert.equal(auditSummary('fields: photo, photo2', 'fr').includes('photo'), true)
    assert.equal(auditSummary('AJF-26-ABC', 'ar'), 'AJF-26-ABC')
  })
})
