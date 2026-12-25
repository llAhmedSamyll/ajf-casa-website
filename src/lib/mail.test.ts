import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'

import { isMailSetupError, mailReady, mailTestSender, sendMail } from './mail.ts'

const before = { ...process.env }
const realFetch = globalThis.fetch
afterEach(() => {
  for (const k of ['RESEND_API_KEY', 'MAIL_FROM']) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]
  globalThis.fetch = realFetch
})
const setup = (from: string) => { process.env.RESEND_API_KEY = 're_test'; process.env.MAIL_FROM = from }

describe('mail settings', () => {
  it('Resend’s test sender is not "ready": it reaches nobody but the account owner', () => {
    for (const from of ['onboarding@resend.dev', 'AJF CASA <onboarding@resend.dev>', ' Onboarding@Resend.dev ', '"onboarding@resend.dev"']) {
      setup(from)
      assert.equal(mailTestSender(), true, from)
      assert.equal(mailReady(), false, from)
    }
  })
  it('a sender on the association’s own domain is ready', () => {
    for (const from of ['AJF CASA <no-reply@mail.ajf.test>', 'no-reply@ajf.test', 'x@notresend.dev', 'resend.dev <x@ajf.test>', 'x@resend.dev.ajf.test']) {
      setup(from)
      assert.equal(mailReady(), true, from)
    }
    delete process.env.RESEND_API_KEY
    assert.equal(mailReady(), false)
  })
  it('tells a settings refusal from a passing failure', async () => {
    setup('no-reply@ajf.test')
    for (const [status, setupError] of [[401, true], [403, true], [429, false], [500, false]] as const) {
      globalThis.fetch = (async () => new Response('{"message":"x"}', { status })) as typeof fetch
      const e = await sendMail({ to: 'a@b.test', subject: 's', html: 'h' }).then(() => null, (x) => x)
      assert.equal(isMailSetupError(e), setupError, String(status))
    }
    assert.equal(isMailSetupError(new Error('The operation was aborted due to timeout')), false)
  })
})
