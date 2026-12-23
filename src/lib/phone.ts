/**
 * Phone numbers are stored as digits with the country code (Moroccan 06/07/05 numbers become 2126…).
 * The same form is the volunteer's login name, so "0612345678", "+212 6 12 34 56 78" and
 * "00212612345678" are one account.
 */
export function normalizePhone(input?: string | null) {
  let d = String(input ?? '').replace(/[^\d+]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  else if (d.startsWith('00')) d = d.slice(2)
  else if (/^0[5-7]\d{8}$/.test(d)) d = `212${d.slice(1)}`
  return /^\d{9,15}$/.test(d) ? d : null
}

/** 212612345678 -> +212 6 12 34 56 78 (display only). */
export function formatPhone(digits?: string | null) {
  if (!digits) return ''
  const m = digits.match(/^212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/)
  return m ? `+212 ${m.slice(1).join(' ')}` : `+${digits}`
}

export const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
