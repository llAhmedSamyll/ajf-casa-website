import path from 'node:path'
import sharp from 'sharp'

/**
 * Text for the PDF files made on the server (membership form, certificate), drawn as sharp pictures of the letters
 * with correct Arabic joining. The hosting has no Arabic font of its own and cannot read the web-font (woff2)
 * copies there, so each font is a TTF file read from disk (next.config.ts sends them with the functions that need them).
 */
const root = process.cwd()
export const FONTS = {
  /** The membership form's own font. SIL Open Font License (public/fonts/form/OFL.txt). */
  plex: { file: path.join(root, 'src', 'assets', 'IBMPlexSansArabic-Bold.ttf'), family: 'IBM Plex Sans Arabic Bold', check: 283.7 },
  /** Names on the certificate. SIL Open Font License (public/fonts/cairo/OFL.txt). */
  cairo: { file: path.join(root, 'src', 'assets', 'Cairo-Bold.ttf'), family: 'Cairo Bold', check: 290.7 },
  /** Small text on the certificate. The comma keeps "Bold" as part of the family name, as the file spells it. Read from the npm package, never stored in this repository (see app/fonts.css). */
  dubai: { file: path.join(root, 'node_modules', 'dubai-font', 'dubai-font', 'fonts', 'Dubai-Bold.ttf'), family: 'Dubai W23 Bold,', check: 270 },
} as const
export type PdfFont = keyof typeof FONTS

const DPI = 400
const markup = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const STRONG = /[A-Za-z\u00c0-\u024f\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

export const oneLineText = (value: unknown) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()

/** Sizes in PDF points. `widthPt` wraps the text; `align: 'start'` follows the form (right edge). */
export async function letters(value: string, size: number, { font = 'plex', widthPt, align = 'start', spacing = 0, lineHeight = 0 }: { font?: PdfFont; widthPt?: number; align?: 'start' | 'center'; spacing?: number; lineHeight?: number } = {}) {
  const rtl = RTL.test(value.match(STRONG)?.[0] ?? '')
  const { data, info } = await sharp({
    text: {
      // The invisible bar gives every line the same height, whatever its letters.
      text: `<span foreground="#000000"${spacing ? ` letter_spacing="${Math.round(spacing * 1024)}"` : ''}${lineHeight ? ` line_height="${lineHeight}"` : ''}><span alpha="1">|</span>${markup(value)}${align === 'center' ? '<span alpha="1">|</span>' : ''}</span>`,
      font: `${FONTS[font].family} ${size}`, fontfile: FONTS[font].file, rgba: true, dpi: DPI,
      ...(widthPt ? { width: Math.floor((widthPt * DPI) / 72), wrap: 'word-char' as const, align: align === 'center' ? 'centre' as const : rtl ? 'left' as const : 'right' as const } : {}),
    },
  }).extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  return { alpha: data, pw: info.width, ph: info.height, w: (info.width * 72) / DPI, h: (info.height * 72) / DPI }
}

const checked = new Map<PdfFont, Promise<void>>()
/** A missing font would silently print empty squares on an official document: refuse to make the file instead. */
export function checkFont(font: PdfFont = 'plex') {
  let p = checked.get(font)
  if (!p) {
    p = letters('جمعية شباب المستقبل AJF 2026', 20, { font }).then((r) => {
      if (Math.abs(r.w - FONTS[font].check) > 4) throw new Error(`pdfText: the font ${font} did not load (width ${r.w.toFixed(1)})`)
    })
    p.catch(() => checked.delete(font))
    checked.set(font, p)
  }
  return p
}
