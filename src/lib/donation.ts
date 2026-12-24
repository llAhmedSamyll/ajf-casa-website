import type { Payload } from 'payload'

const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0

/**
 * The association's bank details for the website. Shown at all times, with no other condition: the only thing
 * that matters is whether they have been typed in. `entered` is false until there is an account number.
 */
export async function getBankDetails(payload: Payload, locale: 'ar' | 'fr') {
  const { accountHolder, bankName, rib, iban, swift, instructions } = await payload.findGlobal({ slug: 'donation-settings', locale, overrideAccess: true })
  return { accountHolder, bankName, rib, iban, swift, instructions, entered: filled(rib) || filled(iban) }
}
export type BankDetailsData = Awaited<ReturnType<typeof getBankDetails>>

const fields = ['accountHolder', 'bankName', 'rib'] as const
/** Which of the bank details themselves are still empty (for the note in the dashboard). */
export const emptyBankFields = (s: Record<string, unknown> | null | undefined) => fields.filter((k) => !filled(s?.[k]))
