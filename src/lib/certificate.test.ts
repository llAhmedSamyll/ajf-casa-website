import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'

import { CERT_FIELDS, CERT_QR, certDate, certHours, certificatePrefix, certSize, TEMPLATE } from './certificate.ts'
import { certificatePdf } from './certificatePdf.ts'
import { checkFont } from './pdfText.ts'

describe('certificate template', () => {
  it('keeps the places of the approved proof (1491 × 1055)', () => {
    assert.ok(existsSync(path.join(process.cwd(), 'public', 'certificates', TEMPLATE.file)))
    assert.deepEqual([TEMPLATE.w, TEMPLATE.h], [1491, 1055])
    const box = (k: keyof typeof CERT_FIELDS) => [CERT_FIELDS[k].x, CERT_FIELDS[k].w, CERT_FIELDS[k].size]
    assert.deepEqual(box('name'), [250, 1491 - 500, 58])
    assert.deepEqual(box('event'), [250, 1491 - 500, 38])
    assert.deepEqual(box('date'), [230, 620, 30])
    assert.deepEqual(box('duration'), [230, 620, 30])
    assert.deepEqual(box('reference'), [705, 312, 28])
    assert.equal(CERT_FIELDS.reference.spacing, 2)
    // The proof gives the top of a one-line box; the middle of that line is what stays fixed.
    for (const [k, top] of [['name', 500], ['event', 685], ['date', 751], ['duration', 799], ['reference', 936]] as const)
      assert.ok(Math.abs(CERT_FIELDS[k].cy - (top + CERT_FIELDS[k].size * 0.575)) <= 1.5, k)
    assert.equal(CERT_QR.box, 125 + 2 * CERT_QR.pad)
    assert.equal(1491 - CERT_QR.x - CERT_QR.box, 248)
    assert.equal(1055 - CERT_QR.y - CERT_QR.box, 52)
  })
  it('writes dates and numbers the French way in both languages', () => {
    assert.equal(certDate('2027-01-15T09:00:00Z'), '15/01/2027')
    assert.equal(certDate('2027-01-15T09:00:00Z', '2027-01-15T15:00:00Z'), '15/01/2027')
    assert.equal(certDate('2027-01-15T09:00:00Z', '2027-01-17T15:00:00Z'), '15/01/2027 – 17/01/2027')
    assert.equal(certDate(null), '')
    assert.deepEqual([1, 1.5, 2, 2.5, 8].map((h) => certHours('fr', h)), ['1 heure', '1,5 heure', '2 heures', '2,5 heures', '8 heures'])
    assert.deepEqual([1, 2, 2.5, 8, 12].map((h) => certHours('ar', h)), ['ساعة واحدة', 'ساعتان', '2,5 ساعة', '8 ساعات', '12 ساعة'])
  })
  it('numbers by the year of the activity', () => {
    assert.equal(certificatePrefix('2027-01-15T09:00:00Z'), 'AJF-2027-')
    assert.match(certificatePrefix(null), /^AJF-20\d\d-$/)
  })
  it('long texts get smaller instead of leaving their place', () => {
    assert.equal(certSize('name', 'Ahmed Samy'), 58)
    assert.ok(certSize('name', 'x'.repeat(40)) < 58)
    const size = certSize('event', 'x'.repeat(150))
    assert.ok(Math.ceil((150 * 0.56 * size) / 991) * size * 1.2 <= CERT_FIELDS.event.h)
  })
})

describe('certificate PDF', () => {
  it('its two fonts load (no empty squares, no other font)', () => Promise.all([checkFont('cairo'), checkFont('dubai')]).then(() => undefined))
  it('is one A4 landscape page', async () => {
    const pdf = await certificatePdf({ name: 'اسم تجريبي', event: 'Test & <b>', date: '15/01/2027', duration: '8 ساعات', reference: 'AJF-2027-0001', url: 'https://example.test/ar/certificate/ABCDEFGH23' })
    const text = pdf.toString('latin1')
    assert.ok(text.startsWith('%PDF-1.4'))
    assert.match(text, /\/MediaBox \[0 0 841\.89 595\.28\]/)
    assert.equal(text.match(/\/Count (\d+)/)![1], '1')
    const at = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)![1])
    assert.equal(text.slice(at, at + 4), 'xref')
  })
})
