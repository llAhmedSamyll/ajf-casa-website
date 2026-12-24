import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { donationStatus, getPublicDonation } from './donation.ts'

const now = new Date('2026-12-24T12:00:00Z')
const ready = {
  campaignActive: true, authorizationNumber: 'TEST', dedicatedAccountConfirmed: true, startsAt: '2026-12-20T12:00:00Z', endsAt: '2026-12-31T12:00:00Z',
  accountHolder: 'TEST', bankName: 'TEST', rib: '000 TEST',
}
const state = (s: object | null) => donationStatus(s as never, now).state
const publicFor = (s: object) => getPublicDonation({ findGlobal: async () => s } as never, 'ar', now)

describe('bank details button', () => {
  it('shows only when complete, switched on and within the campaign dates', () => {
    assert.equal(state(ready), 'visible')
    assert.equal(state({ ...ready, endsAt: '2026-12-24T00:30:00Z' }), 'visible') // last day included
    assert.equal(state({ ...ready, campaignActive: false }), 'inactive')
    assert.equal(state({ ...ready, startsAt: '2026-12-25T12:00:00Z' }), 'early')
    assert.equal(state({ ...ready, endsAt: '2026-12-23T12:00:00Z' }), 'ended')
    assert.equal(state({}), 'empty')
    assert.equal(state(null), 'empty')
  })
  it('names exactly what is missing', () => {
    assert.deepEqual(donationStatus({ ...ready, rib: '', authorizationNumber: null }, now), { state: 'incomplete', missing: ['authorizationNumber', 'rib'] })
  })
  it('gives the site bank details only in the visible state (law 18.18)', async () => {
    assert.equal((await publicFor(ready))?.rib, '000 TEST')
    for (const change of [{ campaignActive: false }, { rib: '' }, { endsAt: '2026-12-23T12:00:00Z' }]) assert.equal(await publicFor({ ...ready, ...change }), null)
  })
})
