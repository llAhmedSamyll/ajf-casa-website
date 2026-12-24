import type { Where } from 'payload'

import { hasRole, isVolunteer } from './access.ts'

/**
 * Volunteers' private files (photos, ID copies). Every read goes through Payload: the REST list and
 * detail routes, depth population, and the file route /api/volunteer-files/file/<name>, which checks
 * this same rule against the stored filename before streaming anything. So a file is readable only by:
 *  - its owner (the volunteer who uploaded it), and
 *  - the association team that already had access (administrators and volunteer managers).
 * Another volunteer, a visitor, or anyone with a copied or guessed link gets 403.
 */
export function volunteerFileReadAccess(user: unknown): boolean | Where {
  if (hasRole(user, 'admin', 'volunteerManager')) return true
  if (isVolunteer(user)) return { owner: { equals: (user as { id: number }).id } }
  return false
}

/** Deleting: administrators, or the owner (used when a photo is replaced). */
export function volunteerFileDeleteAccess(user: unknown): boolean | Where {
  if (hasRole(user, 'admin')) return true
  if (isVolunteer(user)) return { owner: { equals: (user as { id: number }).id } }
  return false
}

/**
 * Response headers for every private file: never stored by a browser, a shared device or a cache in
 * between (a phone used by several people keeps nothing after sign-out), never indexed, never sniffed
 * as another type, never shown inside another site.
 */
export function privateFileHeaders({ headers }: { headers: Headers }): Headers {
  headers.set('Cache-Control', 'private, no-store, max-age=0')
  headers.set('Pragma', 'no-cache')
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'no-referrer')
  headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  return headers
}
