import { groups } from '../collections/fields.ts'
import type { GlobalConfig } from 'payload'
import { revalidateGlobal } from '../hooks/revalidate.ts'
import { contentTeam } from '../lib/access.ts'

const domainOptions = [
  { value: 'solidarity', label: { ar: 'التضامن', fr: 'Solidarité' } },
  { value: 'health', label: { ar: 'الصحة', fr: 'Santé' } },
  { value: 'social', label: { ar: 'العمل الاجتماعي والإنساني', fr: 'Action sociale et humanitaire' } },
  { value: 'environment', label: { ar: 'البيئة', fr: 'Environnement' } },
  { value: 'education', label: { ar: 'التعليم', fr: 'Éducation' } },
]

/** Public information only: everything here can be read by any visitor. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: { ar: 'إعدادات الموقع', fr: 'Réglages du site' },
  admin: { group: groups.content },
  access: { read: () => true, update: contentTeam },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { ar: 'عام', fr: 'Général' },
          fields: [
            { name: 'siteName', type: 'text', localized: true, label: { ar: 'اسم الجمعية', fr: 'Nom de l’association' } },
            { name: 'slogan', type: 'text', localized: true, label: { ar: 'العبارة الشعارية', fr: 'Slogan' } },
            { name: 'intro', type: 'textarea', localized: true, label: { ar: 'تقديم قصير', fr: 'Présentation courte' } },
            { name: 'heroImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة الواجهة', fr: 'Image d’accueil' } },
            { name: 'footerText', type: 'textarea', localized: true, label: { ar: 'نص أسفل الصفحة', fr: 'Texte du pied de page' } },
          ],
        },
        {
          label: { ar: 'التواصل', fr: 'Contact' },
          fields: [
            { name: 'contactEmail', type: 'email', label: { ar: 'البريد العمومي', fr: 'E-mail public' } },
            {
              name: 'contactPhone', type: 'text', label: { ar: 'هاتف الجمعية (ليس رقمًا شخصيًا)', fr: 'Téléphone de l’association (pas un numéro personnel)' },
              admin: { description: 'يُستعمل أيضًا لزر واتساب. / Sert aussi pour le bouton WhatsApp.' },
            },
            { name: 'headquarters', type: 'textarea', localized: true, label: { ar: 'عنوان المقر', fr: 'Adresse du siège' } },
            {
              name: 'socials', type: 'array', label: { ar: 'مواقع التواصل', fr: 'Réseaux sociaux' },
              fields: [
                { name: 'platform', type: 'select', required: true, options: ['facebook', 'instagram', 'tiktok', 'youtube'] },
                { name: 'url', type: 'text', required: true, validate: (v: unknown) => /^https:\/\//.test(String(v)) || 'https://…' },
              ],
            },
          ],
        },
        {
          label: { ar: 'الأثر والمسار', fr: 'Impact et parcours' },
          fields: [
            {
              name: 'counters', type: 'array', label: { ar: 'أرقام الأثر', fr: 'Chiffres d’impact' },
              admin: { description: 'أرقام موثقة فقط، مع مصدرها. / Chiffres vérifiés uniquement, avec leur source.' },
              fields: [
                { name: 'label', type: 'text', localized: true, label: { ar: 'التسمية', fr: 'Libellé' } },
                { name: 'value', type: 'number', required: true, min: 0, label: { ar: 'العدد', fr: 'Valeur' } },
                { name: 'source', type: 'text', required: true, label: { ar: 'مصدر الرقم', fr: 'Source' } },
                { name: 'updatedOn', type: 'date', required: true, label: { ar: 'تاريخ التحديث', fr: 'Mise à jour' } },
              ],
            },
            {
              name: 'timeline', type: 'array', label: { ar: 'مسار الجمعية (الخط الزمني)', fr: 'Notre parcours (frise)' },
              admin: { description: 'من الأقدم إلى الأحدث. / Du plus ancien au plus récent.' },
              fields: [
                { name: 'period', type: 'text', localized: true, required: true, label: { ar: 'التاريخ كما يظهر', fr: 'Date affichée' } },
                { name: 'text', type: 'textarea', localized: true, required: true, label: { ar: 'الحدث', fr: 'Événement' } },
                { name: 'image', type: 'upload', relationTo: 'media', label: { ar: 'صورة (اختياري)', fr: 'Photo (facultatif)' } },
              ],
            },
          ],
        },
        {
          label: { ar: 'المجالات والأسئلة', fr: 'Domaines et FAQ' },
          fields: [
            {
              name: 'domains', type: 'array', label: { ar: 'مجالات التدخل', fr: 'Domaines d’intervention' },
              fields: [
                { name: 'key', type: 'select', required: true, options: domainOptions, label: { ar: 'المجال', fr: 'Domaine' } },
                { name: 'title', type: 'text', localized: true, required: true, label: { ar: 'العنوان', fr: 'Titre' } },
                { name: 'text', type: 'textarea', localized: true, label: { ar: 'الوصف', fr: 'Description' } },
              ],
            },
            {
              name: 'faq', type: 'array', label: { ar: 'الأسئلة الشائعة', fr: 'Questions fréquentes' },
              fields: [
                { name: 'question', type: 'text', localized: true, required: true, label: { ar: 'السؤال', fr: 'Question' } },
                { name: 'answer', type: 'textarea', localized: true, required: true, label: { ar: 'الجواب', fr: 'Réponse' } },
              ],
            },
          ],
        },
        {
          label: { ar: 'صفحة التبرع', fr: 'Page Dons' },
          fields: [
            {
              name: 'donationOutcomes', type: 'array', label: { ar: 'ماذا يحقق تبرعك (مبالغ وأمثلة)', fr: 'Ce que permet votre don (montants)' },
              admin: { description: 'مبالغ حقيقية فقط، مثل كلفة قفة. تظهر خلال الحملة المرخصة. / Montants réels uniquement ; visibles pendant la campagne autorisée.' },
              fields: [
                { name: 'amount', type: 'number', required: true, min: 1, label: { ar: 'المبلغ بالدرهم', fr: 'Montant (MAD)' } },
                { name: 'label', type: 'text', localized: true, required: true, label: { ar: 'ما يوفره', fr: 'Ce qu’il permet' } },
              ],
            },
          ],
        },
      ],
    },
  ],
}
