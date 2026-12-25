import path from 'node:path'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

import { CONSENT_DATE_BOX, FEE_YEAR_BOX, PHOTO_BOX, REF_BOXES, TICK_BOXES, VALUE_BOXES, type Box } from './membershipPdf.layout.ts'
import { label, numericDate } from './officialForm.html.ts'
import { committeeOptions, educationLevelOptions, languageOptions, maritalStatusOptions, skillOptions, yesNoOptions, type Option } from './officialForm.ts'
import { overlayPdf, type Mark } from './pdfOverlay.ts'

/**
 * The membership form as a real PDF file (Ahmed's decision, 2026-12-25):
 *  - visitor, or anyone who is not a signed-in member: the blank form;
 *  - signed-in member (منخرط): the SAME form with their registered answers in its boxes.
 * The blank PDF is the base in both cases, so the two can never differ. No browser and no extra package.
 *
 * The answers are drawn with the form's own font, shipped in src/assets (IBM Plex Sans Arabic Bold, SIL Open
 * Font License, see public/fonts/form/OFL.txt): the hosting has no Arabic font of its own, and the web-font
 * (woff2) copies cannot be read there.
 */
export const BLANK_FORM_FILE = 'ajf-casa-adhesion.pdf'
const FONT = path.join(process.cwd(), 'src', 'assets', 'IBMPlexSansArabic-Bold.ttf')
const FAMILY = 'IBM Plex Sans Arabic Bold'
const DPI = 400

const PEN = [0x0b, 0x2c, 0x6f] as const
const INK = [0x14, 0x23, 0x1a] as const
const MUTED = [0x55, 0x65, 0x5b] as const

export const readBlankForm = () => readFile(path.join(process.cwd(), 'public', 'forms', BLANK_FORM_FILE))

const markup = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const STRONG = /[A-Za-z\u00c0-\u024f\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

async function letters(value: string, size: number, widthPt?: number) {
  const rtl = RTL.test(value.match(STRONG)?.[0] ?? '')
  const { data, info } = await sharp({
    text: {
      // The invisible bar gives every line the same height, whatever its letters.
      text: `<span foreground="#000000"><span alpha="1">|</span>${markup(value)}</span>`,
      font: `${FAMILY} ${size}`, fontfile: FONT, rgba: true, dpi: DPI,
      ...(widthPt ? { width: Math.floor((widthPt * DPI) / 72), wrap: 'word-char' as const, align: rtl ? 'left' as const : 'right' as const } : {}),
    },
  }).extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  return { alpha: data, pw: info.width, ph: info.height, w: (info.width * 72) / DPI, h: (info.height * 72) / DPI }
}

let fontChecked: Promise<void> | null = null
/** A missing font would silently print empty squares on an official form: refuse to make the file instead. */
export function checkFont() {
  fontChecked ??= letters('جمعية شباب المستقبل AJF 2026', 20).then((r) => {
    if (Math.abs(r.w - FONT_CHECK_WIDTH) > 4) throw new Error(`membershipPdf: the form's font did not load (width ${r.w.toFixed(1)})`)
  })
  fontChecked.catch(() => { fontChecked = null })
  return fontChecked
}
export const FONT_CHECK_WIDTH = 283.7

/** Text inside a box, starting from its right edge (the form is Arabic); long answers get smaller, then wrap. */
async function write(value: unknown, box: Box, size: number, color: readonly [number, number, number] = PEN, maxHeight = 17): Promise<Mark[]> {
  const s = String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!s) return []
  const [x, y, w, h] = box
  let t = await letters(s, size)
  for (let k = size - 0.7; t.w > w && k > size * 0.75; k -= 0.7) t = await letters(s, k)
  for (let k = size * 0.75; t.w > w || t.h > maxHeight; k -= 0.6) {
    t = await letters(s, Math.max(k, 3), w)
    if (k <= 3) break
  }
  return [{ kind: 'ink', x: x + w - t.w, y: y + h / 2 - t.h / 2, w: t.w, h: t.h, alpha: t.alpha, pw: t.pw, ph: t.ph, color }]
}

