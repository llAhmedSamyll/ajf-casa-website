import type { Access, CollectionConfig } from 'payload'
import { adminField, adminOnly, hasRole, isStaff } from '../lib/access.ts'
import { groups } from './fields.ts'

// Only team accounts: a volunteer session must never match a team member with the same number.
const selfOrAdmin: Access = ({ req }) => (hasRole(req.user, 'admin') ? true : isStaff(req.user) ? { id: { equals: req.user!.id } } : false)

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', fr: 'Utilisateur' }, plural: { ar: 'المستخدمون', fr: 'Utilisateurs' } },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 4,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
  },
  admin: { group: groups.admin, useAsTitle: 'email', defaultColumns: ['name', 'email', 'role'] },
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
      name: 'name', type: 'text', saveToJWT: true,
      label: { ar: 'الاسم', fr: 'Nom' },
      admin: { description: { ar: 'يظهر في الترحيب بلوحة التحكم وفي قائمة المستخدمين.', fr: 'Affiché dans l’accueil du tableau de bord et la liste des utilisateurs.' } },
    },
    {
      name: 'role', type: 'select', required: true, defaultValue: 'editor', saveToJWT: true,
      label: { ar: 'الدور', fr: 'Rôle' },
      access: { create: adminField, update: adminField },
      options: [
        { value: 'admin', label: { ar: 'مدير', fr: 'Administrateur' } },
        { value: 'editor', label: { ar: 'محرر المحتوى', fr: 'Éditeur' } },
        { value: 'volunteerManager', label: { ar: 'مسؤول التطوع', fr: 'Responsable bénévoles' } },
      ],
    },
  ],
}
