import type { Payload, Where } from 'payload'

import { hasMembershipFile, isApprovedMember } from './volunteerProfile.ts'

/**
 * Who appears where in the dashboard. One person has one account; being a volunteer and being a member
 * are two independent facts about it, so a person who is both appears in both sections, marked as such.
 *
 *  - Members (المنخرطون): membership approved (form + fee) — memberStatus "member".
 *  - Volunteers (المتطوعون): every account that is not a member, plus members who also volunteer (at least
 *    one application). A member who never applied for an opportunity is not listed as a volunteer.
 */
export const membersWhere: Where = { memberStatus: { equals: 'member' } }

const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | null))

/** Approved members who also volunteer (have applied at least once). */
export async function membersWhoVolunteer(payload: Payload): Promise<number[]> {
  const { docs } = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 0, limit: 0, pagination: false,
    where: { 'volunteer.memberStatus': { equals: 'member' } }, select: { volunteer: true },
  })
  return [...new Set(docs.map((d) => idOf((d as { volunteer?: unknown }).volunteer)).filter((v): v is number => Boolean(v)))]
}

export const volunteersWhere = (both: number[]): Where =>
  both.length ? { or: [{ memberStatus: { not_equals: 'member' } }, { id: { in: both } }] } : { memberStatus: { not_equals: 'member' } }

/** Number of applications per person (all, and still waiting for a decision). */
export async function applicationCounts(payload: Payload, ids: number[]): Promise<Record<number, { all: number; waiting: number }>> {
  const out: Record<number, { all: number; waiting: number }> = {}
  if (!ids.length) return out
  const { docs } = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 0, limit: 0, pagination: false,
    where: { volunteer: { in: ids } }, select: { volunteer: true, status: true },
  })
  for (const d of docs as { volunteer?: unknown; status?: string }[]) {
    const id = idOf(d.volunteer)
    if (!id) continue
    const c = (out[id] ??= { all: 0, waiting: 0 })
    c.all++
    if (d.status === 'submitted' || d.status === 'reviewing') c.waiting++
  }
  return out
}

/** What a person is, in one word for labels: both statuses are read independently. */
export function personKind(memberStatus: unknown, volunteers: boolean): 'member' | 'both' | 'volunteer' | 'volunteerApplyingForMembership' {
  if (isApprovedMember(memberStatus)) return volunteers ? 'both' : 'member'
  return hasMembershipFile(memberStatus) && memberStatus !== 'former' ? 'volunteerApplyingForMembership' : 'volunteer'
}

/** The team can only decide on a membership form that was actually sent: a plain volunteer never becomes
 *  a member (or "to correct") by a click on the wrong button. */
export const canDecideMembership = (decision: 'approve' | 'return', memberStatus: unknown) =>
  decision === 'approve' ? memberStatus === 'pending' || memberStatus === 'rejected' : memberStatus === 'pending'
