import type { Where } from 'payload'

/** % and _ match anything in a database text search (and \ escapes): typed by a person they are never meant that way. */
export const plainText = (q: string) => q.replace(/[%_\\]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * A typed phone number as it is stored ("212612345678"), or null when the text is not a phone number: only digits
 * and the usual separators count, so a name or a code that merely contains digits never matches somebody's phone.
 */
export function phoneDigits(q: string): string | null {
  if (!/^[+\d][\d\s().+-]*$/.test(q.trim())) return null
  const d = q.replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '')
  // The country code alone is in every number, so it finds nobody in particular.
  return d.length >= 3 && d !== '212' ? d : null
}

/** Nobody: used when the text typed cannot match anyone (only symbols, for example). */
const NOBODY: Where = { id: { equals: 0 } }

/**
 * Search used by the volunteers and members pages: name, e-mail, phone or membership number. null means "no search"; a text that
 * matches nobody returns nobody, never the whole list.
 */
export function peopleSearch(q: string): Where | null {
  if (!q.trim()) return null
  const number = q.trim().match(/^AJF-0*(\d{1,9})$/i)?.[1] // membership number
  if (number) return { id: { equals: Number(number) } }
  const phone = phoneDigits(q)
  if (phone) return { username: { like: phone } }
  const words = plainText(q)
  if (!/[\p{L}\p{N}]/u.test(words)) return NOBODY
  // An underscore is a normal character in an e-mail address: search it as typed, then as an exact address.
  if (q.includes('@')) return { or: [{ email: { equals: q.trim().toLowerCase() } }, ...(words === q.trim() ? [{ email: { like: words } }] : [])] }
  return { or: [{ fullName: { like: words } }, { email: { like: words } }] }
}
