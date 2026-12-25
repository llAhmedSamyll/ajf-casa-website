import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { applyEndpoint } from '../endpoints/volunteer.ts'
import { hasMembershipFile, isApprovedMember, volunteerProfileMissing } from './volunteerProfile.ts'

const profile = { firstName: 'Salma', familyName: 'Idrissi', email: 'salma@example.org', educationLevel: 'bachelor', birthDate: '2001-05-04T12:00:00.000Z', gender: 'female' }

describe('volunteer and member are separate', () => {
  it('the volunteer profile is name, e-mail, education, birth date (age) and gender — nothing from the membership form', () => {
    assert.deepEqual(volunteerProfileMissing(profile), [])
    assert.deepEqual(volunteerProfileMissing({ ...profile, gender: null, educationLevel: '' }), ['educationLevel', 'gender'])
    assert.deepEqual(volunteerProfileMissing(null), ['firstName', 'familyName', 'email', 'educationLevel', 'birthDate', 'gender'])
  })
  it('membership states never decide the volunteer profile', () => {
    for (const memberStatus of ['applicant', 'pending', 'member', 'rejected', 'former'])
      assert.deepEqual(volunteerProfileMissing({ ...profile, memberStatus }), [])
  })
  it('only an approved member has the membership card; a membership file exists once the form was sent', () => {
    assert.equal(isApprovedMember('member'), true)
    for (const s of ['applicant', 'pending', 'rejected', 'former', undefined]) assert.equal(isApprovedMember(s), false)
    assert.equal(hasMembershipFile('applicant'), false)
    assert.equal(hasMembershipFile(undefined), false)
    for (const s of ['pending', 'member', 'rejected', 'former']) assert.equal(hasMembershipFile(s), true)
  })
})

/* ---- POST /api/applications/apply against a stand-in for Payload ---- */
function fakeReq(volunteer: Record<string, unknown>) {
  const created: Record<string, unknown>[] = []
  const payload = {
    findByID: async ({ collection }: { collection: string }) => collection === 'volunteers'
      ? { id: 7, accountStatus: 'active', fullName: 'Salma Idrissi', ...volunteer }
      : { id: 3, published: true, state: 'open', title: { ar: 'نشاط', fr: 'Action' }, startsAt: '2099-01-01T09:00:00Z', endsAt: '2099-01-01T12:00:00Z', hours: 3 },
    find: async () => ({ docs: [] }),
    findGlobal: async () => ({}),
    create: async ({ collection, data }: { collection: string; data: Record<string, unknown> }) => { created.push({ collection, ...data }); return { id: 11, ...data } },
    logger: { error: () => {} },
  }
  return { req: { user: { collection: 'volunteers', id: 7 }, payload, context: {}, json: async () => ({ opportunity: 3 }) }, created }
}

const confirmed = { emailVerifiedAt: '2026-12-25T08:00:00.000Z' }
describe('applying needs the volunteer profile, never membership', () => {
  it('nobody applies before confirming their e-mail address, members included', async () => {
    for (const memberStatus of ['applicant', 'member']) {
      const { req, created } = fakeReq({ ...profile, memberStatus })
      await assert.rejects(() => applyEndpoint.handler(req as never) as Promise<unknown>, (e: { status?: number }) => e.status === 403)
      assert.equal(created.filter((c) => c.collection === 'applications').length, 0, memberStatus)
    }
  })
  it('a volunteer who is not a member (never sent the form) can apply', async () => {
    const { req, created } = fakeReq({ ...profile, ...confirmed, memberStatus: 'applicant' })
    const res = (await applyEndpoint.handler(req as never)) as Response
    assert.equal(res.status, 201)
    assert.ok(created.some((c) => c.collection === 'applications' && c.volunteer === 7))
  })
  it('a pending or returned membership does not block applying', async () => {
    for (const memberStatus of ['pending', 'rejected']) {
      const { req } = fakeReq({ ...profile, ...confirmed, memberStatus })
      assert.equal(((await applyEndpoint.handler(req as never)) as Response).status, 201, memberStatus)
    }
  })
  it('an approved member with an incomplete volunteer profile is asked for it (membership does not replace it)', async () => {
    const { req, created } = fakeReq({ ...profile, ...confirmed, gender: null, memberStatus: 'member' })
    await assert.rejects(() => applyEndpoint.handler(req as never) as Promise<unknown>, (e: { status?: number }) => e.status === 403)
    assert.equal(created.filter((c) => c.collection === 'applications').length, 0)
  })
})

describe('account page layout by role', async () => {
  const { accountLayout } = await import('./volunteerProfile.ts')
  it('approved member: membership card tab first, then the member file', () => {
    const l = accountLayout({ memberStatus: 'member', profileMissing: 0, applications: 2 })
    assert.deepEqual(l.tabs, ['qr', 'file', 'activities', 'certificates', 'me', 'settings'])
    assert.equal(l.memberCard, true)
  })
  it('plain volunteer: no membership card, no membership tab — activities, certificates, own information', () => {
    const l = accountLayout({ memberStatus: 'applicant', profileMissing: 0, applications: 0 })
    assert.deepEqual(l.tabs, ['activities', 'certificates', 'me', 'settings'])
    assert.equal(l.memberCard, false)
    assert.equal(l.showNumbers, true)
    assert.equal(l.offerMembership, true)
  })
  it('membership in progress or former: a membership status tab, still no card', () => {
    for (const s of ['pending', 'rejected', 'former']) {
      const l = accountLayout({ memberStatus: s, profileMissing: 0, applications: 1 })
      assert.deepEqual(l.tabs, ['activities', 'certificates', 'membership', 'me', 'settings'], s)
      assert.equal(l.memberCard, false)
      assert.equal(l.offerMembership, false)
    }
  })
  it('a member who does not volunteer gets no volunteering numbers', () => {
    const l = accountLayout({ memberStatus: 'member', profileMissing: 2, applications: 0 })
    assert.equal(l.showNumbers, false)
    assert.equal(l.tabs[0], 'qr')
  })
})
