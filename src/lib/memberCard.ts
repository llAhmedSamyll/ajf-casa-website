import { sign, verifySigned } from './crypto.ts'
import { siteUrl } from './mail.ts'

/**
 * Member card: a signed link printed as a QR on an approved volunteer's account. Opening it shows
 * the member's file only to a signed-in admin or volunteer manager (the link alone is not enough),
 * and each opening is written to the audit log. Distinct from the attendance QR (AJF1.<application>.<sig>).
 */
export const memberToken = (volunteerId: number | string) => `AJFM1.${volunteerId}.${sign(`member:${volunteerId}`)}`
export const memberPath = (volunteerId: number | string) => `/member/${memberToken(volunteerId)}`
export const memberUrl = (volunteerId: number | string) => `${siteUrl()}${memberPath(volunteerId)}`

export function readMemberToken(token: string): number | null {
  const m = /^AJFM1\.(\d+)\.([\w-]{16})$/.exec(token)
  if (!m) return null
  return verifySigned(`member:${m[1]}`, m[2]) ? Number(m[1]) : null
}
