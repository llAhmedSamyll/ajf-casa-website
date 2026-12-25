import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { ADMIN_EMAILS, adminRecipients, contactRecipients, TEMPORARY_ADMIN_EMAIL } from './adminRecipients.ts'

const src = path.join(import.meta.dirname, '..')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f))
const read = (f: string) => readFileSync(path.join(src, f), 'utf8')

describe('adminRecipients', () => {
  const before = { ADMIN_NOTIFY_EMAIL: process.env.ADMIN_NOTIFY_EMAIL, MAIL_FROM: process.env.MAIL_FROM }
  beforeEach(() => { process.env.MAIL_FROM = 'AJF CASA <no-reply@mail.ajf.test>' })
  afterEach(() => { for (const [k, v] of Object.entries(before)) if (v === undefined) delete process.env[k]; else process.env[k] = v })

  it('temporary mode: with Resend’s test sender only one address receives anything', () => {
    process.env.ADMIN_NOTIFY_EMAIL = 'extra-env@ajf.test'
    for (const from of ['onboarding@resend.dev', 'AJF CASA <onboarding@resend.dev>', '"onboarding@resend.dev"']) {
      process.env.MAIL_FROM = from
      assert.deepEqual(adminRecipients('extra-setting@ajf.test'), ['ahmedsamywezoo@gmail.com'], from)
      assert.deepEqual(contactRecipients(), [TEMPORARY_ADMIN_EMAIL], from)
    }
  })
  it('returns to normal by itself when MAIL_FROM is a real sender', () => {
    process.env.ADMIN_NOTIFY_EMAIL = 'extra-env@ajf.test'
    process.env.MAIL_FROM = 'onboarding@resend.dev'
    assert.equal(adminRecipients().length, 1)
    process.env.MAIL_FROM = 'AJF CASA <no-reply@mail.ajf.test>'
    assert.deepEqual(adminRecipients('extra-setting@ajf.test'), [...ADMIN_EMAILS, 'extra-setting@ajf.test', 'extra-env@ajf.test'])
    assert.deepEqual(contactRecipients(), [...ADMIN_EMAILS], 'the contact form never uses the extra addresses')
  })

  it('always holds both addresses, whatever is configured', () => {
    delete process.env.ADMIN_NOTIFY_EMAIL
    assert.deepEqual(ADMIN_EMAILS, ['associationjeunessedefuture@gmail.com', 'ahmedsamywezoo@gmail.com'])
    assert.deepEqual(adminRecipients(), [...ADMIN_EMAILS])
    assert.deepEqual(adminRecipients(null, '', '  ', 'not-an-address'), [...ADMIN_EMAILS])
  })
  it('adds configured addresses without replacing or repeating', () => {
    process.env.ADMIN_NOTIFY_EMAIL = 'office@ajf.test'
    assert.deepEqual(adminRecipients('AhmedSamyWezoo@gmail.com', 'team@ajf.test'), [...ADMIN_EMAILS, 'team@ajf.test', 'office@ajf.test'])
  })
  it('every notice to the team uses it: nothing else chooses a recipient', () => {
    const others = files.filter((f) => f !== path.join('lib', 'adminRecipients.ts') && /ADMIN_NOTIFY_EMAIL\s*[|)]|process\.env\.ADMIN_NOTIFY_EMAIL/.test(read(f)))
    assert.deepEqual(others, [])
  })
  it('the addresses never reach the browser', () => {
    for (const f of files) {
      const code = read(f)
      if (/^\s*['"]use client['"]/.test(code)) assert.ok(!/adminRecipients|gmail\.com/.test(code), f)
      if (f !== path.join('lib', 'adminRecipients.ts')) assert.ok(!ADMIN_EMAILS.some((e) => code.includes(e)), `${f} repeats an address`)
    }
    assert.ok(!/adminRecipients'|from .*adminRecipients/.test(read(path.join('lib', 'contactForm.ts'))))
  })
})
