import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'editor' | 'volunteerManager'
type AnyUser = { collection?: string; role?: Role; id?: number | string } | null | undefined

/**
 * Two kinds of accounts sign in: the association team (collection "users", the admin panel) and
 * volunteers (collection "volunteers", the public site). Team rights always require a team account:
 * a volunteer session must never count as "signed in" for content, images or other people's data.
 */
export const isStaff = (user: unknown) => (user as AnyUser)?.collection === 'users'
export const isVolunteer = (user: unknown) => (user as AnyUser)?.collection === 'volunteers'

export const hasRole = (user: unknown, ...roles: Role[]) => {
  const u = user as AnyUser
  return Boolean(isStaff(u) && u?.role && roles.includes(u.role))
}

export const adminOnly: Access = ({ req }) => hasRole(req.user, 'admin')
export const adminField: FieldAccess = ({ req }) => hasRole(req.user, 'admin')
export const contentTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'editor')
export const opportunityTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'editor', 'volunteerManager')
/** People who handle volunteers' personal data: administrators and volunteer managers only. */
export const volunteerTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'volunteerManager')
export const volunteerTeamField: FieldAccess = ({ req }) => hasRole(req.user, 'admin', 'volunteerManager')
export const staffOnly: Access = ({ req }) => isStaff(req.user)
/** Kept for existing imports: now means "signed in as a team member". */
export const signedIn = staffOnly

/** Visitors and volunteers see published items only; the team sees everything. */
export const publishedOrSignedIn: Access = ({ req }) => (isStaff(req.user) ? true : { published: { equals: true } })
