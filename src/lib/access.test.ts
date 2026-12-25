import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { describe, it } from 'node:test'

// Next resolves "next/cache" by itself; plain Node needs the file name.
registerHooks({ resolve: (name, context, next) => next(name === 'next/cache' ? 'next/cache.js' : name, context) })
const { News, Opportunities, Pages, Partners, Projects } = await import('../collections/content.ts')
const { Media, PrivateFiles, VolunteerFiles } = await import('../collections/files.ts')
const { Users } = await import('../collections/Users.ts')
const { Volunteers } = await import('../collections/Volunteers.ts')

const team = (role: string, id = 1) => ({ collection: 'users', role, id })
const people = { admin: team('admin'), manager: team('volunteerManager', 2), manager2: team('volunteerManager', 3), editor: team('editor', 4), volunteer: { collection: 'volunteers', id: 1, role: 'admin' }, visitor: null }
type Op = 'create' | 'read' | 'update' | 'delete'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const may = async (c: any, op: Op, user: unknown) => (await c.access[op]({ req: { user }, id: undefined })) === true

describe('roles, as enforced on the server', () => {
  it('website content: administrators and editors write; only an administrator deletes', async () => {
    for (const c of [Projects, News, Pages, Partners]) for (const [who, user] of Object.entries(people)) {
      const writes = who === 'admin' || who === 'editor'
      assert.equal(await may(c, 'create', user), writes, `${c.slug} create ${who}`)
      assert.equal(await may(c, 'update', user), writes, `${c.slug} update ${who}`)
      assert.equal(await may(c, 'delete', user), who === 'admin', `${c.slug} delete ${who}`)
      assert.equal(await may(c, 'read', user), writes, `${c.slug} unpublished ${who}`)
    }
  })
  it('opportunities: administrators and every volunteer manager, not editors', async () => {
    for (const [who, user] of Object.entries(people)) {
      const works = who === 'admin' || who.startsWith('manager')
      for (const op of ['create', 'update', 'read'] as const) assert.equal(await may(Opportunities, op, user), works, `${op} ${who}`)
      assert.equal(await may(Opportunities, 'delete', user), who === 'admin', `delete ${who}`)
    }
  })
  it('images: a volunteer manager adds a cover but does not edit the library; only an administrator deletes', async () => {
    assert.equal(await may(Media, 'create', people.manager), true)
    assert.equal(await may(Media, 'update', people.manager), false)
    assert.equal(await may(Media, 'update', people.editor), true)
    for (const [who, user] of Object.entries(people)) assert.equal(await may(Media, 'delete', user), who === 'admin', who)
    assert.equal(await may(Media, 'create', people.volunteer), false)
  })
  it('people and their documents: never editors, never a volunteer for someone else', async () => {
    for (const c of [Volunteers, VolunteerFiles]) {
      for (const who of ['admin', 'manager', 'manager2'] as const) assert.equal(await may(c, 'read', people[who]), true, `${c.slug} ${who}`)
      for (const who of ['editor', 'volunteer', 'visitor'] as const) assert.equal(await may(c, 'read', people[who]), false, `${c.slug} ${who}`)
    }
  })
  it('team accounts and private files: administrators only', async () => {
    for (const [who, user] of Object.entries(people)) for (const op of ['create', 'delete'] as const) {
      assert.equal(await may(Users, op, user), who === 'admin', `users ${op} ${who}`)
      assert.equal(await may(PrivateFiles, op, user), who === 'admin', `private-files ${op} ${who}`)
    }
  })
})
