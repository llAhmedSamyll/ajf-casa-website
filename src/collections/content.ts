import type { CollectionConfig, Field } from 'payload'
import { requireBothLanguages } from '../hooks/publishing.ts'
import { revalidateDeleted, revalidateDoc } from '../hooks/revalidate.ts'
import { adminOnly, contentRead, contentTeam, hiddenUnless, opportunityRead, opportunityTeam } from '../lib/access.ts'
import { body, cover, groups, labels, location, order, published, slug, summary, title, trip } from './fields.ts'

const access = { read: contentRead, create: contentTeam, update: contentTeam, delete: adminOnly }
const refresh = { afterChange: [revalidateDoc], afterDelete: [revalidateDeleted] }
const hooks = { beforeChange: [requireBothLanguages('title')], ...refresh }

export const Pages: CollectionConfig = {
  slug: 'pages', labels: labels('صفحة', 'الصفحات', 'Page', 'Pages'),
  admin: { group: groups.content, hidden: hiddenUnless('admin', 'editor'), useAsTitle: 'title', defaultColumns: ['title', 'key', 'published'] },
  access, hooks,
  fields: [
    title, slug, body, cover,
    {
      name: 'key', type: 'select', unique: true, index: true,
      label: { ar: 'مكانها في الموقع', fr: 'Place sur le site' },
      admin: {
        position: 'sidebar',
        description: { ar: 'اختر «من نحن» لصفحة التعريف. اتركه فارغًا لصفحة عادية.', fr: '« Qui sommes-nous » pour la page de présentation ; vide pour une page simple.' },
      },
      options: [
        { value: 'about', label: { ar: 'من نحن', fr: 'Qui sommes-nous' } },
        { value: 'privacy', label: { ar: 'سياسة الخصوصية', fr: 'Confidentialité' } },
        { value: 'transparency', label: { ar: 'الشفافية', fr: 'Transparence' } },
      ],
    },
    published,
  ],
}

const domainField: Field = {
  name: 'domain', type: 'select', label: { ar: 'المجال', fr: 'Domaine' },
  admin: { components: { Cell: '/components/admin/Cells#ChoiceCell' } },
  options: [
    { value: 'solidarity', label: { ar: 'التضامن', fr: 'Solidarité' } },
    { value: 'health', label: { ar: 'الصحة', fr: 'Santé' } },
    { value: 'education', label: { ar: 'التعليم', fr: 'Éducation' } },
    { value: 'environment', label: { ar: 'البيئة', fr: 'Environnement' } },
    { value: 'social', label: { ar: 'العمل الإنساني', fr: 'Action humanitaire' } },
  ],
}

/** Dates and times of a mission are entered and shown in Moroccan time, wherever the editor is. */
const casablanca = {
  defaultTimezone: 'Africa/Casablanca',
  supportedTimezones: [{ label: 'الدار البيضاء / Casablanca', value: 'Africa/Casablanca' }],
}

