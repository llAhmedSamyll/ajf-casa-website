import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { VolunteerSettings } from '../globals/VolunteerSettings.ts'
import { applicationCounts, canDecideMembership, membersWhere, membersWhoVolunteer, personKind, volunteersWhere } from './people.ts'
import { isAbandonedAccount } from './retention.ts'
import { accountLayout } from './volunteerProfile.ts'

const profile = { firstName: 'A', familyName: 'B', email: 'a@b.test', educationLevel: 'licence', birthDate: '2000-01-01', gender: 'female' }

describe('volunteers and members stay separate', () => {
  it('names each person by what they really are', () => {
    assert.equal(personKind('applicant', true), 'volunteer')
    assert.equal(personKind('applicant', false), 'volunteer')
    assert.equal(personKind('member', false), 'member')
    assert.equal(personKind('member', true), 'both')
    assert.equal(personKind('pending', true), 'volunteerApplyingForMembership')
    assert.equal(personKind('former', true), 'volunteer')
  })

  it('only a membership form that was sent can be approved or returned', () => {
    assert.equal(canDecideMembership('approve', 'applicant'), false)
    assert.equal(canDecideMembership('return', 'applicant'), false)
    assert.equal(canDecideMembership('approve', 'pending'), true)
    assert.equal(canDecideMembership('return', 'pending'), true)
    assert.equal(canDecideMembership('approve', 'rejected'), true)
    assert.equal(canDecideMembership('return', 'member'), false)
    assert.equal(canDecideMembership('approve', 'member'), false)
  })

  it('lists: members are approved members; volunteers are non-members plus members who applied', async () => {
    assert.deepEqual(membersWhere, { memberStatus: { equals: 'member' } })
    assert.deepEqual(volunteersWhere([]), { memberStatus: { not_equals: 'member' } })
    assert.deepEqual(volunteersWhere([7]), { or: [{ memberStatus: { not_equals: 'member' } }, { id: { in: [7] } }] })
    const payload = { find: async () => ({ docs: [{ volunteer: 7, status: 'submitted' }, { volunteer: { id: 7 }, status: 'accepted' }, { volunteer: null }] }) } as never
    assert.deepEqual(await membersWhoVolunteer(payload), [7])
    assert.deepEqual(await applicationCounts(payload, [7]), { 7: { all: 2, waiting: 1 } })
  })

  it('a member who never volunteered is not called a volunteer; membership tabs only with a membership', () => {
    assert.equal(accountLayout({ memberStatus: 'member', profileMissing: 0, applications: 0 }).volunteer, false)
    assert.equal(accountLayout({ memberStatus: 'member', profileMissing: 0, applications: 1 }).volunteer, true)
    assert.equal(accountLayout({ memberStatus: 'member', profileMissing: 0, applications: 0 }).tabs[0], 'qr')
    const plain = accountLayout({ memberStatus: 'applicant', profileMissing: 0, applications: 2 }).tabs
    assert.ok(!plain.includes('qr') && !plain.includes('file') && !plain.includes('membership'))
  })
})

describe('data retention', () => {
  it('never treats a volunteer with a complete simple profile as an abandoned account', () => {
    assert.equal(isAbandonedAccount({ ...profile, memberStatus: 'applicant', profileComplete: false }), false)
  })
  it('never treats someone in the membership path as abandoned', () => {
    for (const memberStatus of ['pending', 'member', 'rejected', 'former']) assert.equal(isAbandonedAccount({ memberStatus, profileComplete: false }), false)
  })
  it('an account that never finished signing up is abandoned', () => {
    assert.equal(isAbandonedAccount({ ...profile, gender: null, memberStatus: 'applicant' }), true)
  })
})

describe('settings are for administrators only (server access rules)', () => {
  const as = (role?: string, collection = 'users') => ({ req: { user: role ? { collection, role } : null } }) as never
  it('volunteer settings; the same adminOnly rule guards site and donation settings', () => {
    for (const op of ['read', 'update'] as const) {
      assert.equal(VolunteerSettings.access![op]!(as('admin')), true)
      for (const who of [as('editor'), as('volunteerManager'), as(), as('admin', 'volunteers')]) assert.equal(VolunteerSettings.access![op]!(who), false)
    }
  })
})
