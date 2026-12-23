import type { GlobalConfig } from 'payload'
import { contentTeam } from '../lib/access.ts'

/** Public information only: everything here can be read by any visitor. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: { ar: 'إعدادات الموقع', fr: 'Réglages du site' },
  access: { read: () => true, update: contentTeam },
  fields: [
    { name: 'siteName', type: 'text', localized: true, label: { ar: 'اسم الجمعية', fr: 'Nom de l’association' } },
    { name: 'slogan', type: 'text', localized: true, label: { ar: 'العبارة الشعارية', fr: 'Slogan' } },
    { name: 'intro', type: 'textarea', localized: true, label: { ar: 'تقديم قصير', fr: 'Présentation courte' } },
    { name: 'heroImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة الواجهة', fr: 'Image d’accueil' } },
    { name: 'footerText', type: 'textarea', localized: true, label: { ar: 'نص أسفل الصفحة', fr: 'Texte du pied de page' } },
    { name: 'contactEmail', type: 'email', label: { ar: 'البريد العمومي', fr: 'E-mail public' } },
    { name: 'contactPhone', type: 'text', label: { ar: 'هاتف الجمعية (ليس رقمًا شخصيًا)', fr: 'Téléphone de l’association (pas un numéro personnel)' } },
    { name: 'headquarters', type: 'textarea', localized: true, label: { ar: 'عنوان المقر', fr: 'Adresse du siège' } },
    {
      name: 'socials', type: 'array', label: { ar: 'مواقع التواصل', fr: 'Réseaux sociaux' },
      fields: [
        {
          name: 'platform', type: 'select', required: true,
          options: ['facebook', 'instagram', 'tiktok', 'youtube'],
        },
        { name: 'url', type: 'text', required: true, validate: (v: unknown) => /^https:\/\//.test(String(v)) || 'https://…' },
      ],
    },
    {
      name: 'counters', type: 'array', label: { ar: 'أرقام الأثر', fr: 'Chiffres d’impact' },
      fields: [
        { name: 'label', type: 'text', localized: true, label: { ar: 'التسمية', fr: 'Libellé' } },
        { name: 'value', type: 'number', required: true, min: 0, label: { ar: 'العدد', fr: 'Valeur' } },
        { name: 'source', type: 'text', required: true, label: { ar: 'مصدر الرقم', fr: 'Source' } },
        { name: 'updatedOn', type: 'date', required: true, label: { ar: 'تاريخ التحديث', fr: 'Mise à jour' } },
      ],
    },
  ],
}
