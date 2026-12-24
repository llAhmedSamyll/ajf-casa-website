import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { PASSWORD_MAX, PASSWORD_MIN, passwordChangeProblem, passwordLengthOk } from './password.ts'

describe('password rule (same as registration)', () => {
  it('8 to 128 characters', () => {
    assert.equal(PASSWORD_MIN, 8)
    assert.equal(PASSWORD_MAX, 128)
    assert.equal(passwordLengthOk('1234567'), false)
    assert.equal(passwordLengthOk('12345678'), true)
    assert.equal(passwordLengthOk('x'.repeat(128)), true)
    assert.equal(passwordLengthOk('x'.repeat(129)), false)
    assert.equal(passwordLengthOk(12345678), false)
    assert.equal(passwordLengthOk(undefined), false)
  })
})

describe('change-password request checks', () => {
  const ok = { current: 'old-password', password: 'new-password-1', confirm: 'new-password-1' }
  it('accepts a valid change', () => assert.equal(passwordChangeProblem(ok), null))
  it('needs the current password', () => {
    assert.equal(passwordChangeProblem({ ...ok, current: '' }), 'missing')
    assert.equal(passwordChangeProblem({ ...ok, current: undefined }), 'missing')
    assert.equal(passwordChangeProblem({ ...ok, current: 'x'.repeat(200) }), 'missing')
  })
  it('rejects a short or long new password', () => {
    assert.equal(passwordChangeProblem({ ...ok, password: 'short', confirm: 'short' }), 'short')
    assert.equal(passwordChangeProblem({ ...ok, password: 'x'.repeat(129), confirm: 'x'.repeat(129) }), 'short')
    assert.equal(passwordChangeProblem({ ...ok, password: ['array'], confirm: ['array'] }), 'short')
  })
  it('needs a matching confirmation', () => assert.equal(passwordChangeProblem({ ...ok, confirm: 'different-1' }), 'mismatch'))
  it('refuses the same password', () => assert.equal(passwordChangeProblem({ current: 'same-password', password: 'same-password', confirm: 'same-password' }), 'same'))
})
