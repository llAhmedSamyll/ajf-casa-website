import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'editor' | 'volunteerManager'

export const hasRole = (user: unknown, ...roles: Role[]) => {
  const role = (user as { role?: Role } | null | undefined)?.role
  return Boolean(role && roles.includes(role))
}

export const adminOnly: Access = ({ req }) => hasRole(req.user, 'admin')
export const adminField: FieldAccess = ({ req }) => hasRole(req.user, 'admin')
export const contentTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'editor')
export const opportunityTeam: Access = ({ req }) => hasRole(req.user, 'admin', 'editor', 'volunteerManager')
export const signedIn: Access = ({ req }) => Boolean(req.user)

/** Visitors (no account) see published items only; the team sees everything. */
export const publishedOrSignedIn: Access = ({ req }) => (req.user ? true : { published: { equals: true } })
