import type { CollectionConfig } from 'payload'
import { adminOnly } from '../lib/access.ts'
import { groups } from './fields.ts'

/** Append-only: administrators can read; nobody can edit; only the retention job removes old entries. */
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: { ar: 'عملية', fr: 'Opération' }, plural: { ar: 'سجل العمليات', fr: 'Journal d’audit' } },
  admin: {
    group: groups.admin,
    useAsTitle: 'action',
    defaultColumns: ['createdAt', 'action', 'actorType', 'actorEmail', 'targetCollection', 'targetId', 'summary'],
    description: { ar: 'من فعل ماذا بالبيانات الشخصية. لا يحتوي على القيم نفسها.', fr: 'Qui a fait quoi avec les données personnelles (sans les valeurs).' },
  },
  defaultSort: '-createdAt',
  access: { read: adminOnly, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'action', type: 'text', required: true, index: true, label: { ar: 'العملية', fr: 'Action' } },
    {
      name: 'actorType', type: 'select', required: true, label: { ar: 'الفاعل', fr: 'Auteur' },
      options: [
        { value: 'staff', label: { ar: 'فريق الإدارة', fr: 'Équipe' } },
        { value: 'volunteer', label: { ar: 'متطوع', fr: 'Bénévole' } },
        { value: 'system', label: { ar: 'النظام', fr: 'Système' } },
      ],
    },
    { name: 'actorId', type: 'text', label: { ar: 'رقم الفاعل', fr: 'ID auteur' } },
    { name: 'actorEmail', type: 'text', label: { ar: 'بريد الفاعل', fr: 'E-mail auteur' } },
    { name: 'targetCollection', type: 'text', label: { ar: 'القسم', fr: 'Collection' } },
    { name: 'targetId', type: 'text', index: true, label: { ar: 'العنصر', fr: 'Élément' } },
    { name: 'summary', type: 'text', label: { ar: 'تفاصيل', fr: 'Détail' } },
  ],
}
