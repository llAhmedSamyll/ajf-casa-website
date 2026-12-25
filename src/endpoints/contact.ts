import { APIError, type Endpoint } from 'payload'

import { contactRecipients } from '../lib/adminRecipients.ts'
import { audit } from '../lib/audit.ts'
import { attachmentName, attachmentType, cleanContact, contactProblem, createLimiter, MAX_ATTACHMENT_BYTES, MAX_REQUEST_BYTES, type ContactProblem } from '../lib/contactForm.ts'
import { contactHtml, isMailSetupError, mailConfigured, sendMail } from '../lib/mail.ts'

/** Same visitor: 5 messages in 10 minutes. Whole site: 40 in 24 hours, so spam cannot use up the e-mail quota that address confirmations need. */
const allowVisitor = createLimiter(5, 10 * 60_000)
export const DAILY_TOTAL = 40

const problems: Record<ContactProblem, string> = {
  name: 'اكتب اسمك (من 2 إلى 80 حرفًا). / Indiquez votre nom (2 à 80 caractères).',
  subject: 'اكتب الموضوع (من 3 إلى 120 حرفًا). / Indiquez l’objet (3 à 120 caractères).',
  message: 'اكتب رسالتك (من 10 إلى 3000 حرف). / Écrivez votre message (10 à 3000 caractères).',
  fileSize: 'حجم المرفق يتجاوز 3 ميغابايت. / La pièce jointe dépasse 3 Mo.',
  fileType: 'المرفق يجب أن يكون PDF أو صورة JPG أو PNG أو WebP. / Pièce jointe : PDF ou image JPG, PNG, WebP.',
}
const fail = (message: string, status = 400) => new APIError(message, status, undefined, true)

/** The form is posted by this site's own pages only. */
function sameSite(headers: Headers) {
  const site = headers.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  const origin = headers.get('origin')
  if (!origin) return false
  try { return new URL(origin).host === (headers.get('x-forwarded-host') ?? headers.get('host')) } catch { return false }
}

/**
 * POST /api/contact — the "Contact us" form (name, subject, message, optional attachment), sent as one
 * e-mail to the team's addresses. Nothing is stored: neither the message nor the file. Success is
 * answered only when the e-mail provider has accepted the message; otherwise the visitor is told and
 * keeps the text. The operations log records only that a message was sent, without its content or sender.
 */
export const contactEndpoint: Endpoint = {
  path: '/contact',
  method: 'post',
  handler: async (req) => {
    if (!sameSite(req.headers)) throw fail('طلب غير صالح. / Requête invalide.', 403)
    if (Number(req.headers.get('content-length') ?? 0) > MAX_REQUEST_BYTES) throw fail(problems.fileSize, 413)

    const form = await Promise.resolve(req.formData?.()).catch(() => null)
    if (!form) throw fail('تعذّرت قراءة الرسالة. / Message illisible.')
    // Hidden field that people never see: a filled one is a robot. It gets a normal answer and nothing is sent.
    if (String(form.get('website') ?? '')) return Response.json({ ok: true })

    const fields = cleanContact({ name: form.get('name'), subject: form.get('subject'), message: form.get('message') })
    const problem = contactProblem(fields)
    if (problem) throw fail(problems[problem])

    let attachment: { filename: string; content: string } | undefined
    const file = form.get('file')
    if (file && typeof file !== 'string' && file.size > 0) {
      if (file.size > MAX_ATTACHMENT_BYTES) throw fail(problems.fileSize, 413)
      const bytes = Buffer.from(await file.arrayBuffer())
      const type = attachmentType(bytes)
      if (!type) throw fail(problems.fileType)
      attachment = { filename: attachmentName(file.name, type.ext), content: bytes.toString('base64') }
    }

    const busy = 'وصلنا عدد كبير من الرسائل. حاول لاحقًا أو راسلنا على واتساب. / Trop de messages reçus. Réessayez plus tard ou écrivez-nous sur WhatsApp.'
    const ip = (req.headers.get('x-forwarded-for')?.split(',')[0] ?? req.headers.get('x-real-ip') ?? '').trim() || 'unknown'
    if (!allowVisitor(ip)) throw fail(busy, 429)
    const off = 'الإرسال غير متاح حاليًا. راسلنا على واتساب أو بالبريد. / L’envoi n’est pas disponible pour le moment. Écrivez-nous sur WhatsApp ou par e-mail.'
    if (!mailConfigured()) throw fail(off, 503)
    const { totalDocs } = await req.payload.count({
      collection: 'audit-logs', overrideAccess: true,
      where: { and: [{ action: { equals: 'contact.sent' } }, { createdAt: { greater_than: new Date(Date.now() - 86_400_000).toISOString() } }] },
    })
    if (totalDocs >= DAILY_TOTAL) throw fail(busy, 429)

    try {
      await sendMail({
        to: contactRecipients(),
        subject: `رسالة من الموقع / Message du site — ${fields.subject}`,
        html: contactHtml(fields, attachment?.filename),
        text: `${fields.name}\n${fields.subject}\n\n${fields.message}`,
        attachments: attachment ? [attachment] : undefined,
        timeoutMs: 20_000, // an attachment takes longer than a short notice
      })
    } catch (err) {
      req.payload.logger.error({ err, msg: 'contact form: message not sent' })
      if (isMailSetupError(err)) throw fail(off, 503) // "try again" would be untrue
      throw fail('لم تُرسل الرسالة. نصك ما زال هنا: أعد المحاولة أو راسلنا على واتساب. / Le message n’est pas parti. Votre texte est toujours là : réessayez ou écrivez-nous sur WhatsApp.', 502)
    }
    await audit(req, { action: 'contact.sent', summary: attachment ? 'with attachment' : undefined })
    return Response.json({ ok: true })
  },
}