export const Projects: CollectionConfig = {
  slug: 'projects', labels: labels('مشروع', 'المشاريع', 'Projet', 'Projets'),
  admin: { group: groups.content, hidden: hiddenUnless('admin', 'editor'), useAsTitle: 'title', defaultColumns: ['title', 'domain', 'date', 'state', 'published'] },
  access, hooks, defaultSort: '-date',
  fields: [
    title, slug, summary, body,
    domainField,
    { name: 'date', type: 'date', label: { ar: 'التاريخ', fr: 'Date' } },
    location,
    {
      name: 'state', type: 'select', defaultValue: 'completed', label: { ar: 'الحالة', fr: 'État' },
      options: [{ value: 'ongoing', label: { ar: 'جارٍ', fr: 'En cours' } }, { value: 'completed', label: { ar: 'منجز', fr: 'Réalisé' } }],
      admin: { description: { ar: 'المشاريع الجارية تظهر أولًا على الموقع، ثم الأحدث تاريخًا.', fr: 'Les projets en cours s’affichent d’abord, puis les plus récents.' }, components: { Cell: '/components/admin/Cells#ChoiceCell' } },
    },
    {
      name: 'results', type: 'text', localized: true, label: { ar: 'النتائج الموثقة', fr: 'Résultats documentés' },
      admin: { description: { ar: 'جملة قصيرة بأرقام مؤكدة، مثل: «حوالي 120 أسرة، نحو 500 شخص». تظهر على بطاقة المشروع.', fr: 'Une phrase courte avec des chiffres vérifiés, par exemple « Environ 120 familles, près de 500 personnes ». Affichée sur la carte du projet.' } },
    },
    {
      name: 'opportunity', type: 'relationship', relationTo: 'opportunities', label: { ar: 'فرصة التطوع المرتبطة', fr: 'Mission bénévole liée' },
      admin: { condition: (d) => d?.state === 'ongoing', description: { ar: 'اختياري. زر «تطوع معنا» على المشروع الجاري يفتح هذه الفرصة، أو صفحة التطوع إن تُركت فارغة.', fr: 'Facultatif. Le bouton « Participer » du projet en cours ouvre cette mission, sinon la page bénévolat.' } },
    },
    trip,
    cover,
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true, label: { ar: 'صور المشروع', fr: 'Photos' } },
    published,
  ],
}

export const Opportunities: CollectionConfig = {
  slug: 'opportunities', labels: labels('فرصة تطوع', 'فرص التطوع', 'Mission', 'Missions bénévoles'),
  admin: {
    group: groups.volunteers, hidden: hiddenUnless('admin', 'volunteerManager'), useAsTitle: 'title', defaultColumns: ['title', 'startsAt', 'state', 'published'],
    description: { ar: 'نشاط يمكن للمتطوعين التقديم عليه. املأ العنوان والموعد والعدد، ثم علّم «منشور على الموقع».', fr: 'Une action à laquelle les bénévoles peuvent postuler. Renseignez titre, date et places, puis cochez « Publié sur le site ».' },
  },
  access: { read: opportunityRead, create: opportunityTeam, update: opportunityTeam, delete: adminOnly },
  hooks, defaultSort: 'startsAt',
  fields: [
    title, slug, summary, body, location,
    domainField,
    { name: 'startsAt', type: 'date', required: true, timezone: casablanca, label: { ar: 'البداية (بتوقيت المغرب)', fr: 'Début (heure du Maroc)' }, admin: { date: { pickerAppearance: 'dayAndTime', timeFormat: 'HH:mm', displayFormat: 'd MMM yyyy HH:mm' } } },
    {
      name: 'endsAt', type: 'date', required: true, timezone: casablanca, label: { ar: 'النهاية (بتوقيت المغرب)', fr: 'Fin (heure du Maroc)' }, admin: { date: { pickerAppearance: 'dayAndTime', timeFormat: 'HH:mm', displayFormat: 'd MMM yyyy HH:mm' } },
      validate: (value: unknown, { siblingData }: { siblingData: unknown }) => {
        const start = (siblingData as { startsAt?: string }).startsAt
        if (!value) return 'وقت النهاية مطلوب / La fin est obligatoire'
        return !start || new Date(value as string) > new Date(start) || 'النهاية يجب أن تكون بعد البداية / La fin doit suivre le début'
      },
    },
    {
      name: 'hours', type: 'number', required: true, min: 0.5, max: 24, label: { ar: 'عدد ساعات النشاط', fr: 'Heures de l’activité' },
      admin: { description: { ar: 'تُمنح كاملة لكل من سُجل حضوره بمسح QR.', fr: 'Accordées en entier à chaque présence scannée.' } },
    },
    { name: 'capacity', type: 'number', required: true, min: 1, label: { ar: 'العدد المطلوب', fr: 'Places' } },
    {
      name: 'archivedAt', type: 'date', label: { ar: 'أُرشفت في', fr: 'Archivée le' },
      admin: { readOnly: true, position: 'sidebar', description: { ar: 'تلقائيًا عند احتساب الساعات في نهاية اليوم.', fr: 'Automatiquement quand les heures sont créditées.' } },
    },
    {
      name: 'state', type: 'select', required: true, defaultValue: 'open', label: { ar: 'حالة التسجيل', fr: 'Inscriptions' },
      options: [
        { value: 'open', label: { ar: 'مفتوح', fr: 'Ouvertes' } },
        { value: 'closed', label: { ar: 'مغلق', fr: 'Fermées' } },
        { value: 'finished', label: { ar: 'نشاط منتهٍ', fr: 'Terminée' } },
      ],
      admin: { description: { ar: 'مفتوح: يقبل طلبات جديدة. مغلق: يوقف التقديم والطلبات السابقة تبقى. منتهٍ: بعد النشاط.', fr: 'Ouvertes : nouvelles candidatures acceptées. Fermées : plus de candidatures, celles reçues restent. Terminée : après l’action.' } },
    },
    { name: 'finishActivity', type: 'ui', admin: { position: 'sidebar', disableListColumn: true, components: { Field: '/components/admin/FinishActivity#FinishActivity' } } },
    trip,
    cover,
    {
      // Rarely needed: folded away so the everyday form stays short (display only, same stored fields).
      type: 'collapsible', label: { ar: 'خيارات إضافية (نادرًا ما تُستعمل)', fr: 'Options avancées (rarement utiles)' }, admin: { initCollapsed: true },
      fields: [
        {
          name: 'applyUntil', type: 'date', timezone: casablanca, label: { ar: 'آخر أجل للتقديم، بتوقيت المغرب (اختياري)', fr: 'Date limite, heure du Maroc (facultatif)' },
          admin: { date: { pickerAppearance: 'dayAndTime', timeFormat: 'HH:mm', displayFormat: 'd MMM yyyy HH:mm' } },
        },
        { name: 'skills', type: 'array', labels: { singular: { ar: 'مهارة', fr: 'une compétence' }, plural: { ar: 'مهارات', fr: 'compétences' } }, label: { ar: 'المهارات المطلوبة', fr: 'Compétences' }, fields: [{ name: 'name', type: 'text', localized: true, label: { ar: 'المهارة', fr: 'Compétence' } }] },
      ],
    },
    published,
  ],
}

