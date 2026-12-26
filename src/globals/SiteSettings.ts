import { groups } from '../collections/fields.ts'
import type { GlobalConfig } from 'payload'
import { revalidateGlobal } from '../hooks/revalidate.ts'
import { adminOnly } from '../lib/access.ts'
import { IMPACT_OPTIONS } from '../lib/impactMetrics.ts'

/** Impact figures: these fields are only for figures typed by hand. */
const typedByHand = (_: unknown, row: { auto?: string | null } | undefined) => !row?.auto || row.auto === 'manual'

const domainOptions = [
  { value: 'solidarity', label: { ar: 'التضامن', fr: 'Solidarité' } },
  { value: 'health', label: { ar: 'الصحة', fr: 'Santé' } },
  { value: 'social', label: { ar: 'العمل الإنساني', fr: 'Action humanitaire' } },
  { value: 'environment', label: { ar: 'البيئة', fr: 'Environnement' } },
  { value: 'education', label: { ar: 'التعليم', fr: 'Éducation' } },
]

/**
 * Site settings: changed by administrators only. Neither the API nor the admin shows them to anyone else
 * (editors and volunteer managers included). The public website reads the public parts on the server
 * (site/data.ts getSettings), so visitors still see the site name, contact details, FAQ and so on.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: { ar: 'إعدادات الموقع', fr: 'Réglages du site' },
  admin: { group: groups.content },
  access: { read: adminOnly, update: adminOnly },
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
            { name: 'heroImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة المشاركة (روابط واتساب وفيسبوك)', fr: 'Image de partage (liens WhatsApp, Facebook)' }, admin: { description: { ar: 'تظهر عند مشاركة رابط الموقع. تُستعمل أيضًا في الواجهة إن لم تُضف صور أدناه.', fr: 'Affichée quand le lien du site est partagé. Sert aussi au bandeau si aucune image n’est ajoutée ci-dessous.' } } },
            {
              name: 'heroSlides', type: 'array', maxRows: 8,
              label: { ar: 'صور واجهة الصفحة الرئيسية (تتناوب تلقائيًا)', fr: 'Images du bandeau d’accueil (défilent automatiquement)' },
              labels: { singular: { ar: 'صورة', fr: 'Image' }, plural: { ar: 'صور', fr: 'Images' } },
              admin: {
                description: {
                  ar: 'من 3 إلى 6 صور أفقية، بعرض 1600 بكسل على الأقل، والوجوه قريبة من الوسط (على الكمبيوتر يظهر العنوان فوق جانب من الصورة). اسحب الصور لتغيير ترتيبها. إذا تُركت فارغة تظهر أغلفة المشاريع. لتحديد الجزء الظاهر: نقطة التركيز في مكتبة الصور.',
                  fr: '3 à 6 photos horizontales, 1600 px de large au moins, visages près du centre (sur ordinateur, le titre s’affiche sur un côté de la photo). Glissez pour changer l’ordre. Liste vide : couvertures des projets. Partie visible : point focal dans la médiathèque.',
                },
              },
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media', label: { ar: 'الصورة', fr: 'Image' } },
                { name: 'caption', type: 'text', localized: true, label: { ar: 'تعليق قصير (اختياري)', fr: 'Légende courte (facultatif)' } },
                { name: 'project', type: 'relationship', relationTo: 'projects', label: { ar: 'رابط إلى مشروع (اختياري)', fr: 'Lien vers un projet (facultatif)' } },
              ],
            },
            { name: 'footerText', type: 'textarea', localized: true, label: { ar: 'نص أسفل الصفحة', fr: 'Texte du pied de page' } },
            {
              name: 'video', type: 'group', label: { ar: 'فيديو الصفحة الرئيسية', fr: 'Vidéo de la page d’accueil' },
              admin: {
                description: {
                  ar: 'مثلًا فيديو القافلة 10. ضع رابط يوتيوب، أو رابط ملف MP4 مرفوع في مخزن الصور العمومي. لا يُحمَّل الفيديو إلا عند الضغط على زر التشغيل.',
                  fr: 'Par exemple la vidéo de la caravane 10. Lien YouTube, ou lien d’un fichier MP4 déposé dans le stockage public. La vidéo ne se charge qu’au clic sur lecture.',
                },
              },
              fields: [
                { name: 'show', type: 'checkbox', label: { ar: 'إظهار القسم', fr: 'Afficher la section' } },
                { name: 'title', type: 'text', localized: true, label: { ar: 'العنوان', fr: 'Titre' } },
                { name: 'text', type: 'textarea', localized: true, label: { ar: 'نص قصير', fr: 'Texte court' } },
                {
                  name: 'url', type: 'text', label: { ar: 'رابط الفيديو', fr: 'Lien de la vidéo' },
                  admin: { description: 'https://www.youtube.com/watch?v=…  ·  https://youtu.be/…  ·  https://…/video.mp4' },
                  validate: (v: unknown) => !v || /^https:\/\/\S+$/.test(String(v)) || 'https://…',
                },
                { name: 'poster', type: 'upload', relationTo: 'media', label: { ar: 'صورة الغلاف (قبل التشغيل)', fr: 'Image de couverture (avant lecture)' } },
                { name: 'duration', type: 'text', label: { ar: 'المدة (اختياري، مثل 2:45)', fr: 'Durée (facultatif, ex. 2:45)' } },
                { name: 'project', type: 'relationship', relationTo: 'projects', label: { ar: 'المشروع المرتبط (اختياري)', fr: 'Projet lié (facultatif)' } },
              ],
            },
          ],
        },
        {
          label: { ar: 'التواصل', fr: 'Contact' },
          fields: [
            { name: 'contactEmail', type: 'email', label: { ar: 'البريد العمومي', fr: 'E-mail public' } },
            {
              name: 'contactPhone', type: 'text', label: { ar: 'هاتف الجمعية (ليس رقمًا شخصيًا)', fr: 'Téléphone de l’association (pas un numéro personnel)' },
              admin: { description: { ar: 'يُستعمل أيضًا لزر واتساب.', fr: 'Sert aussi pour le bouton WhatsApp.' } },
            },
            { name: 'headquarters', type: 'textarea', localized: true, label: { ar: 'عنوان المقر', fr: 'Adresse du siège' } },
            {
              name: 'socials', type: 'array', label: { ar: 'مواقع التواصل', fr: 'Réseaux sociaux' },
              fields: [
                { name: 'platform', type: 'select', required: true, label: { ar: 'المنصة', fr: 'Réseau' }, options: ['facebook', 'instagram', 'tiktok', 'youtube'] },
                { name: 'url', type: 'text', required: true, label: { ar: 'رابط الحساب', fr: 'Lien du compte' }, validate: (v: unknown) => /^https:\/\//.test(String(v)) || 'https://…' },
              ],
            },
          ],
        },
        {
          label: { ar: 'الأثر والمسار', fr: 'Impact et parcours' },
          fields: [
            {
              name: 'counters', type: 'array', label: { ar: 'أرقام الأثر', fr: 'Chiffres d’impact' },
              admin: { description: { ar: 'اختر «تلقائي» لما يعرفه الموقع بدقة، فيتحدث وحده. الباقي (مثل عدد الأسر المستفيدة) يُكتب يدويًا مع مصدره.', fr: 'Choisissez « automatique » pour ce que le site sait compter : le chiffre se met à jour seul. Le reste (familles aidées…) se saisit à la main, avec sa source.' } },
              fields: [
                {
                  name: 'auto', type: 'select', defaultValue: 'manual', label: { ar: 'طريقة الحساب', fr: 'Calcul' },
                  options: IMPACT_OPTIONS.map((o) => ({ ...o })),
                  admin: { description: { ar: 'العدد التلقائي يُحسب من بيانات الموقع ولا يحتاج إلى كتابة. إن كان صفرًا لا يظهر.', fr: 'Le chiffre automatique est calculé à partir des données du site. À zéro, il n’est pas affiché.' } },
                },
                { name: 'label', type: 'text', localized: true, label: { ar: 'التسمية', fr: 'Libellé' } },
                { name: 'value', type: 'number', required: true, min: 0, label: { ar: 'العدد', fr: 'Valeur' }, admin: { condition: typedByHand } },
                { name: 'source', type: 'text', required: true, label: { ar: 'مصدر الرقم', fr: 'Source' }, admin: { condition: typedByHand, description: { ar: 'تظهر المصادر كلها في سطر واحد تحت الأرقام: اكتب المصدر نفسه بالصيغة نفسها، مثل «تقارير الجمعية».', fr: 'Toutes les sources tiennent sur une ligne sous les chiffres : écrivez la même source de la même façon, par exemple « Rapports de l’association ».' } } },
                { name: 'updatedOn', type: 'date', required: true, label: { ar: 'تاريخ التحديث', fr: 'Mise à jour' }, admin: { condition: typedByHand } },
              ],
            },
            {
              name: 'timeline', type: 'array', label: { ar: 'مسار الجمعية (الخط الزمني)', fr: 'Notre parcours (frise)' },
              admin: { description: { ar: 'يُرتَّب تلقائيًا حسب التاريخ المكتوب (مثل «20 مارس 2016» أو «فبراير 2026» أو «رمضان 2026»)، ويظهر «جارٍ الآن» أو «قريبًا» حسب تاريخ اليوم. لا حاجة لإعادة الترتيب.', fr: 'Classé automatiquement selon la date saisie (ex. « 20 mars 2016 », « Février 2026 », « Ramadan 2026 ») ; « En cours » ou « À venir » s’affiche selon la date du jour. Inutile de réordonner.' } },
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
              admin: { description: { ar: 'مبالغ حقيقية فقط، مثل كلفة قفة. تظهر في صفحة التبرع.', fr: 'Montants réels uniquement ; visibles sur la page de don.' } },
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
