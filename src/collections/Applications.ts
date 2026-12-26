import { APIError, type CollectionConfig, type FieldAccess } from 'payload'

import { audit } from '../lib/audit.ts'
import { bilingualHtml, sendMailSafe, siteUrl } from '../lib/mail.ts'
import { hasRole, isVolunteer, volunteerTeamField } from '../lib/access.ts'
import { guardianConsentMissing } from '../lib/volunteerProfile.ts'
import { groups } from './fields.ts'

const t = (ar: string, fr: string) => ({ ar, fr })
const teamOrOwner: FieldAccess = ({ req, doc }) =>
  hasRole(req.user, 'admin', 'volunteerManager') || (isVolunteer(req.user) && String((doc?.volunteer as { id?: unknown })?.id ?? doc?.volunteer) === String((req.user as { id: unknown }).id))
const never: FieldAccess = () => false

export const applicationStatuses = [
  { value: 'submitted', label: t('جديد – في انتظار المراجعة', 'Nouvelle – à examiner') },
  { value: 'reviewing', label: t('قيد المراجعة', 'En cours d’examen') },
  { value: 'accepted', label: t('مقبول', 'Acceptée') },
  { value: 'waitlisted', label: t('لائحة الانتظار', 'Liste d’attente') },
  { value: 'rejected', label: t('غير مقبول', 'Non retenue') },
  { value: 'withdrawn', label: t('ألغاه المتطوع', 'Retirée par le bénévole') },
] as const

const statusMail: Record<string, { ar: string; fr: string } | undefined> = {
  accepted: t('تم قبول طلبك. سيظهر رمز الحضور (QR) في حسابك يوم النشاط.', 'Votre candidature est acceptée. Votre code de présence (QR) apparaîtra dans votre espace le jour de la mission.'),
  waitlisted: t('طلبك في لائحة الانتظار. سنخبرك إن توفر مكان.', 'Votre candidature est sur liste d’attente. Nous vous préviendrons si une place se libère.'),
  rejected: t('شكرًا لاهتمامك. لم يتم قبول طلبك لهذه الفرصة، وننتظر مشاركتك في فرص قادمة.', 'Merci pour votre intérêt. Votre candidature n’a pas été retenue pour cette mission ; nous espérons vous voir sur les prochaines.'),
}

/**
 * One application = one volunteer for one opportunity (unique together). Created only through
 * POST /api/applications/apply. Keeps a snapshot of the opportunity so nothing is lost if it is deleted.
 */
