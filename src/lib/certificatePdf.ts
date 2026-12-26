import { readFile } from 'node:fs/promises'
import path from 'node:path'
import QRCode from 'qrcode'

import { CERT_FIELDS, CERT_QR, TEMPLATE, type CertField } from './certificate.ts'
import { newPdf, overlayPdf, type Mark } from './pdfOverlay.ts'
import { checkFont, letters, oneLineText, type PdfFont } from './pdfText.ts'

/** A4 landscape in points. */
const PAGE = { w: 841.89, h: 595.28 }
const kx = PAGE.w / TEMPLATE.w
const ky = PAGE.h / TEMPLATE.h
const INK = [0x09, 0x2b, 0x52] as const

/** Centred text at a measured place: made smaller until it fits, then wrapped inside the free height. */
async function write(field: CertField, value: unknown, font: PdfFont): Promise<Mark[]> {
  const s = oneLineText(value)
  if (!s) return []
  const f = CERT_FIELDS[field]
  const spacing = 'spacing' in f ? f.spacing * kx : 0
  const w = f.w * kx, h = f.h * ky, size = f.size * kx, min = f.min * kx
  let t = await letters(s, size, { font, align: 'center', spacing })
  for (let k = size - 0.7; t.w > w && k > min; k -= 0.7) t = await letters(s, k, { font, align: 'center', spacing })
  for (let k = min; t.w > w || t.h > h * 1.12; k -= 0.6) {
    t = await letters(s, Math.max(k, 4), { font, align: 'center', spacing, widthPt: w, lineHeight: 0.72 })
    if (k <= 4) break
  }
  return [{ kind: 'ink', x: (f.x + f.w / 2) * kx - t.w / 2, y: PAGE.h - f.cy * ky - t.h / 2, w: t.w, h: t.h, alpha: t.alpha, pw: t.pw, ph: t.ph, color: INK }]
}

/** The code as plain squares: sharp at any print size. */
function qrMark(url: string): Mark {
  const { size, data } = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules
  const { x, y, box, pad } = CERT_QR
  const cell = ((box - 2 * pad) * kx) / size
  const left = (x + pad) * kx, top = PAGE.h - (y + pad) * ky
  const ops = [`1 1 1 rg ${(x * kx).toFixed(2)} ${(PAGE.h - (y + box) * ky).toFixed(2)} ${(box * kx).toFixed(2)} ${(box * ky).toFixed(2)} re f`, '0.0784 0.1373 0.1020 rg']
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    if (!data[r * size + c]) continue
    let run = 1
    while (c + run < size && data[r * size + c + run]) run++
    ops.push(`${(left + c * cell).toFixed(3)} ${(top - (r + 1) * cell).toFixed(3)} ${(run * cell + 0.02).toFixed(3)} ${(cell + 0.02).toFixed(3)} re`)
    c += run - 1
  }
  return { kind: 'draw', ops: `${ops.join('\n')} f` }
}

export type CertificateText = { name: string; event: string; date: string; duration: string; reference: string; url: string }

/** The certificate as a real one-page PDF file, A4 landscape. */
export async function certificatePdf(c: CertificateText): Promise<Buffer> {
  await Promise.all([checkFont('cairo'), checkFont('dubai')])
  const jpeg = await readFile(path.join(process.cwd(), 'public', 'certificates', TEMPLATE.file))
  const marks = (await Promise.all([
    [{ kind: 'photo', x: 0, y: 0, w: PAGE.w, h: PAGE.h, jpeg, pw: TEMPLATE.w, ph: TEMPLATE.h } satisfies Mark],
    write('name', c.name, 'cairo'), write('event', c.event, 'dubai'),
    write('date', c.date, 'dubai'), write('duration', c.duration, 'dubai'), write('reference', c.reference, 'dubai'),
    [qrMark(c.url)],
  ])).flat()
  return overlayPdf(newPdf(PAGE.w, PAGE.h, `شهادة متطوع / Certificat de bénévolat ${c.reference}`), marks)
}
