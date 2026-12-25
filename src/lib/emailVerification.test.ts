import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

process.env.PAYLOAD_SECRET ??= 'unit-test-secret-not-used-anywhere'
const { checkVerificationToken, readVerificationToken, VERIFY_LINK_HOURS, verificationToken } = await import('./emailVerification.ts')
const { membershipNumber } = await import('./volunteerProfile.ts')

const now = Date.UTC(2026, 11, 25)
const token = readVerificationToken(verificationToken(7, 'Salma@Example.org', now))!

describe('e-mail confirmation link', () => {
  it('confirms the address it was sent to, whatever the letter case', () => {
    assert.equal(token.id, 7)
    assert.equal(checkVerificationToken(token, 'salma@example.org', now), 'ok')
  })
  it('stops working after its validity, or when the address has changed', () => {
    assert.equal(checkVerificationToken(token, 'salma@example.org', now + VERIFY_LINK_HOURS * 3_600_000 + 1), 'expired')
    assert.equal(checkVerificationToken(token, 'other@example.org', now), 'invalid')
    assert.equal(checkVerificationToken(token, null, now), 'invalid')
  })
  it('cannot be moved to another account or given a longer life', () => {
    assert.equal(checkVerificationToken({ ...token, id: 8 }, 'salma@example.org', now), 'invalid')
    assert.equal(checkVerificationToken({ ...token, exp: token.exp + 1 }, 'salma@example.org', now), 'invalid')
  })
  it('anything else is refused without an error', () => {
    for (const bad of [undefined, null, '', 'x', 'AJFV1.7.zzz.short', {}, ['a'], 'AJFV1.7.' + 'a'.repeat(400)]) assert.equal(readVerificationToken(bad), null)
  })
})

describe('membership number', () => {
  it('is stable, unique and readable', () => {
    assert.equal(membershipNumber(12), 'AJF-0012')
    assert.equal(membershipNumber(12345), 'AJF-12345')
  })
})