const rgb = (c: readonly number[]) => c.map((v) => (v / 255).toFixed(4)).join(' ')
function rounded(x: number, y: number, w: number, h: number, r: number) {
  const k = r * 0.5523, f = (...v: number[]) => v.map((a) => a.toFixed(2)).join(' ')
  return `${f(x + r, y)} m ${f(x + w - r, y)} l ${f(x + w - r + k, y, x + w, y + r - k, x + w, y + r)} c ${f(x + w, y + h - r)} l ${f(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)} c ${f(x + r, y + h)} l ${f(x + r - k, y + h, x, y + h - r + k, x, y + h - r)} c ${f(x, y + r)} l ${f(x, y + r - k, x + r - k, y, x + r, y)} c h`
}
function tick([x, y, w, h]: Box): Mark {
  const s = 10.2 / 16, ox = x + (w - 10.2) / 2, oy = y + (h + 10.2) / 2
  const at = (a: number, b: number) => `${(ox + a * s).toFixed(2)} ${(oy - b * s).toFixed(2)}`
  return { kind: 'draw', ops: `${rgb([0xee, 0xf2, 0xfb])} rg ${rgb(PEN)} RG 0.9 w ${rounded(x + 0.45, y + 0.45, w - 0.9, h - 0.9, 1.9)} B 1.53 w 1 J 1 j ${at(3.2, 8.6)} m ${at(6.2, 11.6)} l ${at(12.8, 4.6)} l S` }
}
const blankOut = ([x, y, w, h]: Box): Mark => ({ kind: 'draw', ops: `1 1 1 rg ${x} ${y} ${w} ${h} re f` })

/** The frame shows the photo as the form page does: filled, slightly above the middle. */
async function photoMark(bytes: Buffer): Promise<Mark> {
  const [bx, by, bw, bh] = PHOTO_BOX
  const x = bx + 1, y = by + 1, w = bw - 2, h = bh - 2
  const pw = Math.round((w * 300) / 72), ph = Math.round((h * 300) / 72)
  const { data, info } = await sharp(bytes).rotate().resize({ width: pw, height: ph, fit: 'outside' }).flatten({ background: '#ffffff' }).toColourspace('srgb').toBuffer({ resolveWithObject: true })
  const jpeg = await sharp(data).extract({ left: Math.round((info.width - pw) / 2), top: Math.round((info.height - ph) * 0.3), width: pw, height: ph }).jpeg({ quality: 86 }).toBuffer()
  return { kind: 'photo', x, y, w, h, jpeg, pw, ph, clip: rounded(x, y, w, h, 5) }
}

/** Which check boxes are ticked, in the order of TICK_BOXES. */
export function tickedBoxes(v: Record<string, unknown>): boolean[] {
  const on = (opts: Option[], chosen: unknown) => {
    const set = new Set(Array.isArray(chosen) ? chosen.map(String) : chosen ? [String(chosen)] : [])
    return opts.map((o) => set.has(o.value))
  }
  return [
    ...on(maritalStatusOptions, v.maritalStatus), ...on(yesNoOptions, v.priorMembership), ...on(languageOptions, v.languages),
    ...on(skillOptions, v.skills), ...on(committeeOptions, v.committees),
    Boolean(v.fileIdCopy), Boolean(v.filePhotos), Boolean(v.feePaidYear), Boolean(v.formConsent),
  ]
}

/** The member's own form. `v` is the record as the member may read it (the national ID stays masked). */
export async function filledForm(v: Record<string, unknown> & { id: number }, photo?: Buffer | null): Promise<Buffer> {
  await checkFont()
  const sent = numericDate(v.membershipSubmittedAt ?? v.formConsentAt)
  const prior = v.priorMembership === 'yes' ? [v.priorMembershipWhen, v.priorMembershipName].filter(Boolean).join(' — ') : ''
  const B = VALUE_BOXES
  const marks = (await Promise.all([
    photo ? photoMark(photo).then((m) => [m]) : [],
    [blankOut(REF_BOXES[0]), blankOut(REF_BOXES[1])],
    write(`AJF-${String(v.id).padStart(5, '0')}`, [REF_BOXES[0][0] - 40, REF_BOXES[0][1], REF_BOXES[0][2] + 40, REF_BOXES[0][3]], 8.4, INK),
    write(sent || '—', [REF_BOXES[1][0] - 16, REF_BOXES[1][1], REF_BOXES[1][2] + 16, REF_BOXES[1][3]], 8.4, INK),
    write(v.familyName, B.familyName, 10.6), write(v.firstName, B.firstName, 10.6),
    write(label(educationLevelOptions, v.educationLevel), B.educationLevel, 10.6), write(v.specialization, B.specialization, 10.6),
    write(v.profession, B.profession, 10.6), write(v.nationalId, B.nationalId, 10.6),
    write(v.address, B.address, 10.6), write(v.email, B.email, 10.6),
    write(prior, B.prior, 10.6), write(v.otherSkills, B.otherSkills, 10.6), write(sent, B.date, 10.6),
    tickedBoxes(v).flatMap((yes, i) => (yes ? [tick(TICK_BOXES[i]!)] : [])),
    v.feePaidYear ? write(`\u200f— ${v.feePaidYear}`, FEE_YEAR_BOX, 9.6) : [],
    v.formConsent && v.formConsentAt ? write(`وافق إلكترونياً بتاريخ ${numericDate(v.formConsentAt)}`, CONSENT_DATE_BOX, 7.8, MUTED) : [],
  ])).flat()
  return overlayPdf(await readBlankForm(), marks)
}
