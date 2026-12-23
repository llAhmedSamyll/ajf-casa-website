import { headers } from 'next/headers'

import type { Volunteer } from '../payload-types.ts'
import { payloadClient } from './data.ts'

/** The volunteer signed in on this request (team accounts don't count), with their own access rights. */
export async function currentVolunteer(): Promise<Volunteer | null> {
  const payload = await payloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'volunteers') return null
  // Re-read with the volunteer's own permissions: field access (e.g. masked national ID) applies.
  return (await payload.findByID({ collection: 'volunteers', id: user.id, depth: 1, overrideAccess: false, user })) as Volunteer
}
