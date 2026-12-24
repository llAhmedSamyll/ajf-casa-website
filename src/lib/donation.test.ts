import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

import { emptyBankFields, getBankDetails } from './donation.ts'

const bank = { accountHolder: 'TEST', bankName: 'TEST', rib: '000 TEST' }
const read = (s: object) => getBankDetails({ findGlobal: async () => s } as never, 'ar')

describe('bank details', () => {
  it('are always given to the site, whatever else is stored', async () => {
    for (const extra of [{}, { campaignActive: false }, { campaignActive: false, authorizationNumber: '', startsAt: null, endsAt: '2020-01-01T00:00:00Z' }]) {
      const b = await read({ ...bank, ...extra })
      assert.equal(b.rib, '000 TEST')
      assert.equal(b.entered, true)
    }
  })
  it('say "not entered" only when there is no account number', async () => {
    assert.equal((await read({})).entered, false)
    assert.equal((await read({ ...bank, rib: '  ' })).entered, false)
    assert.equal((await read({ iban: 'TEST' })).entered, true)
    assert.deepEqual(emptyBankFields({ ...bank, rib: '' }), ['rib'])
    assert.deepEqual(emptyBankFields(null), ['accountHolder', 'bankName', 'rib'])
  })
  it('have no licence or campaign field left in the settings, and stay admin-only in the API', () => {
    const text = readFileSync(new URL('../globals/DonationSettings.ts', import.meta.url), 'utf8')
    for (const gone of ['campaignActive', 'authorizationNumber', 'dedicatedAccountConfirmed', 'startsAt', 'endsAt']) assert.ok(!text.includes(gone), gone)
    assert.match(text, /access: \{ read: adminOnly, update: adminOnly \}/)
  })
  it('are never tied to a licence or campaign in the words shown to visitors', () => {
    const text = readFileSync(new URL('../site/dictionary.ts', import.meta.url), 'utf8')
    assert.doesNotMatch(text, /18\.18|مرخص|ترخيص|غير منشورة|campagnes? (de dons )?autoris|autorisation/)
  })
})
