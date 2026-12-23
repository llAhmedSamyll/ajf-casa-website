/**
 * The association's official membership form (2025-2026), field by field and option by option,
 * from OFFICIAL-FORM-FIELDS.md. Shared by the admin collection and the public profile form, so
 * both always offer exactly the official options. Values are stable keys for the PDF (phase 5).
 */
type L = { ar: string; fr: string }
export type Option = { value: string; label: L }

export const maritalStatusOptions: Option[] = [
  { value: 'single', label: { ar: 'عازب(ة)', fr: 'Célibataire' } },
  { value: 'married', label: { ar: 'متزوج(ة)', fr: 'Marié(e)' } },
  { value: 'divorced', label: { ar: 'مطلق(ة)', fr: 'Divorcé(e)' } },
  { value: 'widowed', label: { ar: 'أرمل(ة)', fr: 'Veuf / Veuve' } },
]

export const yesNoOptions: Option[] = [
  { value: 'yes', label: { ar: 'نعم', fr: 'Oui' } },
  { value: 'no', label: { ar: 'لا', fr: 'Non' } },
]

export const languageOptions: Option[] = [
  { value: 'arabic', label: { ar: 'العربية', fr: 'Arabe' } },
  { value: 'french', label: { ar: 'الفرنسية', fr: 'Français' } },
  { value: 'english', label: { ar: 'الإنجليزية', fr: 'Anglais' } },
  { value: 'amazigh', label: { ar: 'الأمازيغية', fr: 'Amazigh' } },
  { value: 'spanish', label: { ar: 'الإسبانية', fr: 'Espagnol' } },
]

export const skillOptions: Option[] = [
  { value: 'graphicDesign', label: { ar: 'تصميم الغرافيك', fr: 'Design graphique' } },
  { value: 'photography', label: { ar: 'التصوير الفوتوغرافي', fr: 'Photographie' } },
  { value: 'videoEditing', label: { ar: 'تحرير الفيديوهات', fr: 'Montage vidéo' } },
  { value: 'programming', label: { ar: 'البرمجة', fr: 'Programmation' } },
  { value: 'animation', label: { ar: 'التنشيط', fr: 'Animation' } },
  { value: 'crafts', label: { ar: 'الأعمال اليدوية', fr: 'Travaux manuels' } },
  { value: 'training', label: { ar: 'التأطير والتكوين', fr: 'Encadrement et formation' } },
  { value: 'communication', label: { ar: 'التواصل', fr: 'Communication' } },
  { value: 'organization', label: { ar: 'التنظيم', fr: 'Organisation' } },
  { value: 'marketing', label: { ar: 'التسويق', fr: 'Marketing' } },
  { value: 'writing', label: { ar: 'الكتابة', fr: 'Rédaction' } },
  { value: 'publicSpeaking', label: { ar: 'الإلقاء', fr: 'Prise de parole' } },
  { value: 'theatre', label: { ar: 'المسرح والتمثيل', fr: 'Théâtre et interprétation' } },
]

export const committeeOptions: Option[] = [
  { value: 'social', label: { ar: 'لجنة الأعمال الاجتماعية', fr: 'Commission action sociale' } },
  { value: 'womenChildren', label: { ar: 'لجنة المرأة والطفل', fr: 'Commission femme et enfant' } },
  { value: 'organizational', label: { ar: 'اللجنة التنظيمية', fr: 'Commission d’organisation' } },
  { value: 'media', label: { ar: 'لجنة الإعلام والتواصل', fr: 'Commission média et communication' } },
  { value: 'legal', label: { ar: 'اللجنة القانونية', fr: 'Commission juridique' } },
  { value: 'finance', label: { ar: 'اللجنة المالية', fr: 'Commission des finances' } },
  { value: 'hr', label: { ar: 'لجنة الموارد البشرية', fr: 'Commission ressources humaines' } },
  { value: 'medical', label: { ar: 'اللجنة الطبية', fr: 'Commission médicale' } },
  { value: 'training', label: { ar: 'لجنة التأطير والتكوين', fr: 'Commission encadrement et formation' } },
  { value: 'environment', label: { ar: 'اللجنة البيئية', fr: 'Commission environnement' } },
]

export const ANNUAL_FEE_MAD = 50
export const CONSENT_TEXT: L = {
  ar: 'أوافق على القانون الأساسي والداخلي للجمعية وأحترم قرارات المكتب المسير وألتزم بها',
  fr: 'J’approuve les statuts et le règlement intérieur de l’association, et je respecte et m’engage à suivre les décisions du bureau dirigeant',
}
export const CONSENT_VERSION = '2025-2026'

/** Official-form fields a volunteer must fill before applying (the national ID only when collection is enabled). */
export const REQUIRED_PROFILE_FIELDS = ['familyName', 'firstName', 'educationLevel', 'profession', 'address', 'maritalStatus', 'priorMembership', 'languages', 'committees', 'birthDate'] as const

type ProfileLike = Record<string, unknown> & { formConsent?: boolean | null; isMinor?: boolean | null; guardianConsent?: boolean | null }
export function missingProfileFields(v: ProfileLike) {
  const missing: string[] = REQUIRED_PROFILE_FIELDS.filter((f) => {
    const x = v[f]
    return x === undefined || x === null || x === '' || (Array.isArray(x) && x.length === 0)
  })
  if (v.priorMembership === 'yes' && !v.priorMembershipName) missing.push('priorMembershipName')
  if (!v.formConsent) missing.push('formConsent')
  if (v.isMinor && !v.guardianConsent) missing.push('guardianConsent')
  return missing
}

export const labelsFor = (options: Option[]) => options.map((o) => ({ value: o.value, label: o.label }))
