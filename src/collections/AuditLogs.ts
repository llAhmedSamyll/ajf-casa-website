import type { CollectionConfig } from 'payload'
import { adminOnly } from '../lib/access.ts'
import { groups } from './fields.ts'

const words = { components: { Cell: '/components/admin/Cells#AuditCell' } }

/** Append-only: administrators can read; nobody can edit; only the retention job removes old entries. */
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: { ar: 'عملية', fr: 'Opération' }, plural: { ar: 'سجل العمليات', fr: 'Journal des opérations' } },
  admin: {
    group: groups.admin,
    useAsTitle: 'action',
    defaultColumns: ['createdAt', 'action', 'actorEmail', 'targetCollection', 'summary'],
    description: { ar: 'من فعل ماذا ومتى (بتوقيت المغرب). لا يحتوي على البيانات الشخصية نفسها.', fr: 'Qui a fait quoi et quand (heure du Maroc), sans les données personnelles elles-mêmes.' },
  },
  defaultSort: '-createdAt',
  access: { read: adminOnly, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'action', type: 'text', required: true, index: true, label: { ar: 'العملية', fr: 'Action' }, admin: words },
    {
      name: 'actorType', type: 'select', required: true, label: { ar: 'الفاعل', fr: 'Auteur' },
      options: [
        { value: 'staff', label: { ar: 'فريق الإدارة', fr: 'Équipe' } },
        { value: 'volunteer', label: { ar: 'متطوع', fr: 'Bénévole' } },
        { value: 'system', label: { ar: 'النظام', fr: 'Système' } },
      ],
    },
    { name: 'actorId', type: 'text', label: { ar: 'رقم الفاعل', fr: 'ID auteur' } },
    { name: 'actorEmail', type: 'text', label: { ar: 'من قام بها', fr: 'Par' }, admin: words },
    { name: 'targetCollection', type: 'text', label: { ar: 'القسم', fr: 'Section' }, admin: words },
    { name: 'targetId', type: 'text', index: true, label: { ar: 'العنصر', fr: 'Élément' } },
    { name: 'summary', type: 'text', label: { ar: 'تفاصيل', fr: 'Détail' }, admin: words },
  ],
}
