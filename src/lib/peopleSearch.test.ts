import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Where } from 'payload'

import { peopleSearch, phoneDigits } from './peopleSearch.ts'

/** The same matching as the database (case-insensitive "contains"; % and _ are wildcards there). */
const people = [
  { id: 1, fullName: 'خديجة الزروال', email: 'khadija@v.test', username: '212600000001' },
  { id: 2, fullName: 'Youness Tama', email: 'youness_t@v.test', username: '212661234567' },
]
const like = (value: string, q: string) => new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.'), 'i').test(value)
type Row = Record<string, string | number>
const match = (row: Row, w: Where): boolean => Object.entries(w).every(([k, v]) => {
  if (k === 'or') return (v as Where[]).some((x) => match(row, x))
  const c = v as { like?: string; equals?: unknown }
  return c.like !== undefined ? like(String(row[k]), c.like) : row[k] === c.equals
})
const find = (q: string) => { const w = peopleSearch(q); return w ? people.filter((p) => match(p, w)).map((p) => p.id) : people.map((p) => p.id) }

describe('volunteer search never returns unrelated people', () => {
  it('a text that matches nobody returns nobody', () => {
    for (const q of ['zzzznotfound', '%', '_', '%%%', '\\', '...', '+', 'test 212', 'لا أحد 600', 'no-match-2026', 'abc 0600000001', '212', '+212', '00212', '0699999999', 'nobody@v.test', '%@%', '_@_', '@'])
      assert.deepEqual(find(q), [], q)
  })
  it('real searches still work: name, e-mail, phone in any form, membership number', () => {
    for (const q of ['خديجة', 'khadija@v.test', 'KHADIJA', '0600000001', '+212 6 00 00 00 01', '00212600000001', '06.00.00.00.01', 'AJF-0001']) assert.deepEqual(find(q), [1], q)
    assert.deepEqual(find('youness_t@v.test'), [2])
    assert.deepEqual(find('Youness'), [2])
  })
  it('an empty search is no search', () => { assert.equal(peopleSearch('  '), null) })
  it('only a real phone number is read as a phone number', () => {
    assert.equal(phoneDigits('06 12 34 56 78'), '612345678')
    assert.equal(phoneDigits('Ali 0612345678'), null)
    assert.equal(phoneDigits('12'), null)
  })
})
