import type { Option } from './officialForm.ts'

/**
 * Two different things share one account record (collection "volunteers"):
 *
 *  - VOLUNTEER (متطوع / bénévole): every account. A simple profile — name, e-mail, education, age
 *    (from the birth date) and gender — is all that is needed to apply for volunteer opportunities.
 *    No membership form, no fee.
 *  - MEMBER (منخرط / membre adhérent): optional and separate. The official membership form, the
 *    annual fee and the team's approval (memberStatus). Only an approved member has a membership
 *    identification QR and a member file.
 *
 * Neither status grants or removes the other.
 */

export const genderOptions: Option[] = [
  { value: 'male', label: { ar: 'ذكر', fr: 'Homme' } },
  { value: 'female', label: { ar: 'أنثى', fr: 'Femme' } },
]

/** The volunteer profile: everything a volunteer needs before applying. */
export const VOLUNTEER_PROFILE_FIELDS = ['firstName', 'familyName', 'email', 'educationLevel', 'birthDate', 'gender'] as const
export type VolunteerProfileField = (typeof VOLUNTEER_PROFILE_FIELDS)[number]

const empty = (x: unknown) => x === undefined || x === null || (typeof x === 'string' && x.trim() === '')

/** Volunteer-profile fields still empty (membership fields are never required to volunteer). */
export function volunteerProfileMissing(v: Record<string, unknown> | null | undefined): VolunteerProfileField[] {
  if (!v) return [...VOLUNTEER_PROFILE_FIELDS]
  return VOLUNTEER_PROFILE_FIELDS.filter((f) => empty(v[f]))
}

/** Under 18 today, from the birth date. */
export const isUnder18 = (birthDate: unknown) => !empty(birthDate) && !Number.isNaN(new Date(String(birthDate)).getTime()) && ageOn(String(birthDate)) < 18

/** Someone under 18 joins only with a parent's or guardian's consent. Separate from the profile fields above, so it
 *  never counts as an "unfinished account" for the automatic clean-up of old accounts. */
export const guardianConsentMissing = (v: Record<string, unknown> | null | undefined) => isUnder18(v?.birthDate) && v?.guardianConsent !== true

/** Membership states in which a membership file exists (form sent at least once). */
export const MEMBERSHIP_FILE_STATUSES = ['pending', 'member', 'rejected', 'former'] as const

/** "applicant" = never sent the membership form: a volunteer only, with no membership file. */
export const hasMembershipFile = (memberStatus: unknown) => (MEMBERSHIP_FILE_STATUSES as readonly string[]).includes(String(memberStatus ?? ''))

/** Membership number on the card, the file and the acceptance message: fixed for life, from the account number. */
export const membershipNumber = (id: number | string) => `AJF-${String(id).padStart(4, '0')}`

/** Only an approved member has the membership identification QR and member card. */
export const isApprovedMember = (memberStatus: unknown) => memberStatus === 'member'

/** Age in whole years on the given day (birth date stored as a date). */
export function ageOn(birth: string | Date, now = new Date()) {
  const b = new Date(birth)
  let age = now.getUTCFullYear() - b.getUTCFullYear()
  const m = now.getUTCMonth() - b.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < b.getUTCDate())) age--
  return age
}

export type AccountTabId = 'qr' | 'file' | 'membership' | 'activities' | 'certificates' | 'me' | 'settings'

/**
 * What the account page shows, by role:
 *  - approved member  → member file: membership card QR first (open by default), membership file,
 *                       then the volunteer tabs and account tabs;
 *  - membership in progress (pending / returned / former) → volunteer tabs + a "membership" status tab, no QR;
 *  - volunteer only   → the simple volunteer profile: activities, certificates, own information, account.
 * Volunteering numbers sit beside the name for anyone who volunteers (profile complete or has applied).
 */
export function accountLayout({ memberStatus, profileMissing, applications }: { memberStatus: unknown; profileMissing: number; applications: number }) {
  const member = isApprovedMember(memberStatus)
  const inMembership = hasMembershipFile(memberStatus)
  // A member is called a volunteer only if they actually volunteer (have applied); everyone else is one.
  const volunteer = member ? applications > 0 : true
  const volunteerTabs: AccountTabId[] = ['activities', 'certificates']
  const accountTabs: AccountTabId[] = ['me', 'settings']
  const tabs: AccountTabId[] = member
    ? ['qr', 'file', ...volunteerTabs, ...accountTabs]
    : inMembership ? [...volunteerTabs, 'membership', ...accountTabs] : [...volunteerTabs, ...accountTabs]
  return { tabs, memberCard: member, inMembership, volunteer, showNumbers: profileMissing === 0 || applications > 0, offerMembership: !inMembership }
}
