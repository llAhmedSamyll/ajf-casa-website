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
/** Opportunities belong to volunteering, not to website content: administrators and volunteer managers. */
export const opportunityTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'volunteerManager')
/** New images: the content team, and volunteer managers for the cover of an opportunity. */
export const mediaCreators: Access = ({ req }) => hasRole(req.user, 'admin', 'editor', 'volunteerManager')
/** People who handle volunteers' personal data: administrators and volunteer managers only. */
export const volunteerTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'volunteerManager')
export const volunteerTeamField: FieldAccess = ({ req }) => hasRole(req.user, 'admin', 'volunteerManager')
export const staffOnly: Access = ({ req }) => isStaff(req.user)

/**
 * Roles (one per team account; any number of people may have the same role):
 *  - admin: everything;
 *  - volunteerManager: volunteers, members, applications, opportunities, attendance; people's photos and
 *    documents. No website content, no settings, no team accounts;
 *  - editor: projects, news, pages, partners, images. No people, no documents, no settings, never deletes.
 * Everyone else — visitors, volunteers and the roles without that work — sees published items only.
 */
const publishedOr = (...roles: Role[]): Access => ({ req }) => (hasRole(req.user, ...roles) ? true : { published: { equals: true } })
export const contentRead = publishedOr('admin', 'editor')
export const opportunityRead = publishedOr('admin', 'volunteerManager')
/** Hides a section from the side menu (and its pages) for the roles that do not work with it. */
export const hiddenUnless = (...roles: Role[]) => ({ user }: { user: unknown }) => !hasRole(user, ...roles)
