import { certDate, certHours } from '@/lib/certificate'
import { certificatePdf } from '@/lib/certificatePdf'
import { findCertificate } from '@/site/certificates'
import { payloadClient } from '@/site/data'
import { isLang } from '@/site/i18n'

export const dynamic = 'force-dynamic'

const text = (message: string, status: number) => new Response(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })

/** GET /ar/certificate/<code>/pdf — the certificate as a PDF file. Open to whoever has the code, like the page itself. */
export async function GET(_request: Request, { params }: { params: Promise<{ lang: string; code: string }> }) {
  const { lang, code } = await params
  const c = isLang(lang) ? await findCertificate(lang, code) : null
  if (!c || !isLang(lang)) return text('لا توجد شهادة بهذا الرمز. / Aucun certificat ne correspond à ce code.', 404)
  try {
    const file = await certificatePdf({ name: c.volunteerName ?? '', event: c.event, date: certDate(c.startsAt, c.endsAt), duration: certHours(lang, c.hours), reference: c.reference, url: c.url })
    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${/^AJF-/.test(c.reference) ? c.reference : `AJF-${c.reference}`}.pdf"`, 'Content-Length': String(file.length),
        'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      },
    })
  } catch (err) {
    ;(await payloadClient()).logger.error({ err, msg: 'certificate PDF failed' })
    return text('تعذّر إعداد الملف. أعد المحاولة بعد قليل. / Impossible de préparer le fichier. Réessayez dans un instant.', 500)
  }
}
