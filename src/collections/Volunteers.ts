import { APIError, type Access, type CollectionConfig, type Field, type FieldAccess, type PayloadRequest } from 'payload'

import { adminRecipients } from '../lib/adminRecipients.ts'
import { audit } from '../lib/audit.ts'
import { decrypt, encrypt, encryptionAvailable, isEncrypted, mask } from '../lib/crypto.ts'
import { bilingualHtml, mailConfigured, sendMailSafe, siteUrl } from '../lib/mail.ts'
import { sendVerificationMail } from '../lib/emailVerification.ts'
import { membershipNumber } from '../lib/volunteerProfile.ts'
import {
  FORM_LOCKED_STATUSES, LOCKED_PROFILE_FIELDS, educationLevelOptions, idDocTypeOptions,
  committeeOptions, CONSENT_VERSION, labelsFor, languageOptions, maritalStatusOptions, missingProfileFields, skillOptions, yesNoOptions,
} from '../lib/officialForm.ts'
import { passwordLengthOk } from '../lib/password.ts'
import { genderOptions, guardianConsentMissing, hasMembershipFile, volunteerProfileMissing } from '../lib/volunteerProfile.ts'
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
/** Public form fields get a length cap (validation only: the database column is unchanged). */
const text = (name: string, ar: string, fr: string, extra: Partial<Field> = {}): Field =>
  ({ name, type: 'text', maxLength: 150, label: t(ar, fr), access: { read: selfOrTeamField, update: selfOrTeamField }, ...extra }) as Field

const FILE_FIELDS = ['photo', 'photo2', 'idCopy', 'idCopyBack'] as const
const relId = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? (v as { id: unknown }).id : v)

/**
 * A volunteer may attach only files they uploaded themselves (their photo / ID copy), never another
 * volunteer's private file by its number; an account created from the site attaches none. The team
 * (admins, volunteer managers) is not restricted.
 */
async function guardOwnFiles({ data, originalDoc, operation, req }: { data?: Record<string, unknown>; originalDoc?: Record<string, unknown>; operation: string; req: PayloadRequest }) {
  if (!data) return data
  if (isStaff(req.user)) {
    // The team may attach a photo or ID copy it uploaded at the office (no owner yet), or the person's own
    // file — never a file that belongs to another volunteer.
    for (const field of FILE_FIELDS) {
      const next = relId(data[field])
      if (next === null || next === undefined || next === '') continue
      if (originalDoc && String(next) === String(relId(originalDoc[field]))) continue
      const file = await req.payload.findByID({ collection: 'volunteer-files', id: next as number, depth: 0, overrideAccess: true, disableErrors: true, req })
      const owner = relId((file as { owner?: unknown } | null)?.owner)
      if (!file || (owner !== null && owner !== undefined && (!originalDoc || String(owner) !== String(originalDoc.id))))
        throw new APIError('هذا الملف يخص شخصًا آخر. ارفع الصورة من جديد لهذا الشخص. / Ce fichier appartient à une autre personne. Envoyez la photo à nouveau pour cette personne.', 403)
    }
    return data
  }
  for (const field of FILE_FIELDS) {
    if (!(field in data)) continue
    const next = relId(data[field])
    if (next === null || next === undefined || next === '') continue
    if (operation === 'create' || !isVolunteer(req.user)) { delete data[field]; continue }
    if (originalDoc && String(next) === String(relId(originalDoc[field]))) continue
    const file = await req.payload.findByID({ collection: 'volunteer-files', id: next as number, depth: 0, overrideAccess: true, disableErrors: true, req })
    if (!file || String(relId((file as { owner?: unknown }).owner)) !== String((req.user as { id: unknown }).id))
      throw new APIError('ملف غير صالح. ارفع الصورة من جديد. / Fichier non valide. Envoyez à nouveau la photo.', 403)
  }
  return data
}

/**
 * A photo or ID copy uploaded by the team in the admin has no owner, so its owner could not see it in
 * their own account (owner-only rule). Once such a file is attached to a volunteer, it becomes theirs.
 * Files already owned by someone are never changed (guardOwnFiles refuses attaching them elsewhere).
 */
async function claimAttachedFiles({ doc, req }: { doc: Record<string, unknown> & { id: number }; req: PayloadRequest }) {
  const ids = FILE_FIELDS.map((f) => relId(doc[f])).filter((v): v is number => typeof v === 'number' || (typeof v === 'string' && v !== ''))
  if (!ids.length) return doc
  await req.payload.update({
    collection: 'volunteer-files', overrideAccess: true, req, depth: 0,
    where: { and: [{ id: { in: ids } }, { owner: { exists: false } }] },
    data: { owner: doc.id } as never,
  })
  return doc
}

