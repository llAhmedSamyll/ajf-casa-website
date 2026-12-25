type L = 'ar' | 'fr'

/** Plain names of what the operations log stores as short codes. */
export const auditActions: Record<string, [string, string]> = {
  'volunteer.registered': ['إنشاء حساب متطوع', 'Compte bénévole créé'],
  'volunteer.updated': ['تعديل بيانات حساب', 'Compte modifié'],
  'volunteer.deleted': ['حذف حساب', 'Compte supprimé'],
  'volunteer.passwordChanged': ['تغيير كلمة مرور', 'Mot de passe changé'],
  'volunteer.emailVerified': ['تأكيد بريد', 'E-mail confirmé'],
  'volunteer.emailVerifiedByTeam': ['تأكيد بريد يدويًا', 'E-mail confirmé à la main'],
  'volunteer.nationalIdViewed': ['اطلاع على رقم البطاقة', 'Consultation du n° CIN'],
  'volunteer.editRequested': ['طلب تعديل استمارة', 'Modification demandée'],
  'volunteer.editApproved': ['السماح بتعديل', 'Modification autorisée'],
  'volunteer.editRefused': ['رفض طلب تعديل', 'Modification refusée'],
  'volunteer.editUsed': ['تعديل استمارة', 'Formulaire modifié'],
  'volunteer.editLocked': ['قفل الاستمارة', 'Formulaire verrouillé'],
  'membership.submitted': ['إرسال استمارة انخراط', 'Adhésion envoyée'],
  'membership.approved': ['قبول انخراط', 'Adhésion validée'],
  'membership.returned': ['إرجاع استمارة', 'Formulaire renvoyé'],
  'membership.changed': ['تغيير حالة الانخراط', 'Adhésion modifiée'],
  'membership.fileViewed': ['فتح ملف عضو', 'Dossier ouvert'],
  'membership.formDownloaded': ['تحميل استمارة معبأة', 'Formulaire rempli téléchargé'],
  'application.submitted': ['طلب تطوع جديد', 'Nouvelle candidature'],
  'application.statusChanged': ['تغيير حالة طلب', 'Statut modifié'],
  'application.withdrawn': ['سحب طلب', 'Candidature retirée'],
  'attendance.scanned': ['تسجيل حضور', 'Présence enregistrée'],
  'attendance.credited': ['احتساب ساعات', 'Heures créditées'],
  'event.closed': ['إغلاق نشاط', 'Mission clôturée'],
  'retention.cleanup': ['حذف بيانات قديمة', 'Nettoyage des données'],
  'settings.changed': ['تغيير الإعدادات', 'Réglages modifiés'],
  'contact.sent': ['رسالة من نموذج التواصل', 'Message du formulaire de contact'],
}
const collections: Record<string, [string, string]> = {
  volunteers: ['الحسابات', 'Comptes'], applications: ['طلبات التطوع', 'Candidatures'], opportunities: ['فرص التطوع', 'Missions'], 'volunteer-settings': ['إعدادات التطوع', 'Réglages bénévolat'],
}
const words: Record<string, [string, string]> = {
  submitted: ['جديد', 'nouvelle'], reviewing: ['قيد المراجعة', 'en examen'], accepted: ['مقبول', 'acceptée'], waitlisted: ['انتظار', 'attente'], rejected: ['غير مقبول', 'non retenue'], withdrawn: ['ملغى', 'retirée'],
  applicant: ['متطوع', 'bénévole'], pending: ['طلب انخراط', 'adhésion demandée'], member: ['عضو منخرط', 'membre'], former: ['عضو سابق', 'ancien membre'],
}
const fields: Record<string, [string, string]> = {
  photo: ['الصورة', 'photo'], photo2: ['الصورة 2', 'photo 2'], specialization: ['التخصص', 'spécialité'], languages: ['اللغات', 'langues'], skills: ['المهارات', 'compétences'], otherSkills: ['مهارات أخرى', 'autres compétences'], committees: ['اللجان', 'commissions'],
  priorMembership: ['انخراط سابق', 'adhésion antérieure'], priorMembershipWhen: ['تاريخ الانخراط السابق', 'date de l’adhésion antérieure'], priorMembershipName: ['الجمعية السابقة', 'association antérieure'], idDocType: ['نوع الوثيقة', 'type de pièce'], idCopyBack: ['ظهر البطاقة', 'verso CIN'],
  filePhotos: ['تسلّم الصورتين', 'photos reçues'], fileIdCopy: ['تسلّم نسخة البطاقة', 'copie CIN reçue'], fileForm: ['تسلّم الاستمارة', 'formulaire reçu'], idCopy: ['نسخة البطاقة', 'copie CIN'], nationalId: ['رقم البطاقة', 'n° CIN'], email: ['البريد', 'e-mail'], username: ['الهاتف', 'téléphone'], phone: ['الهاتف', 'téléphone'], firstName: ['الاسم', 'prénom'], familyName: ['النسب', 'nom'], fullName: ['الاسم الكامل', 'nom complet'],
  birthDate: ['تاريخ الميلاد', 'date de naissance'], birthPlace: ['مكان الميلاد', 'lieu de naissance'], gender: ['الجنس', 'genre'], educationLevel: ['المستوى الدراسي', 'niveau d’études'], address: ['العنوان', 'adresse'], city: ['المدينة', 'ville'], accountStatus: ['حالة الحساب', 'état du compte'],
  memberStatus: ['حالة الانخراط', 'adhésion'], feePaidYear: ['واجب السنة', 'cotisation'], editStatus: ['قفل الاستمارة', 'verrouillage'], guardianConsent: ['موافقة ولي الأمر', 'accord du tuteur'], maritalStatus: ['الحالة العائلية', 'situation familiale'], profession: ['المهنة', 'profession'], fatherName: ['اسم الأب', 'nom du père'], motherName: ['اسم الأم', 'nom de la mère'],
}
const at = (lang: L) => (lang === 'ar' ? 0 : 1)

