import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, it } from 'node:test'

import { ADMIN_EMAILS, adminRecipients } from './adminRecipients.ts'

const src = path.join(import.meta.dirname, '..')
const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f))
const read = (f: string) => readFileSync(path.join(src, f), 'utf8')

describe('adminRecipients', () => {
  const before = process.env.ADMIN_NOTIFY_EMAIL
  afterEach(() => { if (before === undefined) delete process.env.ADMIN_NOTIFY_EMAIL; else process.env.ADMIN_NOTIFY_EMAIL = before })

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