/** Age in whole years on the given day. */
const ageOn = (birth: string, now = new Date()) => {
  const b = new Date(birth)
  let age = now.getUTCFullYear() - b.getUTCFullYear()
  const m = now.getUTCMonth() - b.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < b.getUTCDate())) age--
  return age
}

const norm = (f: string, v: unknown): unknown => {
  if (v === undefined || v === '' || v === null) return null
  if (Array.isArray(v)) return v.length ? [...v].map(String).sort() : null
  if (typeof v === 'object' && v && 'id' in v) return (v as { id: unknown }).id
  if (f === 'birthDate') return new Date(String(v)).toISOString().slice(0, 10)
  if (f === 'email') return String(v).trim().toLowerCase()
  if (f === 'username') return normalizePhone(String(v)) ?? v
  return v
}
/** Locked fields whose value in this update differs from what is stored. */
function changedLockedFields(data: Record<string, unknown>, original: Record<string, unknown>) {
  return LOCKED_PROFILE_FIELDS.filter((f) => {
    if (!(f in data)) return false
    if (f === 'nationalId' && String(data[f] ?? '').includes('•')) return false // masked value sent back unchanged
    return JSON.stringify(norm(f, data[f])) !== JSON.stringify(norm(f, original[f]))
  })
}

/** Audit and e-mails when the membership state changes (submitted, approved, returned for correction). */
async function membershipChanged(req: PayloadRequest, doc: Record<string, unknown>, from: string) {
  const to = String(doc.memberStatus)
  const action = to === 'pending' ? 'membership.submitted' : to === 'member' ? 'membership.approved' : to === 'rejected' ? 'membership.returned' : 'membership.changed'
  await audit(req, { action, targetCollection: 'volunteers', targetId: doc.id as number, summary: `${from} → ${to}` })
  const email = doc.email as string | undefined
  if (to === 'pending') {
    const rules = await getVolunteerRules(req.payload)
    await sendMailSafe(req.payload.logger, {
      to: adminRecipients(rules.notifyEmail),
      subject: `طلب انخراط جديد / Nouvelle demande d’adhésion — ${doc.fullName ?? ''}`,
      html: bilingualHtml(
        { title: 'طلب انخراط جديد', lines: [`${doc.fullName ?? ''} أرسل استمارة الانخراط. يُقبل بعد أداء 100 درهم بالمقر.`] },
        { title: 'Nouvelle demande d’adhésion', lines: [`${doc.fullName ?? ''} a envoyé son formulaire. À valider après paiement de 100 MAD au siège.`] },
        { url: `${siteUrl()}/admin/membership`, ar: 'طلبات الانخراط', fr: 'Demandes d’adhésion' },
      ),
    })
    if (email) await sendMailSafe(req.payload.logger, {
      to: email,
      subject: 'توصلنا باستمارة انخراطك / Formulaire d’adhésion reçu',
      html: bilingualHtml(
        { title: 'توصلنا باستمارتك', lines: ['الخطوة التالية: أداء واجب الانخراط السنوي (100 درهم) بمقر الجمعية. بعد مراجعة الاستمارة والموافقة تصبح عضوًا منخرطًا وتظهر بطاقة عضويتك في حسابك.', 'التطوع منفصل عن الانخراط: يمكنك التقديم على فرص التطوع في أي وقت.'] },
        { title: 'Formulaire reçu', lines: ['Étape suivante : régler la cotisation annuelle (100 MAD) au siège de l’association. Après validation, vous serez membre adhérent et votre carte de membre apparaîtra dans votre espace.', 'Le bénévolat est distinct de l’adhésion : vous pouvez postuler aux missions à tout moment.'] },
        { url: `${siteUrl()}/ar/account`, urlFr: `${siteUrl()}/fr/account`, ar: 'حسابي', fr: 'Mon espace' },
      ),
    })
  }
  if ((to === 'member' || to === 'rejected') && email) {
    const ok = to === 'member'
    await sendMailSafe(req.payload.logger, {
      to: email,
      subject: ok ? 'تم قبول انخراطك / Adhésion validée' : 'استمارتك بحاجة إلى تصحيح / Formulaire à corriger',
      html: bilingualHtml(
        { title: ok ? 'مرحبًا بك عضوًا في الجمعية' : 'استمارتك بحاجة إلى تصحيح', lines: [ok ? `أصبحت عضوًا منخرطًا. رقم عضويتك: ${membershipNumber(doc.id as number)}. بطاقة عضويتك (رمز QR) وملف انخراطك في حسابك.` : String(doc.membershipNote ?? 'افتح ملفك لمعرفة ما يجب تصحيحه.')] },
        { title: ok ? 'Bienvenue parmi les membres' : 'Formulaire à corriger', lines: [ok ? `Vous êtes membre adhérent. Votre numéro de membre : ${membershipNumber(doc.id as number)}. Votre carte de membre (code QR) et votre dossier d’adhésion sont dans votre espace.` : String(doc.membershipNote ?? 'Ouvrez votre profil pour voir quoi corriger.')] },
        { url: `${siteUrl()}/ar/account`, urlFr: `${siteUrl()}/fr/account`, ar: 'حسابي', fr: 'Mon espace' },
      ),
    })
  }
}

