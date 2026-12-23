import type { Access, CollectionConfig, FieldAccess } from 'payload'

type WithRole = { role?: string } | null | undefined
export const isAdminUser = (user: unknown) => (user as WithRole)?.role === 'admin'
export const adminOnly: Access = ({ req }) => isAdminUser(req.user)
const adminField: FieldAccess = ({ req }) => isAdminUser(req.user)
const selfOrAdmin: Access = ({ req }) => (isAdminUser(req.user) ? true : req.user ? { id: { equals: req.user.id } } : false)

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', fr: 'Utilisateur' }, plural: { ar: 'المستخدمون', fr: 'Utilisateurs' } },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 4,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
  },
  admin: { useAsTitle: 'email' },
  access: { create: adminOnly, delete: adminOnly, read: selfOrAdmin, update: selfOrAdmin },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // The very first account is the administrator.
        if (operation === 'create' && (await req.payload.count({ collection: 'users', req })).totalDocs === 0) data.role = 'admin'
        return data
      },
    ],
  },
  fields: [
    {
      name: 'role', type: 'select', required: true, defaultValue: 'editor', saveToJWT: true,
      label: { ar: 'الدور', fr: 'Rôle' },
      access: { create: adminField, update: adminField },
      options: [
        { value: 'admin', label: { ar: 'مدير', fr: 'Administrateur' } },
        { value: 'editor', label: { ar: 'محرر المحتوى', fr: 'Éditeur' } },
      ],
    },
  ],
}
