import type { Field } from 'payload'

export const published: Field = {
  name: 'published', type: 'checkbox', defaultValue: false, index: true,
  label: { ar: 'منشور على الموقع', fr: 'Publié sur le site' },
  admin: { position: 'sidebar', components: { Cell: '/components/admin/PublishedCell#PublishedCell' } },
}
export const groups = {
  content: { ar: 'محتوى الموقع', fr: 'Contenu du site' },
  volunteers: { ar: 'التطوع: الطلبات والفرص', fr: 'Bénévolat : candidatures et missions' },
  accounts: { ar: 'سجل الحسابات والملفات', fr: 'Registre des comptes et fichiers' },
  files: { ar: 'الصور والملفات', fr: 'Images et fichiers' },
  admin: { ar: 'الإدارة', fr: 'Administration' },
}
export const order: Field = { name: 'order', type: 'number', defaultValue: 0, label: { ar: 'الترتيب', fr: 'Ordre' }, admin: { position: 'sidebar' } }
export const title: Field = { name: 'title', type: 'text', localized: true, required: true, label: { ar: 'العنوان', fr: 'Titre' } }
export const body: Field = { name: 'body', type: 'richText', localized: true, label: { ar: 'النص', fr: 'Contenu' } }
export const summary: Field = { name: 'summary', type: 'textarea', localized: true, label: { ar: 'ملخص', fr: 'Résumé' } }
export const location: Field = { name: 'location', type: 'text', localized: true, label: { ar: 'المكان', fr: 'Lieu' } }
export const cover: Field = { name: 'cover', type: 'upload', relationTo: 'media', label: { ar: 'صورة الغلاف', fr: 'Image de couverture' } }

/** Practical details of a caravan or trip. All optional: each one shows on the site only once it is filled in. */
export const trip: Field = {
  name: 'trip', type: 'group', label: { ar: 'تفاصيل القافلة أو الرحلة', fr: 'Détails de la caravane ou du voyage' },
  admin: { description: { ar: 'اختياري. يظهر على الموقع ما تكتبه فقط.', fr: 'Facultatif. Seul ce qui est rempli apparaît sur le site.' } },
  fields: [
    { type: 'row', fields: [
      { name: 'departure', type: 'text', localized: true, label: { ar: 'الانطلاق (اليوم والساعة والمكان)', fr: 'Départ (jour, heure, lieu)' } },
      { name: 'return', type: 'text', localized: true, label: { ar: 'العودة (اليوم والساعة)', fr: 'Retour (jour, heure)' } },
    ] },
    { type: 'row', fields: [
      { name: 'overnight', type: 'text', localized: true, label: { ar: 'المبيت', fr: 'Hébergement' } },
      { name: 'costs', type: 'text', localized: true, label: { ar: 'التكاليف على المشارك', fr: 'Frais pour le participant' } },
    ] },
  ],
}

const latin = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Filled automatically (from a French title when there is one) so editors can ignore it. */
export const slug: Field = {
  name: 'slug', type: 'text', unique: true, index: true,
  label: { ar: 'رابط الصفحة (يُملأ تلقائيًا)', fr: 'Adresse (automatique)' },
  admin: { position: 'sidebar' },
  hooks: {
    beforeValidate: [
      ({ value, originalDoc, data }) => {
        if (value) return latin(String(value))
        if (originalDoc?.slug) return originalDoc.slug
        const base = latin(String(data?.title ?? '')).slice(0, 60)
        const unique = Date.now().toString(36)
        return base ? `${base}-${unique}` : unique
      },
    ],
  },
}

export const labels = (ar: string, arPlural: string, fr: string, frPlural: string) =>
  ({ singular: { ar, fr }, plural: { ar: arPlural, fr: frPlural } })
