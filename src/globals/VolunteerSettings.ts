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
        if (Boolean(doc.collectNationalId) !== Boolean(previousDoc?.collectNationalId) || Boolean(doc.nationalIdDeclared) !== Boolean(previousDoc?.nationalIdDeclared))
          await audit(req, { action: 'settings.changed', targetCollection: 'volunteer-settings', summary: `collectNationalId: ${collectsNationalId(doc)}` })
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'applicationsOpen', type: 'checkbox', defaultValue: true,
      label: { ar: 'التسجيل والتقديم مفتوحان على الموقع', fr: 'Inscriptions et candidatures ouvertes sur le site' },
    },
    // Says in plain words, live, whether the site asks for national IDs or not; stores nothing.
    { name: 'nationalIdState', type: 'ui', admin: { components: { Field: '/components/admin/NationalIdState#NationalIdState' } } },
    {
      name: 'collectNationalId', type: 'checkbox', defaultValue: false,
      label: { ar: 'جمع رقم البطاقة الوطنية ونسختها عبر الموقع', fr: 'Collecter le n° et la copie de la CIN en ligne' },
      admin: {
        description: {
          ar: 'لا يبدأ الجمع إلا بعد وضع علامة التأكيد أدناه (تصريح أو إذن CNDP، القانون 09-08) والحفظ. إيقافه لا يحذف ما حُفظ سابقًا. يحتاج أيضًا إلى مفتاح التشفير FIELD_ENCRYPTION_KEY في الاستضافة.',
          fr: 'La collecte ne commence qu’après la confirmation ci-dessous (déclaration ou autorisation CNDP, loi 09-08) et l’enregistrement. L’arrêter n’efface rien de ce qui est déjà conservé. Nécessite aussi FIELD_ENCRYPTION_KEY chez l’hébergeur.',
        },
      },
      validate: (v: unknown) => !v || encryptionAvailable() || 'FIELD_ENCRYPTION_KEY غير موجود في الاستضافة / FIELD_ENCRYPTION_KEY manquant',
    },
    {
      name: 'nationalIdDeclared', type: 'checkbox', defaultValue: false,
      label: { ar: 'أؤكد أن الجمعية لديها تصريح أو إذن CNDP لجمع البطاقة الوطنية', fr: 'Je confirme que l’association a la déclaration ou l’autorisation CNDP pour collecter la CIN' },
    },
    {
      name: 'notifyEmail', type: 'email',
      label: { ar: 'بريد إضافي لإشعارات الفريق', fr: 'E-mail supplémentaire pour les avis à l’équipe' },
      admin: { description: { ar: 'اختياري. تصل الإشعارات إلى بريدَي الإدارة، ويُضاف إليهما هذا البريد. لا يُستعمل في الوضع المؤقت (قبل توثيق النطاق في Resend).', fr: 'Facultatif. Les avis arrivent aux deux adresses de l’administration ; celle-ci s’y ajoute. Ignorée en mode temporaire (avant la vérification du domaine dans Resend).' } },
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

/**
 * National IDs are asked for only when three things are true: the switch is on, an administrator has confirmed the
 * CNDP declaration, and the encryption key exists. The switch alone (as set before this rule) collects nothing.
 */
export const collectsNationalId = (s: { collectNationalId?: boolean | null; nationalIdDeclared?: boolean | null } | null | undefined) =>
  s?.collectNationalId === true && s?.nationalIdDeclared === true && encryptionAvailable()

export async function getVolunteerRules(payload: { findGlobal: (a: never) => Promise<unknown> }): Promise<VolunteerRules> {
  const s = (await payload.findGlobal({ slug: 'volunteer-settings', overrideAccess: true, depth: 0 } as never)) as Partial<VolunteerRules> & { nationalIdDeclared?: boolean | null }
  return {
    applicationsOpen: s.applicationsOpen ?? true,
    collectNationalId: collectsNationalId(s),
    notifyEmail: s.notifyEmail,
    keepClosedApplicationsMonths: s.keepClosedApplicationsMonths ?? 12,
    keepIncompleteAccountsMonths: s.keepIncompleteAccountsMonths ?? 6,
    keepFormerMemberIdMonths: s.keepFormerMemberIdMonths ?? 24,
    keepAuditMonths: s.keepAuditMonths ?? 36,
  }
}