export const News: CollectionConfig = {
  slug: 'news', labels: labels('خبر', 'الأخبار', 'Actualité', 'Actualités'),
  admin: { group: groups.content, hidden: hiddenUnless('admin', 'editor'), useAsTitle: 'title', defaultColumns: ['title', 'publishedAt', 'published'] },
  access, hooks, defaultSort: '-publishedAt',
  fields: [
    title, slug, summary, body,
    { name: 'publishedAt', type: 'date', required: true, defaultValue: () => new Date().toISOString(), label: { ar: 'تاريخ النشر', fr: 'Date de publication' } },
    cover, published,
  ],
}

export const Partners: CollectionConfig = {
  slug: 'partners', labels: labels('شريك', 'الشركاء', 'Partenaire', 'Partenaires'),
  admin: { group: groups.content, hidden: hiddenUnless('admin', 'editor'), useAsTitle: 'name', defaultColumns: ['name', 'published'] },
  access, hooks: { beforeChange: [requireBothLanguages('name')], ...refresh }, defaultSort: 'order',
  fields: [
    { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الاسم', fr: 'Nom' } },
    {
      name: 'url', type: 'text', label: { ar: 'الموقع', fr: 'Site web' },
      validate: (v: unknown) => !v || /^https?:\/\//.test(String(v)) || 'https://…',
    },
    { name: 'logo', type: 'upload', relationTo: 'media', label: { ar: 'الشعار', fr: 'Logo' } },
    {
      name: 'logoAllowed', type: 'checkbox', label: { ar: 'حصلنا على إذن نشر الشعار', fr: 'Autorisation de publier le logo obtenue' },
      validate: (v: unknown, { data }: { data: unknown }) => {
        const d = data as { logo?: unknown; published?: boolean }
        return !d.logo || !d.published || Boolean(v) || 'أكّد إذن نشر الشعار أولًا / Confirmez l’autorisation du logo'
      },
    },
    order, published,
  ],
}
