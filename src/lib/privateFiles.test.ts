import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { privateFileHeaders, volunteerFileDeleteAccess, volunteerFileReadAccess } from './privateFiles.ts'

const volunteer = (id: number) => ({ collection: 'volunteers', id })
const staff = (role: string) => ({ collection: 'users', id: 1, role })

describe('volunteer files: who can read', () => {
  it('a volunteer reads only their own files', () => {
    assert.deepEqual(volunteerFileReadAccess(volunteer(7)), { owner: { equals: 7 } })
    assert.deepEqual(volunteerFileReadAccess(volunteer(8)), { owner: { equals: 8 } })
  })
  it('visitors read nothing', () => {
    assert.equal(volunteerFileReadAccess(null), false)
    assert.equal(volunteerFileReadAccess(undefined), false)
  })
  it('the existing team access stays (admins, volunteer managers)', () => {
    assert.equal(volunteerFileReadAccess(staff('admin')), true)
    assert.equal(volunteerFileReadAccess(staff('volunteerManager')), true)
  })
  it('a content editor is not part of it', () => {
    assert.equal(volunteerFileReadAccess(staff('editor')), false)
  })
  it('a volunteer session claiming a team role is still only a volunteer', () => {
    assert.deepEqual(volunteerFileReadAccess({ collection: 'volunteers', id: 9, role: 'admin' }), { owner: { equals: 9 } })
  })
})

describe('volunteer files: who can delete', () => {
  it('owner or admin only', () => {
    assert.deepEqual(volunteerFileDeleteAccess(volunteer(7)), { owner: { equals: 7 } })
    assert.equal(volunteerFileDeleteAccess(staff('admin')), true)
    assert.equal(volunteerFileDeleteAccess(staff('volunteerManager')), false)
    assert.equal(volunteerFileDeleteAccess(null), false)
  })
})

describe('private file response headers', () => {
  it('never cached, indexed, sniffed or embedded elsewhere', () => {
    const h = privateFileHeaders({ headers: new Headers({ 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000' }) })
    assert.equal(h.get('Cache-Control'), 'private, no-store, max-age=0')
    assert.equal(h.get('X-Robots-Tag'), 'noindex, nofollow')
    assert.equal(h.get('X-Content-Type-Options'), 'nosniff')
    assert.equal(h.get('Cross-Origin-Resource-Policy'), 'same-origin')
    assert.equal(h.get('Content-Type'), 'image/webp')
  })
})