/** Official-form fields that are personal data: names of changed ones go to the audit log, never values. */
const GUARDIAN_NEEDED = 'لمن هم دون 18 سنة، موافقة ولي الأمر ضرورية. / Avant 18 ans, l’accord d’un parent ou tuteur est obligatoire.'

const TRACKED = ['familyName', 'firstName', 'educationLevel', 'specialization', 'profession', 'nationalId', 'address', 'email', 'username',
  'maritalStatus', 'priorMembership', 'priorMembershipWhen', 'priorMembershipName', 'languages', 'skills', 'otherSkills', 'committees',
  'photo', 'photo2', 'idDocType', 'idCopy', 'idCopyBack', 'birthDate', 'guardianConsent', 'memberStatus', 'feePaidYear', 'filePhotos', 'fileIdCopy', 'fileForm', 'accountStatus']

export const Volunteers: CollectionConfig = {
  slug: 'volunteers',
  // Every account is here; the dashboard's own pages list volunteers and members separately.
  labels: { singular: t('حساب', 'Compte'), plural: t('كل الحسابات', 'Tous les comptes') },
  auth: {
    loginWithUsername: { allowEmailLogin: true, requireEmail: true, requireUsername: true },
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 24 * 7,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
    forgotPassword: {
      generateEmailSubject: () => 'إعادة تعيين كلمة المرور / Réinitialisation du mot de passe',
      generateEmailHTML: (args) => {
        const token = encodeURIComponent(String(args?.token ?? ''))
        return bilingualHtml(
          { title: 'إعادة تعيين كلمة المرور', lines: ['طلبت إعادة تعيين كلمة مرور حسابك. الرابط صالح لمدة ساعة.'] },
          { title: 'Réinitialisation du mot de passe', lines: ['Vous avez demandé à réinitialiser le mot de passe de votre compte. Le lien est valable une heure.'] },
          { url: `${siteUrl()}/ar/account/reset?token=${token}`, urlFr: `${siteUrl()}/fr/account/reset?token=${token}`, ar: 'اختيار كلمة مرور جديدة', fr: 'Choisir un nouveau mot de passe' },
        )
      },
    },
  },
  admin: {
    group: groups.accounts,
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'username', 'memberStatus', 'totalHours', 'createdAt'],
    listSearchableFields: ['fullName', 'email', 'username'],
    description: { ar: 'سجل كل الحسابات، متطوعين ومنخرطين معًا. للعمل اليومي استعمل صفحتي «المتطوعون» و«المنخرطون» في لوحة التحكم. بيانات شخصية: للمدير ومسؤول التطوع فقط.', fr: 'Registre de tous les comptes, bénévoles et membres ensemble. Au quotidien, utilisez les pages « Bénévoles » et « Membres » du tableau de bord. Données personnelles : administrateurs et responsables uniquement.' },
  },
  access: {
    // Registration is open to visitors (from the site); administrators and volunteer managers create accounts from the admin.
    create: ({ req }) => (isStaff(req.user) ? hasRole(req.user, 'admin', 'volunteerManager') : !isVolunteer(req.user)),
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
      guardOwnFiles as never,
      async ({ data, operation, req }) => {
        if (!data) return data
        // "Registration and applications open" (Volunteer settings) also closes sign-up on the server.
        if (operation === 'create' && !isStaff(req.user) && !(await getVolunteerRules(req.payload)).applicationsOpen)
          throw new APIError('التسجيل مغلق حاليًا. / Les inscriptions sont fermées pour le moment.', 403)
        // Server-side password rule (the forms ask for 8+ characters; the API must too).
        if (data.password !== undefined && data.password !== null && !passwordLengthOk(data.password))
          throw new APIError('كلمة المرور يجب أن تتكون من 8 إلى 128 حرفًا. / Le mot de passe doit comporter de 8 à 128 caractères.', 400)
        // A volunteer changes their password only through /api/volunteers/change-password, which checks
        // the current password first; a plain profile update can never set it.
        if (operation === 'update' && isVolunteer(req.user) && data.password !== undefined && !req.context?.passwordChangeVerified)
          throw new APIError('غيّر كلمة المرور من صفحة حسابك. / Changez votre mot de passe depuis votre espace.', 403)
        if (data.username !== undefined) data.username = normalizePhone(data.username as string) ?? data.username
        if (operation === 'create' && !isStaff(req.user)) {
          if (data.privacyConsent !== true) throw new APIError('يجب الموافقة على معالجة البيانات. / Le consentement au traitement des données est requis.', 400)
          // A volunteer account needs the simple volunteer profile only — never the membership form or a fee.
          if (volunteerProfileMissing(data).length)
            throw new APIError('أكمل الاسم والبريد والمستوى الدراسي وتاريخ الازدياد والجنس. / Indiquez nom, e-mail, niveau d’études, date de naissance et genre.', 400)
          if (guardianConsentMissing(data)) throw new APIError(GUARDIAN_NEEDED, 400)
          data.privacyConsentAt = new Date().toISOString()
        }
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc, operation }) => {
        // A new or changed address is unconfirmed until its owner opens the link sent to it.
        const changed = data.email !== undefined && String(data.email ?? '').toLowerCase() !== String(originalDoc?.email ?? '').toLowerCase()
        if (operation === 'create' || changed) {
          data.emailVerifiedAt = null
          data.emailVerificationSentAt = mailConfigured() && data.email ? new Date().toISOString() : null
        }
        return data
      },
      async ({ data, originalDoc, operation, req }) => {
        if (operation !== 'update' || !originalDoc) return data
        const status = String(originalDoc.memberStatus ?? 'applicant')
        const changed = changedLockedFields(data, originalDoc)
        // Volunteer side: once submitted (pending, member, former) the form is read-only until the team approves one edit.
        if (isVolunteer(req.user) && changed.length && FORM_LOCKED_STATUSES.includes(status) && originalDoc.editStatus !== 'approved')
          throw new APIError('استمارة الانخراط مقفلة. اطلب التعديل من صفحة ملفك. / Le formulaire d’adhésion est verrouillé. Demandez une modification depuis votre profil.', 403)
        if (isVolunteer(req.user) && data.submitForm) {
          // The approved edit is used up when the volunteer saves the form: it locks again.
          if (originalDoc.editStatus === 'approved') { data.editStatus = 'locked'; data.editRequestNote = null }
          // First submission (or after a correction request): the form goes to the review queue.
          if (status === 'applicant' || status === 'rejected') {
            const rules = await getVolunteerRules(req.payload)
            const merged = { ...originalDoc, ...data } as Record<string, unknown>
            if (merged.birthDate) merged.isMinor = ageOn(String(merged.birthDate)) < 18
            if (missingProfileFields(merged, { requireId: rules.collectNationalId }).length === 0) {
              data.memberStatus = 'pending'
              data.membershipSubmittedAt = new Date().toISOString()
              data.membershipNote = null
            }
          }
        }
        if (isStaff(req.user)) {
          // Team decisions on the edit request and on the membership.
          if (data.editStatus && data.editStatus !== originalDoc.editStatus) {
            if (data.editStatus === 'approved') { data.editApprovedAt = new Date().toISOString(); data.editApprovedBy = (req.user as { email?: string }).email ?? null }
            if (data.editStatus === 'locked') data.editRequestNote = null
          }
          if (data.memberStatus && data.memberStatus !== status) {
            data.membershipDecidedAt = new Date().toISOString()
            data.membershipDecidedBy = (req.user as { email?: string }).email ?? null
            // Approval = the 100 MAD fee was paid at the centre: record the year if nobody did.
            if (data.memberStatus === 'member' && !(data.feePaidYear ?? originalDoc.feePaidYear)) data.feePaidYear = new Date().getFullYear()
            if (data.memberStatus === 'member') data.membershipNote = null
          }
        }
        delete data.submitForm
        return data
      },
      async ({ data, originalDoc, req }) => {
        const merged = { ...(originalDoc ?? {}), ...data } as Record<string, unknown>
        const rules = await getVolunteerRules(req.payload)
        data.fullName = [merged.firstName, merged.familyName].filter(Boolean).join(' ').trim() || undefined
        if (data.formConsent === true && !originalDoc?.formConsent) {
          data.formConsentAt = new Date().toISOString()
          data.formConsentVersion = CONSENT_VERSION
        }
        if (merged.birthDate) data.isMinor = ageOn(String(merged.birthDate)) < 18
        data.profileComplete = missingProfileFields({ ...merged, isMinor: data.isMinor ?? merged.isMinor }, { requireId: rules.collectNationalId }).length === 0
        return data
      },
    ],
    afterChange: [
      claimAttachedFiles as never,
      async ({ doc, previousDoc, operation, req }) => {
        if (operation === 'create') {
          await audit(req, { action: 'volunteer.registered', targetCollection: 'volunteers', targetId: doc.id })
          // Registration message with the confirmation link; "registration complete" follows once confirmed.
          if (doc.email) await sendVerificationMail(doc as never, { welcome: true }).catch((err) => req.payload.logger.error({ err, msg: 'verification mail not sent' }))
          return doc
        }
        if (doc.email && doc.email !== previousDoc?.email) await sendVerificationMail(doc as never).catch((err) => req.payload.logger.error({ err, msg: 'verification mail not sent' }))
        const changed = TRACKED.filter((f) => JSON.stringify(doc[f] ?? null) !== JSON.stringify(previousDoc?.[f] ?? null))
        if (changed.length) await audit(req, { action: 'volunteer.updated', targetCollection: 'volunteers', targetId: doc.id, summary: `fields: ${changed.join(', ')}` })
        if (doc.memberStatus !== previousDoc?.memberStatus) await membershipChanged(req, doc as Record<string, unknown>, String(previousDoc?.memberStatus ?? 'applicant'))
        if (doc.editStatus !== previousDoc?.editStatus) {
          const from = previousDoc?.editStatus ?? 'locked'
          const action = doc.editStatus === 'approved' ? 'volunteer.editApproved'
            : doc.editStatus === 'requested' ? 'volunteer.editRequested'
            : from === 'approved' && isVolunteer(req.user) ? 'volunteer.editUsed'
            : from === 'requested' ? 'volunteer.editRefused' : 'volunteer.editLocked'
          await audit(req, { action, targetCollection: 'volunteers', targetId: doc.id })
          if (doc.email && (action === 'volunteer.editApproved' || action === 'volunteer.editRefused')) {
            const approved = action === 'volunteer.editApproved'
            await sendMailSafe(req.payload.logger, {
              to: doc.email,
              subject: approved ? 'يمكنك الآن تعديل استمارتك / Vous pouvez modifier votre formulaire' : 'طلب تعديل الاستمارة / Demande de modification',
              html: bilingualHtml(
                { title: approved ? 'تمت الموافقة على طلب التعديل' : 'لم تتم الموافقة على طلب التعديل', lines: [approved ? 'يمكنك تعديل استمارة الانخراط مرة واحدة. بعد الحفظ تُقفل من جديد.' : 'تواصل مع الجمعية لمزيد من التوضيح.'] },
                { title: approved ? 'Modification autorisée' : 'Modification non autorisée', lines: [approved ? 'Vous pouvez modifier votre formulaire une fois. Il se verrouille à nouveau après l’enregistrement.' : 'Contactez l’association pour plus d’informations.'] },
                approved ? { url: `${siteUrl()}/ar/account/profile`, urlFr: `${siteUrl()}/fr/account/profile`, ar: 'تعديل الاستمارة', fr: 'Modifier le formulaire' } : undefined,
              ),
            })
          }
        }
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
    // Who this person is (volunteer, member, or both) with the matching shortcuts; stores nothing.
    { name: 'personBanner', type: 'ui', admin: { components: { Field: '/components/admin/MemberFileLinks#PersonBanner' } } },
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
          label: t('المعلومات والتطوع', 'Informations et bénévolat'),
          description: t('الملف البسيط لكل حساب. هذا كل ما يحتاجه المتطوع: لا انخراط ولا أداء.', 'Le profil simple de chaque compte. C’est tout ce qu’il faut à un bénévole : ni adhésion ni cotisation.'),
          fields: [
            { type: 'row', fields: [text('familyName', 'الاسم العائلي', 'Nom de famille'), text('firstName', 'الاسم الشخصي', 'Prénom')] },
            { name: 'educationLevel', type: 'select', options: educationLevelOptions, label: t('المستوى الدراسي', 'Niveau d’études'), access: { read: selfOrTeamField, update: selfOrTeamField } },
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
            {
              // Volunteer profile (name, e-mail, education, age, gender) — not part of the membership form.
              name: 'gender', type: 'select', label: t('الجنس', 'Genre'), options: genderOptions as never,
              access: { read: selfOrTeamField, update: selfOrTeamField },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'emailVerifiedAt', type: 'date', label: t('تاريخ تأكيد البريد', 'E-mail confirmé le'),
                  admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' }, description: t('إلزامي قبل المشاركة في أي نشاط. يؤكده صاحبه برابط يصله، أو يؤكده الفريق من الزر أعلى الصفحة.', 'Obligatoire avant toute mission. La personne confirme par le lien reçu, ou l’équipe par le bouton en haut de page.') },
                  access: { read: selfOrTeamField, update: () => false, create: () => false },
                },
                { name: 'emailVerificationSentAt', type: 'date', label: t('أُرسل رابط التأكيد في', 'Lien envoyé le'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { read: selfOrTeamField, update: () => false, create: () => false } },
              ],
            },
            { name: 'isMinor', type: 'checkbox', label: t('قاصر (أقل من 18 سنة)', 'Mineur (moins de 18 ans)'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
            {
              name: 'guardianConsent', type: 'checkbox',
              label: t('موافقة ولي الأمر (للقاصرين)', 'Accord du représentant légal (mineurs)'),
              admin: {
                description: t('ضرورية قبل التقديم على أي نشاط أو القبول فيه. يؤكدها صاحب الحساب، أو يضعها الفريق بعد استلام الموافقة.', 'Obligatoire avant toute candidature ou acceptation. Confirmée par la personne, ou cochée par l’équipe après réception de l’accord.'),
                 condition: (d) => Boolean(d?.isMinor) },
              access: { read: selfOrTeamField, update: selfOrTeamField },
            },
            {
              name: 'accountStatus', type: 'select', defaultValue: 'active', label: t('حالة الحساب', 'Compte'),
              options: [
                { value: 'active', label: t('نشط', 'Actif') },
                { value: 'suspended', label: t('موقوف', 'Suspendu') },
              ],
              access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
            },
            {
              name: 'totalHours', type: 'number', defaultValue: 0, label: t('مجموع ساعات التطوع', 'Total des heures'),
              admin: { readOnly: true },
              access: { read: selfOrTeamField, update: () => false, create: () => false },
            },
            { name: 'notes', type: 'textarea', label: t('ملاحظات داخلية', 'Notes internes'), access: { read: volunteerTeamField, update: volunteerTeamField, create: volunteerTeamField } },
            {
              type: 'collapsible', label: t('الموافقات وحذف الحساب', 'Consentements et suppression'), admin: { initCollapsed: true },
              fields: [
                { name: 'privacyConsent', type: 'checkbox', label: t('موافقة على معالجة البيانات', 'Consentement au traitement des données'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
                { name: 'privacyConsentAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, label: t('تاريخها', 'Date'), access: { read: selfOrTeamField, update: () => false } },
                { name: 'deletionRequestedAt', type: 'date', label: t('طلب حذف الحساب', 'Suppression demandée le'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false } },
              ],
            },
          ],
        },
        {
          label: t('الانخراط (العضوية)', 'Adhésion (membre)'),
          description: t('اختياري ومنفصل عن التطوع: استمارة رسمية + 100 درهم + موافقة الجمعية. اترك الصفة «متطوع فقط» لمن لم يطلب الانخراط.', 'Facultatif et distinct du bénévolat : formulaire officiel + 100 MAD + validation. Laissez « Bénévole uniquement » si la personne n’a pas demandé à adhérer.'),
          fields: [
            {
              name: 'memberStatus', type: 'select', defaultValue: 'applicant', index: true, label: t('الصفة (الانخراط)', 'Statut (adhésion)'),
              options: [
                { value: 'applicant', label: t('متطوع فقط (لم يطلب الانخراط)', 'Bénévole uniquement (adhésion non demandée)') },
                { value: 'pending', label: t('طلب انخراط ينتظر الموافقة', 'Demande d’adhésion à valider') },
                { value: 'member', label: t('عضو منخرط', 'Membre adhérent') },
                { value: 'rejected', label: t('طلب انخراط أُعيد للتصحيح', 'Demande d’adhésion à corriger') },
                { value: 'former', label: t('عضو منخرط سابق', 'Ancien membre adhérent') },
              ],
              admin: {
                components: { Cell: '/components/admin/StatusCell#StatusCell' },
                description: t('منفصل عن التطوع: لا يؤثر على التقديم على الفرص. وافق على الطلبات من صفحة «المنخرطون» بعد أداء 100 درهم بالمقر.', 'Distinct du bénévolat : sans effet sur les candidatures. Validez depuis la page « Membres », après paiement de 100 MAD au siège.'),
              },
              access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
            },
            {
              name: 'membershipNote', type: 'textarea', label: t('ملاحظة لصاحب الاستمارة (سبب الإرجاع للتصحيح)', 'Message à la personne (motif du renvoi)'),
              admin: { condition: (d) => d?.memberStatus === 'rejected' },
              access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
            },
            {
              // Shown only once there is a membership request: a plain volunteer has no membership file.
              type: 'collapsible', label: t('ملف الانخراط', 'Dossier d’adhésion'), admin: { condition: (d) => hasMembershipFile(d?.memberStatus) },
              fields: [
                {
                  name: 'feePaidYear', type: 'number', label: t('سنة أداء واجب الانخراط (100 درهم)', 'Cotisation (100 MAD) payée pour l’année'),
                  access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField },
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'membershipSubmittedAt', type: 'date', label: t('أُرسلت الاستمارة في', 'Formulaire envoyé le'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { read: selfOrTeamField, update: () => false, create: () => false } },
                    { name: 'membershipDecidedAt', type: 'date', label: t('تاريخ القرار', 'Décision le'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { read: selfOrTeamField, update: () => false, create: () => false } },
                    { name: 'membershipDecidedBy', type: 'text', label: t('صاحب القرار', 'Décidé par'), admin: { readOnly: true }, access: { read: volunteerTeamField, update: () => false, create: () => false } },
                  ],
                },
                {
                  type: 'collapsible', label: t('ملف الانخراط الورقي', 'Dossier d’adhésion papier'),
                  fields: [{ type: 'row', fields: [
                    { name: 'filePhotos', type: 'checkbox', label: t('تسلّمنا صورتين شمسيتين', '2 photos d’identité reçues'), access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField } },
                    { name: 'fileIdCopy', type: 'checkbox', label: t('تسلّمنا نسخة البطاقة الوطنية', 'Copie de la CIN reçue'), access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField } },
                    { name: 'fileForm', type: 'checkbox', label: t('تسلّمنا الاستمارة موقعة', 'Formulaire signé reçu'), access: { read: selfOrTeamField, update: volunteerTeamField, create: volunteerTeamField } },
                  ] }],
                  admin: { description: t('ملف الانخراط الورقي: صورتان، نسخة البطاقة، الاستمارة الموقعة، وواجب 100 درهم. يرى صاحب الاستمارة في حسابه ما تم تسليمه.', 'Dossier papier : 2 photos, copie CIN, formulaire signé, cotisation de 100 MAD. La personne voit dans son espace ce qui a été reçu.') },
                },
                {
                  type: 'collapsible', label: t('تعديل الاستمارة', 'Modification du formulaire'),
                  admin: { description: t('بعد اكتمال الاستمارة تُقفل. إذا طلب صاحبها تعديلًا، اختر «مسموح بتعديل واحد» ثم احفظ؛ تُقفل تلقائيًا بعد أن يحفظ تعديله. لرفض الطلب اختر «مقفلة».', 'Une fois complet, le formulaire est verrouillé. Si la personne demande une modification, choisissez « Une modification autorisée » puis enregistrez ; il se reverrouille après son enregistrement. Pour refuser, choisissez « Verrouillé ».') },
                  fields: [
                    {
                      name: 'editStatus', type: 'select', defaultValue: 'locked', index: true, label: t('حالة الاستمارة', 'État du formulaire'),
                      options: [
                        { value: 'locked', label: t('مقفلة', 'Verrouillé') },
                        { value: 'requested', label: t('طلب تعديل قيد الانتظار', 'Demande de modification en attente') },
                        { value: 'approved', label: t('مسموح بتعديل واحد', 'Une modification autorisée') },
                      ],
                      admin: { components: { Cell: '/components/admin/StatusCell#StatusCell' } },
                      access: { read: selfOrTeamField, update: volunteerTeamField, create: () => false },
                    },
                    { name: 'editRequestNote', type: 'textarea', label: t('سبب طلب التعديل (من صاحب الاستمارة)', 'Motif de la demande (de la personne)'), admin: { readOnly: true }, access: { read: selfOrTeamField, update: () => false, create: () => false } },
                    {
                      type: 'row', fields: [
                        { name: 'editRequestedAt', type: 'date', label: t('تاريخ الطلب', 'Demandé le'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { read: selfOrTeamField, update: () => false, create: () => false } },
                        { name: 'editApprovedAt', type: 'date', label: t('تاريخ الموافقة', 'Autorisé le'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { read: volunteerTeamField, update: () => false, create: () => false } },
                        { name: 'editApprovedBy', type: 'text', label: t('وافق عليه', 'Autorisé par'), admin: { readOnly: true }, access: { read: volunteerTeamField, update: () => false, create: () => false } },
                      ],
                    },
                  ],
                },
                {
                  type: 'collapsible', label: t('الاستمارة الرسمية (صور ووثائق وبيانات)', 'Formulaire officiel (photos, pièces, données)'),
                  fields: [
                    text('specialization', 'التخصص الدراسي', 'Spécialité'),
                    {
                      type: 'row',
                      fields: [
                        { name: 'photo', type: 'upload', relationTo: 'volunteer-files', label: t('الصورة 1', 'Photo 1'), access: { read: selfOrTeamField, update: selfOrTeamField } },
                        { name: 'photo2', type: 'upload', relationTo: 'volunteer-files', label: t('الصورة 2', 'Photo 2'), access: { read: selfOrTeamField, update: selfOrTeamField } },
                      ],
                    },
                    text('profession', 'المهنة', 'Profession'),
                    {
                      name: 'nationalId', type: 'text',
                      label: t('رقم البطاقة الوطنية', 'N° de la carte nationale (CIN)'),
                      admin: { description: t('مشفّر في قاعدة البيانات. يظهر كاملًا للمدير ومسؤول التطوع فقط، وكل اطلاع يُسجَّل.', 'Chiffré en base. Visible en entier par l’administrateur et le responsable bénévoles uniquement ; chaque consultation est journalisée.') },
                      access: { read: selfOrTeamField, update: adminOrSelfField, create: adminOrSelfField },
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
                            // Unchanged number (a team member re-saving the record sees it in clear): keep the stored ciphertext.
                            if (originalDoc?.id) {
                              const stored = (await req.payload.db.findOne({ collection: 'volunteers', where: { id: { equals: originalDoc.id } }, req })) as { nationalId?: string | null } | null
                              if (stored?.nationalId && isEncrypted(stored.nationalId) && decrypt(stored.nationalId) === plain) return stored.nationalId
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
                            if (hasRole(req.user, 'admin', 'volunteerManager')) {
                              if (!findMany) void audit(req, { action: 'volunteer.nationalIdViewed', targetCollection: 'volunteers', targetId: originalDoc?.id })
                              return plain
                            }
                            return mask(plain) // the volunteer sees only the last characters
                          },
                        ],
                      },
                    },
                    { name: 'address', type: 'textarea', maxLength: 400, label: t('العنوان', 'Adresse'), access: { read: selfOrTeamField, update: selfOrTeamField } },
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
                    text('otherSkills', 'مهارات أخرى', 'Autres compétences', { maxLength: 300 }),
                    { name: 'committees', type: 'select', hasMany: true, label: t('اللجان التي ترى نفسك فيها', 'Commissions souhaitées'), options: labelsFor(committeeOptions), access: { read: selfOrTeamField, update: selfOrTeamField } },
                    {
                      name: 'idDocType', type: 'select', options: labelsFor(idDocTypeOptions), label: t('وثيقة إثبات الهوية', 'Pièce d’identité'),
                      access: { read: selfOrTeamField, update: selfOrTeamField },
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'idCopy', type: 'upload', relationTo: 'volunteer-files',
                          label: t('نسخة الوثيقة (الوجه الأمامي / صفحة الجواز)', 'Copie (recto / page du passeport)'),
                          access: { read: selfOrTeamField, update: selfOrTeamField },
                        },
                        {
                          name: 'idCopyBack', type: 'upload', relationTo: 'volunteer-files',
                          label: t('الوجه الخلفي للبطاقة الوطنية', 'Verso de la CIN'),
                          admin: { condition: (d) => d?.idDocType !== 'passport' },
                          access: { read: selfOrTeamField, update: selfOrTeamField },
                        },
                      ],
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
                    {
                      name: 'profileComplete', type: 'checkbox', label: t('استمارة الانخراط مكتملة', 'Formulaire d’adhésion complet'), index: true,
                      admin: { readOnly: true, components: { Cell: '/components/admin/YesNoCell#YesNoCell' } },
                      access: { read: selfOrTeamField, update: () => false, create: () => false },
                    },
                  ],
                },
              ],
            },
            { name: 'submitForm', type: 'checkbox', virtual: true, admin: { hidden: true }, access: { read: () => false, update: selfOrTeamField } },
          ],
        },
      ],
    },
  ],
}

export const volunteerPhone = (v: { username?: string | null }) => formatPhone(v.username)
export const volunteerAccess = { selfOrTeam, volunteerTeam }
