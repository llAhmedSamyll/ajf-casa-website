import { APIError, type Access, type CollectionConfig, type Field, type FieldAccess } from 'payload'

import { audit } from '../lib/audit.ts'
import { decrypt, encrypt, encryptionAvailable, isEncrypted, mask } from '../lib/crypto.ts'
import { bilingualHtml, sendMailSafe, siteUrl } from '../lib/mail.ts'
import {
  committeeOptions, CONSENT_VERSION, labelsFor, languageOptions, maritalStatusOptions, missingProfileFields, skillOptions, yesNoOptions,
} from '../lib/officialForm.ts'
import { formatPhone, normalizePhone } from '../lib/phone.ts'
import { hasRole, isStaff, isVolunteer, volunteerTeam, volunteerTeamField } from '../lib/access.ts'
import { groups } from './fields.ts'
import { getVolunteerRules } from '../globals/VolunteerSettings.ts'

const own = (req: { user?: unknown }, id: unknown) => isVolunteer(req.user) && String((req.user as { id: unknown }).id) === String(id)

/** Team (admin + volunteer managers) sees everyone; a volunteer sees and edits only their own account. */
const selfOrTeam: Access = ({ req }) => (hasRole(req.user, 'admin', 'volunteerManager') ? true : isVolunteer(req.user) ? { id: { equals: (req.user as { id: number }).id } } : false)
const selfOrTeamField: FieldAccess = ({ req, id, doc }) => hasRole(req.user, 'admin', 'volunteerManager') || own(req, id ?? doc?.id)
const adminOnlyField: FieldAccess = ({ req }) => hasRole(req.user, 'admin')
const adminOrSelfField: FieldAccess = ({ req, id, doc }) => hasRole(req.user, 'admin') || own(req, id ?? doc?.id)

const t = (ar: string, fr: string) => ({ ar, fr })
const text = (name: string, ar: string, fr: string, extra: Partial<Field> = {}): Field =>
  ({ name, type: 'text', label: t(ar, fr), access: { read: selfOrTeamField, update: selfOrTeamField }, ...extra }) as Field

/** Age in whole years on the given day. */
const ageOn = (birth: string, now = new Date()) => {
  const b = new Date(birth)
  let age = now.getUTCFullYear() - b.getUTCFullYear()
  const m = now.getUTCMonth() - b.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < b.getUTCDate())) age--
  return age
}

/** Official-form fields that are personal data: names of changed ones go to the audit log, never values. */
const TRACKED = ['familyName', 'firstName', 'educationLevel', 'specialization', 'profession', 'nationalId', 'address', 'email', 'username',
  'maritalStatus', 'priorMembership', 'priorMembershipWhen', 'priorMembershipName', 'languages', 'skills', 'otherSkills', 'committees',
  'photo', 'idCopy', 'birthDate', 'memberStatus', 'feePaidYear', 'accountStatus']

