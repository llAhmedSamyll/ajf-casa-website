import { APIError, type Access, type CollectionConfig, type PayloadRequest } from 'payload'
import { adminField, adminOnly, hasRole, hiddenUnless, isStaff } from '../lib/access.ts'
import { bilingualHtml, siteUrl } from '../lib/mail.ts'
import { groups } from './fields.ts'

// Only team accounts: a volunteer session must never match a team member with the same number.
const selfOrAdmin: Access = ({ req }) => (hasRole(req.user, 'admin') ? true : isStaff(req.user) ? { id: { equals: req.user!.id } } : false)

/** The site must always keep one administrator, or nobody could give roles again. */
async function keepOneAdmin(req: PayloadRequest, id: unknown) {
  const { totalDocs } = await req.payload.count({ collection: 'users', where: { and: [{ role: { equals: 'admin' } }, { id: { not_equals: id } }] }, overrideAccess: true, req })
  if (!totalDocs) throw new APIError('هذا آخر مدير. عيّن مديرًا آخر أولًا. / C’est le dernier administrateur. Nommez-en un autre d’abord.', 409)
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', fr: 'Utilisateur' }, plural: { ar: 'المستخدمون', fr: 'Utilisateurs' } },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 60 * 60 * 4,
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
    forgotPassword: {
      generateEmailSubject: () => 'إعادة تعيين كلمة مرور لوحة التحكم / Mot de passe du tableau de bord',
      generateEmailHTML: (args) => bilingualHtml(
        { title: 'إعادة تعيين كلمة المرور', lines: ['طلبت إعادة تعيين كلمة مرور لوحة التحكم. الرابط صالح لمدة ساعة. إن لم تطلب ذلك فتجاهل الرسالة.'] },
        { title: 'Réinitialisation du mot de passe', lines: ['Vous avez demandé à réinitialiser votre mot de passe du tableau de bord. Le lien est valable une heure. Sinon, ignorez ce message.'] },
        { url: `${siteUrl()}/admin/reset/${encodeURIComponent(String(args?.token ?? ''))}`, ar: 'اختيار كلمة مرور جديدة', fr: 'Choisir un nouveau mot de passe' },
      ),
    },
  },
  admin: {
    group: groups.admin, useAsTitle: 'email', defaultColumns: ['name', 'email', 'role'], hidden: hiddenUnless('admin'),
    description: { ar: 'فريق لوحة التحكم. يمكن إعطاء الدور نفسه لأي عدد من الأشخاص: أنشئ لكل شخص حسابه الخاص واختر دوره.', fr: 'L’équipe du tableau de bord. Un même rôle peut être donné à autant de personnes que nécessaire : créez un compte par personne et choisissez son rôle.' },
  },
  access: { create: adminOnly, delete: adminOnly, read: selfOrAdmin, update: selfOrAdmin },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // The very first account is the administrator.
        if (operation === 'create' && (await req.payload.count({ collection: 'users', req })).totalDocs === 0) data.role = 'admin'
        return data
      },
      async ({ data, originalDoc, operation, req }) => {
        if (operation === 'update' && originalDoc?.role === 'admin' && data.role && data.role !== 'admin') await keepOneAdmin(req, originalDoc.id)
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const user = await req.payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true, disableErrors: true, req })
        if (user?.role === 'admin') await keepOneAdmin(req, id)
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
      admin: { description: {
        ar: 'مدير: كل شيء. مسؤول التطوع: المتطوعون والمنخرطون والفرص والحضور والصور والوثائق الشخصية. محرر المحتوى: المشاريع والأخبار والصفحات والشركاء والصور، بلا حذف.',
        fr: 'Administrateur : tout. Responsable bénévoles : bénévoles, membres, missions, présence, photos et pièces. Éditeur : projets, actualités, pages, partenaires et images, sans suppression.',
      } },
      options: [
        { value: 'admin', label: { ar: 'مدير', fr: 'Administrateur' } },
        { value: 'editor', label: { ar: 'محرر المحتوى', fr: 'Éditeur' } },
        { value: 'volunteerManager', label: { ar: 'مسؤول التطوع', fr: 'Responsable bénévoles' } },
      ],
    },
  ],
}