export const Applications: CollectionConfig = {
  slug: 'applications',
  labels: { singular: t('طلب تطوع', 'Candidature'), plural: t('طلبات التطوع', 'Candidatures') },
  admin: {
    group: groups.volunteers,
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'volunteerName', 'status', 'attendedAt', 'createdAt'],
    // Only real text fields: naming the whole "opportunityTitle" group here made every search fail and hang blank.
    listSearchableFields: ['reference', 'volunteerName', 'opportunityTitle.ar', 'opportunityTitle.fr'],
    description: t('قائمة المراجعة: صفِّ حسب الحالة «جديد».', 'File d’examen : filtrez sur le statut « Nouvelle ».'),
  },
  indexes: [{ fields: ['volunteer', 'opportunity'], unique: true }],
  defaultSort: '-createdAt',
  access: {
    create: () => false, // only through the apply endpoint
    read: ({ req }) => (hasRole(req.user, 'admin', 'volunteerManager') ? true : isVolunteer(req.user) ? { volunteer: { equals: (req.user as { id: number }).id } } : false),
    update: ({ req }) => hasRole(req.user, 'admin', 'volunteerManager'),
    delete: ({ req }) => hasRole(req.user, 'admin'),
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req, operation }) => {
        // Nobody joins an event with an unconfirmed address, even if they applied before this rule existed.
        if (operation === 'update' && data.status === 'accepted' && originalDoc?.status !== 'accepted') {
          const id = (originalDoc?.volunteer as { id?: number })?.id ?? originalDoc?.volunteer
          const v = id ? await req.payload.findByID({ collection: 'volunteers', id, depth: 0, overrideAccess: true, disableErrors: true, req }) : null
          if (v && guardianConsentMissing(v as never)) throw new APIError('هذا المتطوع دون 18 سنة وموافقة ولي أمره غير مسجلة. سجّلها في حسابه أولًا. / Ce bénévole a moins de 18 ans et l’accord de son représentant légal manque. Enregistrez-le d’abord dans son compte.', 409)
          if (!v?.emailVerifiedAt) throw new APIError('لم يؤكد هذا المتطوع بريده بعد. لا يمكن قبوله قبل التأكيد. / Ce bénévole n’a pas encore confirmé son e-mail. Confirmation requise avant de l’accepter.', 409)
        }
        if (operation === 'update' && data.status && data.status !== originalDoc?.status && hasRole(req.user, 'admin', 'volunteerManager')) {
          data.decidedAt = new Date().toISOString()
          data.decidedBy = (req.user as { id: number }).id
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        if (operation !== 'update' || doc.status === previousDoc?.status) return doc
        // The mission cards show places taken: refresh them as soon as someone is accepted or no longer is.
        if (doc.status === 'accepted' || previousDoc?.status === 'accepted') (await import('../hooks/revalidate.ts')).refreshSite()
        await audit(req, { action: 'application.statusChanged', targetCollection: 'applications', targetId: doc.id, summary: `${previousDoc?.status} → ${doc.status}` })
        const message = statusMail[doc.status]
        if (!message || !hasRole(req.user, 'admin', 'volunteerManager')) return doc
        const volunteer = await req.payload.findByID({ collection: 'volunteers', id: doc.volunteer?.id ?? doc.volunteer, depth: 0, overrideAccess: true }).catch(() => null)
        if (volunteer?.email)
          await sendMailSafe(req.payload.logger, {
            to: volunteer.email,
            subject: `طلبك ${doc.reference} / Votre candidature ${doc.reference}`,
            html: bilingualHtml(
              { title: doc.opportunityTitle?.ar ?? doc.reference, lines: [message.ar] },
              { title: doc.opportunityTitle?.fr ?? doc.reference, lines: [message.fr] },
              { url: `${siteUrl()}/ar/account`, urlFr: `${siteUrl()}/fr/account`, ar: 'حسابي', fr: 'Mon espace' },
            ),
          })
        return doc
      },
    ],
  },
  fields: [
    { name: 'reference', type: 'text', required: true, unique: true, label: t('المرجع', 'Référence'), admin: { readOnly: true }, access: { update: never } },
    {
      type: 'row',
      fields: [
        { name: 'volunteer', type: 'relationship', relationTo: 'volunteers', index: true, label: t('المتطوع', 'Bénévole'), admin: { readOnly: true }, access: { update: never } },
        { name: 'opportunity', type: 'relationship', relationTo: 'opportunities', index: true, label: t('فرصة التطوع', 'Mission'), admin: { readOnly: true }, access: { update: never } },
      ],
    },
    { name: 'volunteerName', type: 'text', label: t('اسم المتطوع', 'Nom du bénévole'), admin: { readOnly: true }, access: { update: never } },
    {
      name: 'opportunityTitle', type: 'group', label: t('الفرصة (نسخة محفوظة)', 'Mission (copie conservée)'),
      admin: { readOnly: true, description: t('تبقى محفوظة حتى لو حُذفت الفرصة.', 'Conservée même si la mission est supprimée.') },
      access: { update: never },
      fields: [
        { type: 'row', fields: [{ name: 'ar', type: 'text', label: 'AR' }, { name: 'fr', type: 'text', label: 'FR' }] },
        { type: 'row', fields: [
          { name: 'startsAt', type: 'date', label: t('البداية', 'Début'), admin: { date: { pickerAppearance: 'dayAndTime' } } },
          { name: 'endsAt', type: 'date', label: t('النهاية', 'Fin'), admin: { date: { pickerAppearance: 'dayAndTime' } } },
          { name: 'hours', type: 'number', label: t('الساعات', 'Heures') },
        ] },
      ],
    },
    {
      name: 'status', type: 'select', required: true, defaultValue: 'submitted', index: true,
      label: t('الحالة', 'Statut'), options: applicationStatuses.map((s) => ({ ...s })),
      admin: { position: 'sidebar', components: { Cell: '/components/admin/StatusCell#StatusCell' } },
    },
    { name: 'assignedTo', type: 'relationship', relationTo: 'users', label: t('المسؤول عن الملف', 'Responsable'), admin: { position: 'sidebar' } },
    { name: 'decidedAt', type: 'date', label: t('تاريخ القرار', 'Décidé le'), admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { update: never } },
    { name: 'decidedBy', type: 'relationship', relationTo: 'users', label: t('بقرار من', 'Décidé par'), admin: { position: 'sidebar', readOnly: true }, access: { update: never } },
    { name: 'motivation', type: 'textarea', label: t('رسالة المتطوع', 'Message du bénévole'), admin: { readOnly: true }, access: { update: never } },
    { name: 'internalNotes', type: 'textarea', label: t('ملاحظات داخلية (لا يراها المتطوع)', 'Notes internes (invisibles du bénévole)'), access: { read: volunteerTeamField } },
    {
      type: 'collapsible', label: t('الحضور والساعات والشهادة', 'Présence, heures et attestation'),
      fields: [
        { type: 'row', fields: [
          { name: 'attendedAt', type: 'date', label: t('تم تسجيل الحضور', 'Présence scannée le'), admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } }, access: { update: never, read: teamOrOwner } },
          { name: 'attendanceBy', type: 'relationship', relationTo: 'users', label: t('بواسطة', 'Par'), admin: { readOnly: true }, access: { update: never, read: volunteerTeamField } },
        ] },
        { type: 'row', fields: [
          { name: 'hoursCredited', type: 'number', label: t('الساعات المحتسبة', 'Heures créditées'), admin: { readOnly: true }, access: { update: never, read: teamOrOwner } },
          { name: 'creditedAt', type: 'date', label: t('تاريخ الاحتساب', 'Créditées le'), admin: { readOnly: true }, access: { update: never, read: teamOrOwner } },
        ] },
        { type: 'row', fields: [
          { name: 'certificateNumber', type: 'text', unique: true, index: true, label: t('الرقم المرجعي للشهادة', 'Numéro du certificat'), admin: { readOnly: true }, access: { update: never, read: teamOrOwner } },
          { name: 'certificateCode', type: 'text', unique: true, index: true, label: t('رمز التحقق (QR)', 'Code de vérification (QR)'), admin: { readOnly: true }, access: { update: never, read: teamOrOwner } },
        ] },
      ],
    },
  ],
}
