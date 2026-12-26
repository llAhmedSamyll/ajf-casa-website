import { arHours, dayKey, type Lang } from '../site/i18n.ts'

/**
 * The volunteer certificate: a fixed picture (public/certificates/ajf-casa-certificate.jpg, supplied by the
 * association) with the person's details written on it. This file holds the measured places, so the page on
 * screen, its print and the PDF file (lib/certificatePdf.ts) always agree.
 *
 * All numbers are pixels of the 1491 × 1055 picture, from Ahmed's brief of 2026-12-26 (AJF-CERTIFICATE-PROOF.html).
 */
export const TEMPLATE = { file: 'ajf-casa-certificate.jpg', w: 1491, h: 1055 } as const

/** `cy` is the middle of the first-line box of the proof; longer texts get smaller, then wrap around that middle. */
export const CERT_FIELDS = {
  name: { x: 250, w: 991, cy: 533, h: 128, size: 58, min: 40 },
  event: { x: 250, w: 991, cy: 707, h: 58, size: 38, min: 25 },
  date: { x: 230, w: 620, cy: 768, h: 40, size: 30, min: 22 },
  duration: { x: 230, w: 620, cy: 816, h: 40, size: 30, min: 22 },
  reference: { x: 705, w: 312, cy: 952, h: 44, size: 28, min: 20, spacing: 2 },
} as const
export type CertField = keyof typeof CERT_FIELDS

/** White square with the code inside: 125 px plus a margin of 8 px all around, right 248, bottom 52. */
export const CERT_QR = { x: 1491 - 248 - 141, y: 1055 - 52 - 141, box: 141, pad: 8 } as const
export const CERT_INK = '#092B52'

const pad = (v: string) => v.split('-').reverse().join('/')
/** French form in both languages: 15/01/2027, or "15/01/2027 – 17/01/2027" when it lasts several days (Moroccan days). */
export function certDate(start?: string | null, end?: string | null) {
  if (!start) return ''
  const a = dayKey(start), b = end ? dayKey(end) : a
  return a === b ? pad(a) : `${pad(a)} – ${pad(b)}`
}

/** French number form: 2,5. */
export function certHours(lang: Lang, hours: number) {
  const n = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(hours)
  if (lang === 'fr') return `${n} heure${hours >= 2 ? 's' : ''}`
  return Number.isInteger(hours) ? arHours(hours, n) : `${n} ساعة`
}

/** Size for the page on screen: letters average about half their size in width. The PDF measures the real width. */
export function certSize(field: CertField, text: string) {
  const f = CERT_FIELDS[field]
  const one = f.w / (Math.max(1, text.length) * 0.56)
  if (one >= f.min) return Math.min(f.size, Math.floor(one * 10) / 10)
  // More than one line: as large as the free height allows.
  let size: number = f.min
  while (size > 12 && Math.ceil((text.length * 0.56 * size) / f.w) * size * 1.2 > f.h) size -= 1
  return size
}

/** "AJF-2027-0001": year of the activity, then a number that restarts each year. Stored once, never recalculated. */
export const certificatePrefix = (startsAt?: string | null) => `AJF-${dayKey(startsAt || new Date()).slice(0, 4)}-`
