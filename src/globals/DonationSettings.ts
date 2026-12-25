import { groups } from '../collections/fields.ts'
import type { Field, GlobalConfig } from 'payload'
import { revalidateGlobal } from '../hooks/revalidate.ts'
import { adminOnly } from '../lib/access.ts'

const text = (name: string, ar: string, fr: string): Field => ({ name, type: 'text', label: { ar, fr } })

/**
 * Bank details are typed here by an administrator and live in the database only. Once typed in, they show on the
 * home and donate pages at all times; no other condition applies.
 * Not readable through the public API; the website reads them via lib/donation.ts.
 */
export const DonationSettings: GlobalConfig = {
  slug: 'donation-settings',
  label: { ar: 'إعدادات التبرع (محمية)', fr: 'Dons (protégé)' },
  admin: { group: groups.admin },
  access: { read: adminOnly, update: adminOnly },
  hooks: {
    beforeChange: [
      ({ data, req }) => ({ ...data, lastChangedBy: req.user?.email ?? 'system', lastChangedAt: new Date().toISOString() }),
    ],
    // The home page is cached: it must show the bank details saved here at once.
    afterChange: [revalidateGlobal],
  },
  fields: [
    { name: 'bankStatus', type: 'ui', admin: { components: { Field: '/components/admin/BankStatus#BankStatusField' } } },
    text('accountHolder', 'اسم صاحب الحساب', 'Titulaire'),
    text('bankName', 'البنك', 'Banque'),
    text('rib', 'RIB', 'RIB'),
    text('iban', 'IBAN', 'IBAN'),
    text('swift', 'SWIFT', 'SWIFT'),
    { name: 'instructions', type: 'textarea', localized: true, label: { ar: 'تعليمات التحويل', fr: 'Instructions' } },
    { name: 'lastChangedBy', type: 'text', label: { ar: 'آخر من عدّلها', fr: 'Dernière modification par' }, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'lastChangedAt', type: 'date', label: { ar: 'تاريخ آخر تعديل', fr: 'Date de la modification' }, admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