export const auditAction = (code: unknown, lang: L) => auditActions[String(code)]?.[at(lang)] ?? String(code ?? '—')
export const auditCollection = (code: unknown, lang: L) => (code ? collections[String(code)]?.[at(lang)] ?? String(code) : '—')

/** The short technical note of an entry, in words. Unknown notes are shown as they are. */
export function auditSummary(raw: unknown, lang: L): string {
  const s = String(raw ?? '').trim(), i = at(lang), ar = lang === 'ar'
  if (!s) return '—'
  const word = (w: string) => words[w]?.[i] ?? w
  const change = s.match(/^(\w+) → (\w+)$/)
  if (change) return ar ? `من «${word(change[1]!)}» إلى «${word(change[2]!)}»` : `« ${word(change[1]!)} » → « ${word(change[2]!)} »`
  if (s.startsWith('fields: ')) return [...new Set(s.slice(8).split(', ').map((f) => fields[f]?.[i] ?? f))].join(ar ? '، ' : ', ')
  if (s.startsWith('member file')) return ar ? 'ملف العضو' : 'dossier du membre'
  if (s.startsWith('official form')) return ar ? 'الاستمارة الرسمية' : 'formulaire officiel'
  if (s === 'with attachment') return ar ? 'مع مرفق' : 'avec pièce jointe'
  if (s === 'by the volunteer') return ar ? 'بطلب من صاحبه' : 'par son titulaire'
  const id = s.match(/^collectNationalId: (true|false|null|undefined)$/)
  if (id) return ar ? `جمع البطاقة الوطنية: ${id[1] === 'true' ? 'مفعّل' : 'متوقف'}` : `Collecte CIN : ${id[1] === 'true' ? 'activée' : 'arrêtée'}`
  const credited = s.match(/^credited (\d+)/)
  if (credited) return ar ? `احتُسبت الساعات لـ ${credited[1]}` : `heures créditées : ${credited[1]}`
  return s
}
