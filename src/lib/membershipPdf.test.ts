import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, it } from 'node:test'

import { VIEWER_CSS } from './inlineViewer.ts'
import { checkFont, filledForm, readBlankForm, tickedBoxes } from './membershipPdf.ts'
import { BLANK_HTML_SHA256, BLANK_PDF_SHA256, TICK_BOXES } from './membershipPdf.layout.ts'
import { renderOfficialForm } from './officialForm.html.ts'
import { committeeOptions, languageOptions, maritalStatusOptions, skillOptions, yesNoOptions } from './officialForm.ts'
import { overlayPdf } from './pdfOverlay.ts'

const sha = (v: string | Buffer) => createHash('sha256').update(v).digest('hex')

describe('membership form PDF', () => {
  it('the blank PDF, the form page and the measured positions still belong together', async () => {
    assert.equal(sha(await readBlankForm()), BLANK_PDF_SHA256, 'the blank PDF changed: measure the boxes again')
    const html = renderOfficialForm({} as never, { memberUrl: '#', lang: 'ar' })
    const form = html.replace(VIEWER_CSS, '').match(/<style>[\s\S]*?<\/style>/)![0] + html.match(/<main[\s\S]*<\/main>/)![0]
    assert.equal(sha(form), BLANK_HTML_SHA256, 'the form page changed: print the blank PDF and measure the boxes again')
  })
  it('one position per check box, in the order of the form', () => {
    assert.equal(TICK_BOXES.length, tickedBoxes({}).length)
    assert.equal(TICK_BOXES.length, maritalStatusOptions.length + yesNoOptions.length + languageOptions.length + skillOptions.length + committeeOptions.length + 4)
    const on = tickedBoxes({ maritalStatus: maritalStatusOptions[1]!.value, languages: [languageOptions[0]!.value], formConsent: true })
    assert.deepEqual(on.flatMap((v, i) => (v ? [i] : [])), [1, 6, TICK_BOXES.length - 1])
  })
  it('the form font loads (no empty squares)', () => checkFont())
  it('the filled form is the blank form plus the answers', async () => {
    const blank = await readBlankForm()
    const empty = await filledForm({ id: 7 })
    const full = await filledForm({ id: 7, familyName: 'تجربة', firstName: 'Test', address: 'عنوان '.repeat(60), languages: languageOptions.map((o) => o.value), formConsent: true, formConsentAt: '2026-01-02T10:00:00Z' })
    for (const f of [empty, full]) {
      assert.ok(f.subarray(0, blank.length).equals(blank), 'original form untouched')
      const text = f.toString('latin1'), at = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)?.[1])
      assert.equal(text.slice(at, at + 4), 'xref')
    }
    assert.ok(full.length > empty.length)
    assert.ok(!full.toString('latin1').includes('Test'), 'answers are drawn, not stored as searchable text')
  })
  it('refuses a PDF of another kind', () => assert.throws(() => overlayPdf(Buffer.from('%PDF-1.7 other'), [])))
})
