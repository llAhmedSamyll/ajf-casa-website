import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { orderJourney, parsePeriod, periodState, ramadanMonth } from './journey.ts'

const NOW = new Date('2026-12-24T12:00:00Z')

describe('parsePeriod', () => {
  const cases: Array<[string, { year: number; month: number | null; day: number | null; endYear?: number | null }]> = [
    ['20 مارس 2016', { year: 2016, month: 3, day: 20 }],
    ['20 mars 2016', { year: 2016, month: 3, day: 20 }],
    ['13 ديسمبر 2025', { year: 2025, month: 12, day: 13 }],
    ['13 دجنبر 2025', { year: 2025, month: 12, day: 13 }],
    ['10 يناير 2026', { year: 2026, month: 1, day: 10 }],
    ['Février 2026', { year: 2026, month: 2, day: null }],
    ['fevrier 2026', { year: 2026, month: 2, day: null }],
    ['فبراير 2026', { year: 2026, month: 2, day: null }],
    ['27 يونيو 2026', { year: 2026, month: 6, day: 27 }],
    ['11 يوليوز 2026', { year: 2026, month: 7, day: 11 }],
    ['1er août 2024', { year: 2024, month: 8, day: 1 }],
    ['٢٠ مارس ٢٠١٦', { year: 2016, month: 3, day: 20 }],
    ['شتنبر 2023', { year: 2023, month: 9, day: null }],
    ['2019', { year: 2019, month: null, day: null }],
    ['2016–2018', { year: 2016, month: null, day: null, endYear: 2018 }],
    ['March 20, 2016', { year: 2016, month: 3, day: 20 }],
  ]
  for (const [text, want] of cases) {
    it(`reads ${text}`, () => {
      const p = parsePeriod(text)
      assert.ok(p)
      assert.equal(p.year, want.year)
      assert.equal(p.month, want.month)
      assert.equal(p.day, want.day)
      if ('endYear' in want) assert.equal(p.endYear, want.endYear)
    })
  }
  it('returns null without a year', () => {
    assert.equal(parsePeriod('قريبًا'), null)
    assert.equal(parsePeriod(''), null)
    assert.equal(parsePeriod(undefined), null)
  })
  it('places Ramadan in its Gregorian month', () => {
    // Ramadan 1447 starts on 18/19 February 2026 (Umm al-Qura).
    assert.equal(ramadanMonth(2026), 2)
    assert.equal(parsePeriod('رمضان 2026')?.month, 2)
    assert.equal(parsePeriod('Ramadan 2026')?.month, 2)
  })
})

describe('periodState', () => {
  const today = '2026-12-24'
  it('past, current, upcoming', () => {
    assert.equal(periodState(parsePeriod('11 juillet 2026'), today), 'past')
    assert.equal(periodState(parsePeriod('Décembre 2026'), today), 'current')
    assert.equal(periodState(parsePeriod('24 ديسمبر 2026'), today), 'current')
    assert.equal(periodState(parsePeriod('2026'), today), 'current')
    assert.equal(periodState(parsePeriod('Janvier 2027'), today), 'upcoming')
    assert.equal(periodState(parsePeriod('2016–2018'), today), 'past')
    assert.equal(periodState(null, today), 'undated')
  })
})

describe('orderJourney', () => {
  // The seeded journey (phase 3 migration), typed in a scrambled order.
  const seeded = [
    { id: 'h', period: 'ديسمبر 2026', text: 'caravane 11' },
    { id: 'a', period: '20 مارس 2016', text: 'fondation' },
    { id: 'e', period: 'رمضان 2026', text: 'ftour' },
    { id: 'c', period: '10 يناير 2026', text: 'don du sang' },
    { id: 'g', period: '11 يوليو 2026', text: 'nettoyage' },
    { id: 'b', period: '13 ديسمبر 2025', text: 'iltifata' },
    { id: 'f', period: '27 يونيو 2026', text: 'maison de retraite' },
    { id: 'd', period: 'فبراير 2026', text: 'panier ramadan' },
  ]

  it('sorts by date whatever the typed order', () => {
    assert.deepEqual(orderJourney(seeded, { now: NOW }).map((x) => x.item.id), ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])
  })
  it('same result in French', () => {
    const fr = [
      { id: 'h', period: 'Décembre 2026' }, { id: 'a', period: '20 mars 2016' }, { id: 'e', period: 'Ramadan 2026' },
      { id: 'c', period: '10 janvier 2026' }, { id: 'g', period: '11 juillet 2026' }, { id: 'b', period: '13 décembre 2025' },
      { id: 'f', period: '27 juin 2026' }, { id: 'd', period: 'Février 2026' },
    ]
    assert.deepEqual(orderJourney(fr, { now: NOW }).map((x) => x.item.id), ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])
  })
  it('marks states from today', () => {
    const out = orderJourney([...seeded, { id: 'z', period: 'Mars 2027', text: '' }], { now: NOW })
    assert.equal(out.find((x) => x.item.id === 'h')?.state, 'current')
    assert.equal(out.find((x) => x.item.id === 'a')?.state, 'past')
    assert.equal(out.at(-1)?.item.id, 'z')
    assert.equal(out.at(-1)?.state, 'upcoming')
  })
  it('keeps undated entries after the entry typed before them', () => {
    const out = orderJourney([{ id: '2', period: '2020' }, { id: 'x', period: 'بدون تاريخ' }, { id: '1', period: '2018' }], { now: NOW })
    assert.deepEqual(out.map((o) => o.item.id), ['1', '2', 'x'])
    assert.equal(out[2]?.state, 'undated')
  })
  it('keeps the admin order for equal dates', () => {
    const out = orderJourney([{ id: 'p', period: '2020' }, { id: 'q', period: '2020' }], { now: NOW })
    assert.deepEqual(out.map((o) => o.item.id), ['p', 'q'])
  })
  it('limit keeps the most recent, with at most one upcoming entry', () => {
    const list = [...seeded, { id: 'u1', period: 'Mars 2027' }, { id: 'u2', period: 'Mai 2027' }]
    assert.deepEqual(orderJourney(list, { now: NOW, limit: 4 }).map((x) => x.item.id), ['f', 'g', 'h', 'u1'])
    assert.deepEqual(orderJourney(seeded, { now: NOW, limit: 4 }).map((x) => x.item.id), ['e', 'f', 'g', 'h'])
  })
  it('handles empty and single lists', () => {
    assert.deepEqual(orderJourney([], { now: NOW }), [])
    assert.deepEqual(orderJourney(null, { now: NOW }), [])
    assert.deepEqual(orderJourney(undefined, { now: NOW, limit: 4 }), [])
    assert.deepEqual(orderJourney([{ id: 'only', period: '2016' }], { now: NOW, limit: 4 }).map((x) => x.item.id), ['only'])
  })
})
