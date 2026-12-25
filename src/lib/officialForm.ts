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

export const educationLevelOptions: Option[] = [
  { value: 'none', label: { ar: 'بدون مستوى دراسي', fr: 'Sans niveau scolaire' } },
  { value: 'primary', label: { ar: 'ابتدائي', fr: 'Primaire' } },
  { value: 'middle', label: { ar: 'إعدادي', fr: 'Collège' } },
  { value: 'secondary', label: { ar: 'ثانوي', fr: 'Lycée' } },
  { value: 'bac', label: { ar: 'باكالوريا', fr: 'Baccalauréat' } },
  { value: 'vocational', label: { ar: 'تكوين مهني / تقني', fr: 'Formation professionnelle / technicien' } },
  { value: 'bachelor', label: { ar: 'إجازة (باك+3)', fr: 'Licence (Bac+3)' } },
  { value: 'master', label: { ar: 'ماستر (باك+5)', fr: 'Master (Bac+5)' } },
  { value: 'doctorate', label: { ar: 'دكتوراه', fr: 'Doctorat' } },
]

/**
 * Official-form fields a volunteer can no longer change once the form is complete, unless the team
 * approves one edit (editStatus = approved). Internal fields (status, hours, notes) are not here.
 */
export const LOCKED_PROFILE_FIELDS = ['familyName', 'firstName', 'educationLevel', 'specialization', 'profession', 'nationalId', 'address', 'email', 'username',
  'maritalStatus', 'priorMembership', 'priorMembershipWhen', 'priorMembershipName', 'languages', 'skills', 'otherSkills', 'committees',
  'photo', 'photo2', 'idDocType', 'idCopy', 'idCopyBack', 'birthDate', 'formConsent', 'guardianConsent'] as const

export const ANNUAL_FEE_MAD = 100

/** The paper membership file handed to the association (client decision, December 2026). */
export const MEMBERSHIP_FILE = [
  { key: 'filePhotos', ar: 'صورتان شمسيتان حديثتان', fr: 'Deux photos d’identité récentes' },
  { key: 'fileIdCopy', ar: 'نسخة من البطاقة الوطنية للتعريف', fr: 'Copie de la carte nationale d’identité (CIN)' },
  { key: 'fileForm', ar: 'استمارة الانخراط الرسمية معبأة وموقعة', fr: 'Formulaire officiel d’adhésion rempli et signé' },
  { key: 'feePaidYear', ar: `واجب الانخراط السنوي: ${ANNUAL_FEE_MAD} درهم`, fr: `Cotisation annuelle : ${ANNUAL_FEE_MAD} MAD` },
] as const
export const CONSENT_TEXT: L = {
  ar: 'أوافق على القانون الأساسي والداخلي للجمعية وأحترم قرارات المكتب المسير وألتزم بها',
  fr: 'J’approuve les statuts et le règlement intérieur de l’association, et je respecte et m’engage à suivre les décisions du bureau dirigeant',
}
export const CONSENT_VERSION = '2025-2026'

/** Official-form fields a volunteer must fill before submitting the membership form. */
export const REQUIRED_PROFILE_FIELDS = ['photo', 'photo2', 'familyName', 'firstName', 'educationLevel', 'profession', 'address', 'maritalStatus', 'priorMembership', 'languages', 'committees', 'birthDate'] as const

/** Identity proof: national ID card (both sides) or passport (photo page). */
export const idDocTypeOptions: Option[] = [
  { value: 'cin', label: { ar: 'البطاقة الوطنية للتعريف', fr: 'Carte nationale d’identité (CIN)' } },
  { value: 'passport', label: { ar: 'جواز السفر', fr: 'Passeport' } },
]

/** Membership states (membership is optional and separate from volunteering; applying never requires it). */
export const MEMBER_STATUSES = ['applicant', 'pending', 'member', 'rejected', 'former'] as const
export type MemberStatus = (typeof MEMBER_STATUSES)[number]
/** States in which the volunteer can no longer change the form without an approved edit. */
export const FORM_LOCKED_STATUSES: string[] = ['pending', 'member', 'former']

type ProfileLike = Record<string, unknown> & { formConsent?: boolean | null; isMinor?: boolean | null; guardianConsent?: boolean | null }
const empty = (x: unknown) => x === undefined || x === null || x === '' || (Array.isArray(x) && x.length === 0)
/**
 * What is still missing before the form can be submitted. Identity proof (document type, copy,
 * CIN back side, CIN number) is required only when identity collection is switched on in
 * Volunteer settings (after the CNDP declaration, law 09-08).
 */
export function missingProfileFields(v: ProfileLike, { requireId = false }: { requireId?: boolean } = {}) {
  const missing: string[] = REQUIRED_PROFILE_FIELDS.filter((f) => empty(v[f]))
  if (v.priorMembership === 'yes' && !v.priorMembershipName) missing.push('priorMembershipName')
  if (requireId) {
    if (empty(v.idDocType)) missing.push('idDocType')
    if (empty(v.idCopy)) missing.push('idCopy')
    if (v.idDocType === 'cin' && empty(v.idCopyBack)) missing.push('idCopyBack')
    if (empty(v.nationalId)) missing.push('nationalId')
  }
  if (!v.formConsent) missing.push('formConsent')
  if (v.isMinor && !v.guardianConsent) missing.push('guardianConsent')
  return missing
}

export const labelsFor = (options: Option[]) => options.map((o) => ({ value: o.value, label: o.label }))
