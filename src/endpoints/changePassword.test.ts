// The change-password endpoint, run against a stand-in for Payload (no database needed).
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { changePasswordEndpoint } from './volunteer.ts'

type Call = { op: string; args: Record<string, unknown> }

function fakeReq(opts: { user?: unknown; body?: unknown; loginError?: string } = {}) {
  const calls: Call[] = []
  const payload = {
    findByID: async (args: Record<string, unknown>) => { calls.push({ op: 'findByID', args }); return { id: args.id, email: 'me@example.org', username: '212600000000' } },
    login: async (args: Record<string, unknown>) => {
      calls.push({ op: 'login', args })
      if (opts.loginError) { const e = new Error('x'); e.name = opts.loginError; throw e }
      return { token: 't' }
    },
    update: async (args: Record<string, unknown>) => { calls.push({ op: 'update', args }); return { id: args.id } },
    create: async (args: Record<string, unknown>) => { calls.push({ op: 'create', args }); return {} },
    logger: { error: () => {} },
  }
  const req = {
    user: opts.user === undefined ? { collection: 'volunteers', id: 7 } : opts.user,
    payload, context: {} as Record<string, unknown>,
    json: async () => opts.body ?? {},
  }
  return { req, calls }
}

const run = async (req: unknown) => {
  const res = (await changePasswordEndpoint.handler(req as never)) as Response
  return { status: res.status, body: (await res.json()) as { ok: boolean; code?: string }, headers: res.headers }
}
const good = { current: 'old-password-1', password: 'new-password-1', confirm: 'new-password-1' }

describe('POST /api/volunteers/change-password', () => {
  it('changes the signed-in volunteer\'s own password after checking the current one', async () => {
    const { req, calls } = fakeReq({ body: { ...good, id: 99, user: 99 } })
    const r = await run(req)
    assert.equal(r.status, 200)
    assert.deepEqual(r.body, { ok: true })
    const login = calls.find((c) => c.op === 'login')!
    assert.deepEqual((login.args.data as Record<string, unknown>), { email: 'me@example.org', password: 'old-password-1' })
    const update = calls.find((c) => c.op === 'update')!
    assert.equal(update.args.id, 7, 'the id comes from the session, never from the request body')
    assert.deepEqual(update.args.data, { password: 'new-password-1' })
    assert.equal(req.context.passwordChangeVerified, true)
    assert.equal(r.headers.get('Cache-Control'), 'no-store')
  })
  it('never returns a password', async () => {
    const { req } = fakeReq({ body: good })
    const r = await run(req)
    assert.ok(!JSON.stringify(r.body).includes('password-1'))
  })
  it('wrong current password: no change', async () => {
    const { req, calls } = fakeReq({ body: good, loginError: 'AuthenticationError' })
    const r = await run(req)
    assert.equal(r.status, 400); assert.equal(r.body.code, 'wrong')
    assert.ok(!calls.some((c) => c.op === 'update'))
  })
  it('locked account after too many tries: no change', async () => {
    const { req, calls } = fakeReq({ body: good, loginError: 'LockedAuth' })
    const r = await run(req)
    assert.equal(r.status, 429); assert.equal(r.body.code, 'locked')
    assert.ok(!calls.some((c) => c.op === 'update'))
  })
  it('server-side rules: length, confirmation, same password, missing current', async () => {
    for (const [body, code] of [
      [{ ...good, password: 'short', confirm: 'short' }, 'short'],
      [{ ...good, password: 'x'.repeat(129), confirm: 'x'.repeat(129) }, 'short'],
      [{ ...good, confirm: 'other-password' }, 'mismatch'],
      [{ current: 'same-password', password: 'same-password', confirm: 'same-password' }, 'same'],
      [{ ...good, current: '' }, 'wrong'],
    ] as const) {
      const { req, calls } = fakeReq({ body })
      const r = await run(req)
      assert.equal(r.status, 400, code); assert.equal(r.body.code, code)
      assert.ok(!calls.some((c) => c.op === 'login' || c.op === 'update'))
    }
  })
  it('visitors and staff sessions cannot use it', async () => {
    for (const user of [null, { collection: 'users', id: 1, role: 'admin' }]) {
      const { req, calls } = fakeReq({ user, body: good })
      const r = await run(req)
      assert.equal(r.status, 401); assert.equal(r.body.code, 'signin')
      assert.equal(calls.length, 0)
    }
  })
})
