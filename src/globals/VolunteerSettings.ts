import type { GlobalConfig } from 'payload'
import { groups } from '../collections/fields.ts'
import { audit } from '../lib/audit.ts'
import { encryptionAvailable } from '../lib/crypto.ts'
import { adminOnly } from '../lib/access.ts'

/** Rules for the volunteer area: seen and changed by administrators only (read on the server for everyone else's work). */
export const VolunteerSettings: GlobalConfig = {
  slug: 'volunteer-settings',
  label: { ar: 'إعدادات التطوع', fr: 'Réglages bénévolat' },
  admin: { group: groups.admin },
  access: { read: adminOnly, update: adminOnly },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (doc.collectNationalId !== previousDoc?.collectNationalId)
          await audit(req, { action: 'settings.changed', targetCollection: 'volunteer-settings', summary: `collectNationalId: ${doc.collectNationalId}` })
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'applicationsOpen', type: 'checkbox', defaultValue: true,
      label: { ar: 'التسجيل والتقديم مفتوحان على الموقع', fr: 'Inscriptions et candidatures ouvertes sur le site' },
    },
    {
      name: 'collectNationalId', type: 'checkbox', defaultValue: false,
      label: { ar: 'جمع رقم البطاقة الوطنية ونسختها عبر الموقع', fr: 'Collecter le n° et la copie de la CIN en ligne' },
      admin: {
        description: {
          ar: 'لا تفعّله قبل تأكيد التصريح/الإذن لدى اللجنة الوطنية (CNDP، القانون 09-08). يتطلب أيضًا مفتاح التشفير FIELD_ENCRYPTION_KEY في الاستضافة.',
          fr: 'N’activez pas avant la déclaration/autorisation CNDP (loi 09-08). Nécessite aussi FIELD_ENCRYPTION_KEY chez l’hébergeur.',
        },
      },
      validate: (v: unknown) => !v || encryptionAvailable() || 'FIELD_ENCRYPTION_KEY غير موجود في الاستضافة / FIELD_ENCRYPTION_KEY manquant',
    },
    {
      name: 'notifyEmail', type: 'email',
      label: { ar: 'بريد استقبال إشعارات الطلبات', fr: 'E-mail qui reçoit les nouvelles candidatures' },
      admin: { description: { ar: 'اختياري. وإلا يُستعمل البريد العمومي للجمعية.', fr: 'Facultatif. Sinon l’e-mail public de l’association.' } },
    },
    {
      type: 'collapsible',
      label: { ar: 'مدة الاحتفاظ بالبيانات (بالأشهر)', fr: 'Durées de conservation (en mois)' },
      fields: [
        { name: 'keepClosedApplicationsMonths', type: 'number', defaultValue: 12, min: 1, label: { ar: 'الطلبات المرفوضة أو الملغاة', fr: 'Candidatures refusées ou retirées' } },
        { name: 'keepIncompleteAccountsMonths', type: 'number', defaultValue: 6, min: 1, label: { ar: 'الحسابات غير المكتملة وبدون أي طلب', fr: 'Comptes incomplets sans candidature' } },
        { name: 'keepFormerMemberIdMonths', type: 'number', defaultValue: 24, min: 1, label: { ar: 'بطاقة الأعضاء السابقين (الرقم والنسخة)', fr: 'CIN des anciens membres (n° et copie)' } },
        { name: 'keepAuditMonths', type: 'number', defaultValue: 36, min: 12, label: { ar: 'سجل العمليات', fr: 'Journal d’audit' } },
      ],
    },
  ],
}

export type VolunteerRules = {
  applicationsOpen: boolean
  collectNationalId: boolean
  notifyEmail?: string | null
  keepClosedApplicationsMonths: number
  keepIncompleteAccountsMonths: number
  keepFormerMemberIdMonths: number
  keepAuditMonths: number
}

export async function getVolunteerRules(payload: { findGlobal: (a: never) => Promise<unknown> }): Promise<VolunteerRules> {
  const s = (await payload.findGlobal({ slug: 'volunteer-settings', overrideAccess: true, depth: 0 } as never)) as Partial<VolunteerRules>
  return {
    applicationsOpen: s.applicationsOpen ?? true,
    collectNationalId: Boolean(s.collectNationalId) && encryptionAvailable(),
    notifyEmail: s.notifyEmail,
    keepClosedApplicationsMonths: s.keepClosedApplicationsMonths ?? 12,
    keepIncompleteAccountsMonths: s.keepIncompleteAccountsMonths ?? 6,
    keepFormerMemberIdMonths: s.keepFormerMemberIdMonths ?? 24,
    keepAuditMonths: s.keepAuditMonths ?? 36,
  }
}