export const Volunteers: CollectionConfig = {
  slug: 'volunteers',
  labels: { singular: t('متطوع', 'Bénévole'), plural: t('المتطوعون', 'Bénévoles') },
  auth: {
    loginWithUsername: { allowEmailLogin: true, requireEmail: true, requireUsername: true },
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 24 * 7,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
    forgotPassword: {
      generateEmailSubject: () => 'إعادة تعيين كلمة المرور / Réinitialisation du mot de passe',
      generateEmailHTML: (args) => {
        const url = `${siteUrl()}/ar/account/reset?token=${encodeURIComponent(String(args?.token ?? ''))}`
        return bilingualHtml(
          { title: 'إعادة تعيين كلمة المرور', lines: ['طلبت إعادة تعيين كلمة مرور حسابك كمتطوع. الرابط صالح لمدة ساعة.'] },
          { title: 'Réinitialisation du mot de passe', lines: ['Vous avez demandé à réinitialiser le mot de passe de votre compte bénévole. Le lien est valable une heure.'] },
          { url, ar: 'اختيار كلمة مرور جديدة', fr: 'Choisir un nouveau mot de passe' },
        )
      },
    },
  },
  admin: {
    group: groups.volunteers,
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'username', 'profileComplete', 'memberStatus', 'totalHours', 'createdAt'],
    listSearchableFields: ['fullName', 'email', 'username'],
    description: { ar: 'بيانات شخصية: الاطلاع للمدير ومسؤول التطوع فقط. «اسم المستخدم» هو رقم الهاتف بصيغة دولية (2126…) ويُستعمل للدخول.', fr: 'Données personnelles : administrateurs et responsables bénévoles uniquement. « Nom d’utilisateur » = téléphone au format international (2126…), sert à se connecter.' },
  },
  access: {
    // Registration is open to visitors (from the site); team members create accounts from the admin.
    create: ({ req }) => !isVolunteer(req.user),
    read: selfOrTeam,
    update: selfOrTeam,
    delete: ({ req }) => hasRole(req.user, 'admin'),
    admin: () => false,
  },
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        // Bot trap: a hidden "website" box on the registration form.
        if (operation === 'create' && !isStaff(req.user) && (args.data as Record<string, unknown> | undefined)?.website) throw new APIError('Spam', 400)
        return args
      },
    ],
    beforeValidate: [
      ({ data, operation, req }) => {
        if (!data) return data
        if (data.username !== undefined) data.username = normalizePhone(data.username as string) ?? data.username
        if (operation === 'create' && !isStaff(req.user)) {
          if (data.privacyConsent !== true) throw new APIError('يجب الموافقة على معالجة البيانات. / Le consentement au traitement des données est requis.', 400)
          data.privacyConsentAt = new Date().toISOString()
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        const merged = { ...(originalDoc ?? {}), ...data } as Record<string, unknown>
        data.fullName = [merged.firstName, merged.familyName].filter(Boolean).join(' ').trim() || undefined
        if (data.formConsent === true && !originalDoc?.formConsent) {
          data.formConsentAt = new Date().toISOString()
          data.formConsentVersion = CONSENT_VERSION
        }
        if (merged.birthDate) data.isMinor = ageOn(String(merged.birthDate)) < 18
        data.profileComplete = missingProfileFields({ ...merged, isMinor: data.isMinor ?? merged.isMinor }).length === 0
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        if (operation === 'create') {
          await audit(req, { action: 'volunteer.registered', targetCollection: 'volunteers', targetId: doc.id })
          if (!isStaff(req.user) && doc.email) {
            await sendMailSafe(req.payload.logger, {
              to: doc.email,
              subject: 'مرحبًا بك في جمعية شباب المستقبل / Bienvenue à l’Association Jeunesse de Futur',
              html: bilingualHtml(
                { title: 'تم إنشاء حسابك كمتطوع', lines: ['أكمل ملفك (بيانات استمارة الانخراط) لتتمكن من التقديم على فرص التطوع.'] },
                { title: 'Votre compte bénévole est créé', lines: ['Complétez votre profil (formulaire d’adhésion) pour postuler aux missions.'] },
                { url: `${siteUrl()}/ar/account/profile`, ar: 'إكمال الملف', fr: 'Compléter mon profil' },
              ),
            })
          }
          return doc
        }
        const changed = TRACKED.filter((f) => JSON.stringify(doc[f] ?? null) !== JSON.stringify(previousDoc?.[f] ?? null))
        if (changed.length) await audit(req, { action: 'volunteer.updated', targetCollection: 'volunteers', targetId: doc.id, summary: `fields: ${changed.join(', ')}` })
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await audit(req, { action: 'volunteer.deleted', targetCollection: 'volunteers', targetId: doc.id })
      },
    ],
  },
  fields: [
    {
      name: 'username', type: 'text', unique: true, required: true,
      label: t('رقم الهاتف (يُستعمل للدخول)', 'Téléphone (sert à se connecter)'),
      admin: { description: t('يُحفظ بصيغة دولية: 2126… / Format international : 2126…', 'Format international : 2126…') },
      validate: (v: unknown) => Boolean(normalizePhone(v as string)) || 'رقم هاتف غير صالح / Numéro invalide',
    },
    { name: 'fullName', type: 'text', label: t('الاسم الكامل', 'Nom complet'), admin: { readOnly: true, hidden: true }, index: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: t('استمارة الانخراط الرسمية', 'Formulaire officiel d’adhésion'),
          description: t('الحقول بنفس ترتيب الاستمارة الرسمية 2025-2026.', 'Champs dans l’ordre du formulaire officiel 2025-2026.'),
          fields: [
            { name: 'photo', type: 'upload', relationTo: 'volunteer-files', label: t('الصورة', 'Photo'), access: { read: selfOrTeamField, update: selfOrTeamField } },
            { type: 'row', fields: [text('familyName', 'الاسم العائلي', 'Nom de famille'), text('firstName', 'الاسم الشخصي', 'Prénom')] },
            { type: 'row', fields: [text('educationLevel', 'المستوى الدراسي', 'Niveau d’études'), text('specialization', 'التخصص الدراسي', 'Spécialité')] },
            text('profession', 'المهنة', 'Profession'),
            {
              name: 'nationalId', type: 'text',
              label: t('رقم البطاقة الوطنية', 'N° de la carte nationale (CIN)'),
              admin: { description: t('مشفّر في قاعدة البيانات. يظهر كاملًا للمدير فقط.', 'Chiffré en base. Visible en entier par l’administrateur seulement.') },
              access: { read: adminOrSelfField, update: adminOrSelfField, create: adminOrSelfField },
              hooks: {
                beforeChange: [
                  async ({ value, originalDoc, req }) => {
                    if (value === undefined || value === null || value === '') return value === '' ? null : value
                    if (isEncrypted(value)) return value
                    const plain = String(value).trim().toUpperCase()
                    // A masked value ("•••456") comes back whenever the document is re-saved without a new number:
                    // keep exactly what is stored (read raw, without hooks).
                    if (plain.includes('•')) {
                      if (!originalDoc?.id) return null
                      const raw = (await req.payload.db.findOne({ collection: 'volunteers', where: { id: { equals: originalDoc.id } }, req })) as { nationalId?: string | null } | null
                      return raw?.nationalId ?? null
                    }
                    if (!encryptionAvailable() || !(await getVolunteerRules(req.payload)).collectNationalId) throw new APIError('جمع رقم البطاقة الوطنية غير مفعّل. / La collecte du numéro de CIN n’est pas activée.', 400)
                    if (!/^[A-Z]{1,2}\d{3,8}$/.test(plain)) throw new APIError('رقم بطاقة وطنية غير صالح. / Numéro de CIN invalide.', 400)
                    return encrypt(plain)
                  },
                ],
                afterRead: [
                  ({ value, req, findMany, originalDoc }) => {
                    if (!value || !isEncrypted(value)) return value
                    if (!req.user) return value // internal system reads keep the ciphertext
                    const plain = decrypt(String(value))
                    if (!plain) return null
                    if (hasRole(req.user, 'admin')) {
                      if (!findMany) void audit(req, { action: 'volunteer.nationalIdViewed', targetCollection: 'volunteers', targetId: originalDoc?.id })
                      return plain
                    }
                    return mask(plain) // the volunteer sees only the last characters
                  },
                ],
              },
            },
            { name: 'address', type: 'textarea', label: t('العنوان', 'Adresse'), access: { read: selfOrTeamField, update: selfOrTeamField } },
            {
              name: 'maritalStatus', type: 'radio', label: t('الحالة العائلية', 'Situation familiale'),
              options: labelsFor(maritalStatusOptions), access: { read: selfOrTeamField, update: selfOrTeamField },
            },
            {
              name: 'priorMembership', type: 'radio', label: t('هل سبق لك الانخراط في جمعية ما؟', 'Avez-vous déjà adhéré à une association ?'),
              options: labelsFor(yesNoOptions), access: { read: selfOrTeamField, update: selfOrTeamField },
            },
            {
              type: 'row',
              admin: { condition: (d) => d?.priorMembership === 'yes' },
              fields: [text('priorMembershipWhen', 'متى؟', 'Quand ?'), text('priorMembershipName', 'ما اسم الجمعية؟', 'Nom de l’association')],
            },
            { name: 'languages', type: 'select', hasMany: true, label: t('اللغات التي تتحدث بها', 'Langues parlées'), options: labelsFor(languageOptions), access: { read: selfOrTeamField, update: selfOrTeamField } },
            { name: 'skills', type: 'select', hasMany: true, label: t('المهارات التي تتقنها', 'Compétences maîtrisées'), options: labelsFor(skillOptions), access: { read: selfOrTeamField, update: selfOrTeamField } },
            text('otherSkills', 'مهارات أخرى', 'Autres compétences'),
            { name: 'committees', type: 'select', hasMany: true, label: t('اللجان التي ترى نفسك فيها', 'Commissions souhaitées'), options: labelsFor(committeeOptions), access: { read: selfOrTeamField, update: selfOrTeamField } },
            {
              name: 'idCopy', type: 'upload', relationTo: 'volunteer-files',
              label: t('نسخة من بطاقة التعريف الوطنية', 'Copie de la carte nationale'),
              access: { read: adminOrSelfField, update: adminOrSelfField },
            },
            {
              name: 'formConsent', type: 'checkbox',
              label: t('أوافق على القانون الأساسي والداخلي للجمعية وأحترم قرارات المكتب المسير وألتزم بها', 'J’approuve les statuts et le règlement intérieur et m’engage à respecter les décisions du bureau'),
              access: { read: selfOrTeamField, update: selfOrTeamField },
            },
            { type: 'row', fields: [
              { name: 'formConsentAt', type: 'date', label: t('تاريخ الموافقة', 'Date d’acceptation'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { read: selfOrTeamField, update: () => false } },
              { name: 'formConsentVersion', type: 'text', label: t('نسخة الاستمارة', 'Version du formulaire'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
            ] },
          ],
        },
        {
          label: t('بيانات إضافية (ليست في الاستمارة)', 'Données supplémentaires (hors formulaire)'),
          description: t('تُجمع عبر الموقع ولا تُطبع على الاستمارة الرسمية.', 'Collectées en ligne, non imprimées sur le formulaire officiel.'),
          fields: [
            {
              name: 'birthDate', type: 'date', label: t('تاريخ الازدياد', 'Date de naissance'),
              admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
              access: { read: selfOrTeamField, update: selfOrTeamField },
              validate: (v: unknown) => {
                if (!v) return true
                const age = ageOn(String(v))
                return (age >= 10 && age <= 100) || 'تاريخ غير منطقي / Date invalide'
              },
            },
            { name: 'isMinor', type: 'checkbox', label: t('قاصر (أقل من 18 سنة)', 'Mineur (moins de 18 ans)'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
            {
              name: 'guardianConsent', type: 'checkbox',
              label: t('موافقة ولي الأمر (للقاصرين)', 'Accord du représentant légal (mineurs)'),
              admin: { condition: (d) => Boolean(d?.isMinor) },
              access: { read: selfOrTeamField, update: selfOrTeamField },
            },
            { name: 'privacyConsent', type: 'checkbox', label: t('موافقة على معالجة البيانات', 'Consentement au traitement des données'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
            { name: 'privacyConsentAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, label: t('تاريخها', 'Date'), access: { read: selfOrTeamField, update: () => false } },
          ],
        },
        {
          label: t('متابعة الجمعية', 'Suivi association'),
          fields: [
            {
              name: 'accountStatus', type: 'select', defaultValue: 'active', label: t('حالة الحساب', 'Compte'),
              options: [
                { value: 'active', label: t('نشط', 'Actif') },
                { value: 'suspended', label: t('موقوف', 'Suspendu') },
              ],
              access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
            },
            {
              name: 'memberStatus', type: 'select', defaultValue: 'applicant', label: t('العضوية', 'Adhésion'),
              options: [
                { value: 'applicant', label: t('طلب انخراط', 'Demande d’adhésion') },
                { value: 'member', label: t('عضو منخرط', 'Membre adhérent') },
                { value: 'former', label: t('عضو سابق', 'Ancien membre') },
              ],
              access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
            },
            {
              name: 'feePaidYear', type: 'number', label: t('سنة أداء واجب الانخراط (50 درهم)', 'Cotisation (50 MAD) payée pour l’année'),
              access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
            },
            {
              name: 'profileComplete', type: 'checkbox', label: t('الملف مكتمل', 'Profil complet'), index: true,
              admin: { readOnly: true, components: { Cell: '/components/admin/YesNoCell#YesNoCell' } },
              access: { read: selfOrTeamField, update: () => false, create: () => false },
            },
            {
              name: 'totalHours', type: 'number', defaultValue: 0, label: t('مجموع ساعات التطوع', 'Total des heures'),
              admin: { readOnly: true },
              access: { read: selfOrTeamField, update: () => false, create: () => false },
            },
            { name: 'notes', type: 'textarea', label: t('ملاحظات داخلية', 'Notes internes'), access: { read: volunteerTeamField, update: volunteerTeamField, create: volunteerTeamField } },
            { name: 'deletionRequestedAt', type: 'date', label: t('طلب حذف الحساب', 'Suppression demandée le'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
          ],
        },
      ],
    },
  ],
}

export const volunteerPhone = (v: { username?: string | null }) => formatPhone(v.username)
export const volunteerAccess = { selfOrTeam, volunteerTeam }
