import type { Payload } from 'payload'

/** Casablanca calendar day, so the campaign opens and closes on local dates. */
const day = (value: string | number | Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date(value))

type Values = Record<string, unknown>
const required = ['authorizationNumber', 'dedicatedAccountConfirmed', 'startsAt', 'endsAt', 'accountHolder', 'bankName', 'rib'] as const
export type DonationField = (typeof required)[number]
export type DonationStatus = { state: 'visible' | 'empty' | 'incomplete' | 'inactive' | 'early' | 'ended'; missing: DonationField[] }

/**
 * Whether the bank details button shows on the site now and, if not, exactly why. The site and the
 * dashboard both use this one rule, so the team always sees the real reason. Holds no bank values.
 * Law 18.18: details show only during an authorised campaign, between its first and last day.
 */
export function donationStatus(s: Values | null | undefined, now = new Date()): DonationStatus {
  const missing = required.filter((k) => !s?.[k])
  if (!s || (!s.rib && !s.accountHolder && !s.bankName)) return { state: 'empty', missing }
  if (missing.length) return { state: 'incomplete', missing }
  if (!s.campaignActive) return { state: 'inactive', missing }
  const today = day(now)
  if (today < day(s.startsAt as string)) return { state: 'early', missing }
  if (today > day(s.endsAt as string)) return { state: 'ended', missing }
  return { state: 'visible', missing }
}

/** The only way the public site may read bank details: returns null outside an authorised campaign. */
export async function getPublicDonation(payload: Payload, locale: 'ar' | 'fr', now = new Date()) {
  const s = await payload.findGlobal({ slug: 'donation-settings', locale, overrideAccess: true })
  if (donationStatus(s as unknown as Values, now).state !== 'visible') return null
  const { accountHolder, bankName, rib, iban, swift, instructions, authorizationNumber, endsAt } = s
  return { accountHolder, bankName, rib, iban, swift, instructions, authorizationNumber, endsAt }
}
