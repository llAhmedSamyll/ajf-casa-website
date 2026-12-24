import { groups } from '../collections/fields.ts'
import type { Field, GlobalConfig } from 'payload'
import { revalidateGlobal } from '../hooks/revalidate.ts'
import { adminOnly } from '../lib/access.ts'

const text = (name: string, ar: string, fr: string): Field => ({ name, type: 'text', label: { ar, fr } })

/**
 * Bank details are typed here by an administrator and live in the database only.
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
    // The home page is cached: the bank button must follow this page at once, both ways.
    afterChange: [revalidateGlobal],
  },
  fields: [
    { name: 'bankStatus', type: 'ui', admin: { components: { Field: '/components/admin/BankStatus#BankStatusField' } } },
    {
      name: 'campaignActive', type: 'checkbox', defaultValue: false,
      label: { ar: 'حملة تبرع مرخصة مفعلة', fr: 'Campagne autorisée active' },
      validate: (value: unknown, { data }: { data: unknown }) => {
        if (!value) return true
        const d = data as Record<string, unknown>
        const complete = d.authorizationNumber && d.dedicatedAccountConfirmed && d.startsAt && d.endsAt && d.accountHolder && d.bankName && d.rib
        if (!complete) return 'أكمل الترخيص والتواريخ وبيانات الحساب المخصص أولًا / Complétez l’autorisation, les dates et le compte dédié'
        return new Date(d.endsAt as string) > new Date(d.startsAt as string) || 'تاريخ النهاية قبل البداية / Dates incohérentes'
      },
    },
    text('authorizationNumber', 'رقم الترخيص (القانون 18.18)', 'N° d’autorisation (loi 18.18)'),
    { name: 'dedicatedAccountConfirmed', type: 'checkbox', label: { ar: 'الحساب مخصص لهذه الحملة', fr: 'Compte dédié à la campagne' } },
    { name: 'startsAt', type: 'date', label: { ar: 'بداية الحملة', fr: 'Début' } },
    { name: 'endsAt', type: 'date', label: { ar: 'نهاية الحملة (آخر يوم)', fr: 'Fin (dernier jour)' } },
    text('accountHolder', 'اسم صاحب الحساب', 'Titulaire'),
    text('bankName', 'البنك', 'Banque'),
    text('rib', 'RIB', 'RIB'),
    text('iban', 'IBAN', 'IBAN'),
    text('swift', 'SWIFT', 'SWIFT'),
    { name: 'instructions', type: 'textarea', localized: true, label: { ar: 'تعليمات التحويل', fr: 'Instructions' } },
    { name: 'lastChangedBy', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'lastChangedAt', type: 'date', admin: { readOnly: true, position: 'sidebar' } },
  ],
}
