/**
 * Rules of the "Contact us" form, shared by the form (instant messages) and the server (the real check).
 * Nothing here knows who receives the message: see lib/adminRecipients.ts (server only).
 */
export const CONTACT_LIMITS = { name: [2, 80], subject: [3, 120], message: [10, 3000] } as const

/** One attachment. Hosting refuses requests above 4.5 MB, so 3 MB leaves room for the rest of the form. */
export const MAX_ATTACHMENT_BYTES = 3_000_000
export const MAX_REQUEST_BYTES = 3_300_000
export const ATTACHMENT_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp'

export type ContactProblem = 'name' | 'subject' | 'message' | 'fileSize' | 'fileType'

/** One line, no control or text-direction characters (they can forge a header or disguise a name). */
export const oneLine = (v: unknown) =>
  (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()

/** The message keeps its line breaks. */
export const manyLines = (v: unknown) =>
  (typeof v === 'string' ? v : '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, ' ').replace(/[\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{4,}/g, '\n\n\n').trim()

export type ContactFields = { name: string; subject: string; message: string }

export function cleanContact(raw: { name?: unknown; subject?: unknown; message?: unknown }): ContactFields {
  return { name: oneLine(raw.name), subject: oneLine(raw.subject), message: manyLines(raw.message) }
}

/** First thing to correct, or null. */
export function contactProblem(f: ContactFields): ContactProblem | null {
  for (const key of ['name', 'subject', 'message'] as const) {
    const [min, max] = CONTACT_LIMITS[key]
    if (f[key].length < min || f[key].length > max) return key
  }
  return null
}

const startsWith = (b: Uint8Array, bytes: number[], at = 0) => bytes.every((x, i) => b[at + i] === x)

/** The real type, read from the file's first bytes: the name and the type sent by the browser can lie. */
export function attachmentType(b: Uint8Array): { ext: 'pdf' | 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { ext: 'pdf', mime: 'application/pdf' }
  if (startsWith(b, [0xff, 0xd8, 0xff])) return { ext: 'jpg', mime: 'image/jpeg' }
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: 'png', mime: 'image/png' }
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) return { ext: 'webp', mime: 'image/webp' }
  return null
}

/** Safe name for the e-mail: letters of any language, digits, - _ and spaces; the extension comes from the real type. */
export function attachmentName(original: string, ext: string) {
  const base = oneLine(original).replace(/\.[^./\\]*$/, '').replace(/[^\p{L}\p{M}\p{N} _-]+/gu, '-').replace(/^[-\s]+|[-\s]+$/g, '').slice(0, 60).trim()
  return `${base || 'attachment'}.${ext}`
}

/**
 * Small per-visitor brake kept in memory: at most `max` tries in `windowMs`. Each server instance has its own
 * memory, so the lasting protection is the daily total kept in the operations log (endpoints/contact.ts).
 */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>()
  return (key: string, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
    if (recent.length >= max) return false
    recent.push(now)
    hits.delete(key)
    hits.set(key, recent)
    if (hits.size > 2000) hits.delete(hits.keys().next().value!)
    return true
  }
}
