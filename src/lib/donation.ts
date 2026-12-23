import type { Payload } from 'payload'

/** Casablanca calendar day, so the campaign opens and closes on local dates. */
const day = (value: string | number | Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date(value))

/** The only way the public site may read bank details: returns null outside an authorised campaign. */
export async function getPublicDonation(payload: Payload, locale: 'ar' | 'fr', now = new Date()) {
  const s = await payload.findGlobal({ slug: 'donation-settings', locale, overrideAccess: true })
  if (!s.campaignActive || !s.startsAt || !s.endsAt) return null
  const today = day(now)
  if (today < day(s.startsAt) || today > day(s.endsAt)) return null
  const { accountHolder, bankName, rib, iban, swift, instructions, authorizationNumber, endsAt } = s
  return { accountHolder, bankName, rib, iban, swift, instructions, authorizationNumber, endsAt }
}
