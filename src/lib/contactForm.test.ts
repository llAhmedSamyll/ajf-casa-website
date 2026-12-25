import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { attachmentName, attachmentType, cleanContact, contactProblem, createLimiter, MAX_ATTACHMENT_BYTES, MAX_REQUEST_BYTES } from './contactForm.ts'
import { contactHtml } from './mail.ts'

const ok = { name: 'أمينة', subject: 'سؤال', message: 'أريد معرفة مواعيد الجمعية.' }

describe('contact form', () => {
  it('accepts a normal message and names the first thing to correct', () => {
    assert.equal(contactProblem(cleanContact(ok)), null)
    assert.equal(contactProblem(cleanContact({ ...ok, name: ' ' })), 'name')
    assert.equal(contactProblem(cleanContact({ ...ok, subject: 'x' })), 'subject')
    assert.equal(contactProblem(cleanContact({ ...ok, message: 'قصير' })), 'message')
    assert.equal(contactProblem(cleanContact({ ...ok, message: 'a'.repeat(3001) })), 'message')
    assert.equal(contactProblem(cleanContact({})), 'name')
  })
  it('a name or subject cannot carry a second line or hidden direction marks', () => {
    const c = cleanContact({ ...ok, subject: 'Hi\r\nBcc: x@y.z\u202e', message: 'line 1\r\nline 2\u0000' })
    assert.equal(c.subject, 'Hi Bcc: x@y.z')
    assert.equal(c.message, 'line 1\nline 2')
  })
  it('reads the real type of the attachment, not its name', () => {
    assert.equal(attachmentType(Buffer.from('%PDF-1.7'))?.ext, 'pdf')
    assert.equal(attachmentType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.ext, 'jpg')
    assert.equal(attachmentType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]))?.ext, 'png')
    assert.equal(attachmentType(Buffer.from('RIFF0000WEBPVP8 '))?.ext, 'webp')
    for (const bad of ['MZ\u0090', '<html>', '<svg xmlns', 'PK\u0003\u0004', '', 'RIFF0000WAVE']) assert.equal(attachmentType(Buffer.from(bad, 'latin1')), null, bad)
  })
  it('gives the attachment a safe name with the real extension', () => {
    assert.equal(attachmentName('facture.pdf.exe', 'pdf'), 'facture-pdf.pdf')
    assert.equal(attachmentName('../../etc/passwd', 'png'), 'etc-passwd.png')
    assert.equal(attachmentName('\u202egpj.صورة', 'jpg'), 'gpj.jpg')
    assert.equal(attachmentName('صورة القافلة.jpeg', 'jpg'), 'صورة القافلة.jpg')
    assert.equal(attachmentName('', 'pdf'), 'attachment.pdf')
  })
  it('stays under the hosting limit of 4.5 MB', () => assert.ok(MAX_ATTACHMENT_BYTES < MAX_REQUEST_BYTES && MAX_REQUEST_BYTES < 4_500_000))
  it('slows one visitor down without blocking the others', () => {
    const allow = createLimiter(2, 1000)
    assert.deepEqual([allow('a', 0), allow('a', 1), allow('a', 2), allow('b', 2), allow('a', 1200)], [true, true, false, true, true])
  })
  it('the e-mail shows typed code as text', () => {
    const html = contactHtml({ name: '<b>x</b>', subject: '"><img src=x onerror=1>', message: '<script>1</script>' }, 'a&b.pdf')
    assert.ok(!/<script|<img|<b>x/.test(html))
    assert.ok(html.includes('&lt;script&gt;') && html.includes('a&amp;b.pdf'))
  })
})
