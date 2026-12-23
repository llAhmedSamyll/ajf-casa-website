import { arHours, type Lang } from './i18n.ts'

const ar = {
  account: 'حسابي', signIn: 'دخول المتطوعين', signOut: 'تسجيل الخروج',
  login: {
    title: 'دخول المتطوعين', lead: 'ادخل بالبريد الإلكتروني أو برقم الهاتف.',
    identifier: 'البريد الإلكتروني أو رقم الهاتف', password: 'كلمة المرور', submit: 'دخول',
    noAccount: 'ليس لديك حساب؟', register: 'أنشئ حسابًا', forgot: 'نسيت كلمة المرور؟',
    failed: 'البيانات غير صحيحة، أو الحساب مقفل مؤقتًا بعد محاولات كثيرة.',
  },
  register: {
    title: 'إنشاء حساب متطوع', lead: 'حساب واحد لتقديم الطلبات ومتابعة ساعاتك وشهاداتك.',
    firstName: 'الاسم الشخصي', familyName: 'الاسم العائلي', email: 'البريد الإلكتروني', phone: 'رقم الهاتف (واتساب)', phoneHint: 'مثال: 0612345678',
    password: 'كلمة المرور (8 أحرف على الأقل)', confirm: 'تأكيد كلمة المرور', mismatch: 'كلمتا المرور غير متطابقتين.', short: 'كلمة المرور قصيرة.',
    privacy: 'أوافق على أن تعالج الجمعية بياناتي لتنظيم التطوع والانخراط، وفق القانون 09-08.', privacyLink: 'سياسة الخصوصية',
    submit: 'إنشاء الحساب', haveAccount: 'لديك حساب؟', taken: 'هذا البريد أو الرقم مسجل مسبقًا. جرّب الدخول.', closed: 'التسجيل مغلق حاليًا.',
    badPhone: 'رقم الهاتف غير صالح.',
  },
  forgot: {
    title: 'نسيت كلمة المرور', lead: 'أدخل بريدك الإلكتروني وسنرسل لك رابطًا لاختيار كلمة مرور جديدة.', submit: 'إرسال الرابط',
    sent: 'إن كان البريد مسجلًا، ستصلك رسالة خلال دقائق.', unavailable: 'الاسترجاع عبر البريد غير مفعّل بعد. تواصل مع الجمعية عبر واتساب لإعادة تعيين كلمة المرور.',
  },
  reset: { title: 'كلمة مرور جديدة', submit: 'حفظ ودخول', invalid: 'الرابط غير صالح أو منتهي.' },
  dash: {
    hello: (n: string) => `مرحبًا ${n}`, profile: 'ملفي (استمارة الانخراط)', completeTitle: 'أكمل ملفك', completeText: 'املأ بيانات استمارة الانخراط الرسمية لتتمكن من التقديم.',
    completeDone: 'ملفك مكتمل.', missing: 'ناقص:', hours: 'ساعات التطوع', applications: 'الطلبات', certificates: 'الشهادات',
    myApplications: 'طلباتي', none: 'لم تقدّم على أي فرصة بعد.', browse: 'تصفح فرص التطوع',
    qrTitle: 'رمز الحضور', qrText: 'أظهر هذا الرمز لمسؤول النشاط عند وصولك. يختفي بعد انتهاء النشاط.', reference: 'المرجع',
    certificate: 'عرض الشهادة', withdraw: 'إلغاء الطلب', confirmWithdraw: 'هل تريد إلغاء هذا الطلب؟', credited: (h: number) => `${arHours(h)} محتسبة`,
    attended: 'تم تسجيل حضورك. تُحتسب الساعات في نهاية اليوم.',
    member: { applicant: 'طلب انخراط', member: 'عضو منخرط', former: 'عضو سابق' } as Record<string, string>,
    danger: 'حذف الحساب', dangerText: 'يحذف حسابك وملفاتك وطلباتك غير المنجزة نهائيًا. الساعات المحتسبة والشهادات تبقى دون ربطها بحسابك.',
    deleteConfirm: 'اكتب DELETE للتأكيد', deleteButton: 'حذف حسابي نهائيًا',
    status: { submitted: 'قيد الانتظار', reviewing: 'قيد المراجعة', accepted: 'مقبول', waitlisted: 'لائحة الانتظار', rejected: 'غير مقبول', withdrawn: 'ملغى' } as Record<string, string>,
  },
  profile: {
    title: 'استمارة الانخراط', lead: 'نفس حقول الاستمارة الرسمية للجمعية. البيانات لا تظهر إلا لك ولمسؤولي التطوع.',
    official: 'بيانات الاستمارة الرسمية', extra: 'بيانات إضافية (لا تُطبع على الاستمارة)',
    photo: 'الصورة', photoHint: 'صورة واضحة للوجه. تُضغط تلقائيًا.', change: 'تغيير', upload: 'رفع',
    familyName: 'الاسم العائلي', firstName: 'الاسم الشخصي', educationLevel: 'المستوى الدراسي', specialization: 'التخصص الدراسي', profession: 'المهنة',
    nationalId: 'رقم البطاقة الوطنية', nationalIdHint: 'يُحفظ مشفرًا.', address: 'العنوان', email: 'البريد الإلكتروني',
    maritalStatus: 'الحالة العائلية', priorMembership: 'هل سبق لك الانخراط في جمعية ما؟', when: 'متى؟', which: 'ما اسم الجمعية؟',
    languages: 'اللغات التي تتحدث بها', skills: 'ما هي المهارات التي تتقنها', otherSkills: 'مهارات أخرى', committees: 'حدد اللجان التي ترى نفسك فيها داخل الجمعية',
    documents: 'الوثائق المرفقة', idCopy: 'نسخة من بطاقة التعريف الوطنية (صورة أو PDF)', fee: 'واجب الانخراط السنوي: 50 درهم (يُؤدى لدى الجمعية)',
    consent: 'أوافق على القانون الأساسي والداخلي للجمعية وأحترم قرارات المكتب المسير وألتزم بها',
    phone: 'رقم الهاتف', birthDate: 'تاريخ الازدياد', guardian: 'أصرّح أن ولي أمري موافق على تطوعي (للقاصرين أقل من 18 سنة)',
    save: 'حفظ', saved: 'تم الحفظ.', required: 'حقل مطلوب',
  },
  apply: {
    title: 'التقديم على هذه الفرصة', login: 'سجّل الدخول للتقديم', register: 'أنشئ حسابًا',
    complete: 'أكمل ملفك قبل التقديم', motivation: 'رسالة قصيرة (اختياري): لماذا ترغب في المشاركة؟', submit: 'أرسل طلبي',
    done: (ref: string) => `تم إرسال طلبك. المرجع: ${ref}`, already: (s: string) => `قدّمت على هذه الفرصة. الحالة: ${s}`, closed: 'التسجيل في هذه الفرصة مغلق.',
  },
  cert: {
    title: 'شهادة مشاركة تطوعية', body: 'تشهد جمعية شباب المستقبل بأن', took: 'شارك(ت) متطوعًا في', hours: (h: number) => `بمجموع ${arHours(h)} من التطوع`, on: 'بتاريخ',
    verify: 'للتحقق من صحة الشهادة، امسح الرمز', code: 'رمز الشهادة', print: 'تحميل / طباعة PDF', valid: 'شهادة صحيحة صادرة عن الجمعية',
    notFound: 'لا توجد شهادة بهذا الرمز.',
  },
  error: 'حدث خطأ، حاول مجددًا.',
}

const fr: typeof ar = {
  account: 'Mon espace', signIn: 'Espace bénévole', signOut: 'Se déconnecter',
  login: {
    title: 'Espace bénévole', lead: 'Connectez-vous avec votre e-mail ou votre numéro de téléphone.',
    identifier: 'E-mail ou téléphone', password: 'Mot de passe', submit: 'Se connecter',
    noAccount: 'Pas encore de compte ?', register: 'Créer un compte', forgot: 'Mot de passe oublié ?',
    failed: 'Identifiants incorrects, ou compte bloqué temporairement après trop d’essais.',
  },
  register: {
    title: 'Créer un compte bénévole', lead: 'Un compte pour postuler, suivre vos heures et vos attestations.',
    firstName: 'Prénom', familyName: 'Nom de famille', email: 'E-mail', phone: 'Téléphone (WhatsApp)', phoneHint: 'Ex. : 0612345678',
    password: 'Mot de passe (8 caractères minimum)', confirm: 'Confirmer le mot de passe', mismatch: 'Les mots de passe ne correspondent pas.', short: 'Mot de passe trop court.',
    privacy: 'J’accepte que l’association traite mes données pour organiser le bénévolat et l’adhésion, conformément à la loi 09-08.', privacyLink: 'Politique de confidentialité',
    submit: 'Créer le compte', haveAccount: 'Déjà un compte ?', taken: 'Cet e-mail ou ce numéro est déjà inscrit. Essayez de vous connecter.', closed: 'Les inscriptions sont fermées pour le moment.',
    badPhone: 'Numéro de téléphone invalide.',
  },
  forgot: {
    title: 'Mot de passe oublié', lead: 'Indiquez votre e-mail : nous vous enverrons un lien pour choisir un nouveau mot de passe.', submit: 'Envoyer le lien',
    sent: 'Si cet e-mail est inscrit, vous recevrez un message dans quelques minutes.', unavailable: 'La récupération par e-mail n’est pas encore active. Contactez l’association sur WhatsApp.',
  },
  reset: { title: 'Nouveau mot de passe', submit: 'Enregistrer et se connecter', invalid: 'Lien invalide ou expiré.' },
  dash: {
    hello: (n: string) => `Bonjour ${n}`, profile: 'Mon profil (formulaire d’adhésion)', completeTitle: 'Complétez votre profil', completeText: 'Remplissez le formulaire officiel d’adhésion pour pouvoir postuler.',
    completeDone: 'Votre profil est complet.', missing: 'Manquant :', hours: 'Heures de bénévolat', applications: 'Candidatures', certificates: 'Attestations',
    myApplications: 'Mes candidatures', none: 'Vous n’avez encore postulé à aucune mission.', browse: 'Voir les missions',
    qrTitle: 'Code de présence', qrText: 'Montrez ce code au responsable à votre arrivée. Il disparaît après la mission.', reference: 'Référence',
    certificate: 'Voir l’attestation', withdraw: 'Retirer', confirmWithdraw: 'Retirer cette candidature ?', credited: (h: number) => `${h} h créditées`,
    attended: 'Présence enregistrée. Les heures sont créditées en fin de journée.',
    member: { applicant: 'Demande d’adhésion', member: 'Membre adhérent', former: 'Ancien membre' },
    danger: 'Supprimer le compte', dangerText: 'Supprime définitivement votre compte, vos fichiers et vos candidatures en cours. Les heures créditées et attestations restent, sans lien avec votre compte.',
    deleteConfirm: 'Tapez DELETE pour confirmer', deleteButton: 'Supprimer mon compte',
    status: { submitted: 'En attente', reviewing: 'En examen', accepted: 'Acceptée', waitlisted: 'Liste d’attente', rejected: 'Non retenue', withdrawn: 'Retirée' },
  },
  profile: {
    title: 'Formulaire d’adhésion', lead: 'Les mêmes champs que le formulaire officiel. Vos données ne sont visibles que par vous et les responsables bénévoles.',
    official: 'Formulaire officiel', extra: 'Données supplémentaires (non imprimées sur le formulaire)',
    photo: 'Photo', photoHint: 'Photo nette du visage, compressée automatiquement.', change: 'Changer', upload: 'Envoyer',
    familyName: 'Nom de famille', firstName: 'Prénom', educationLevel: 'Niveau d’études', specialization: 'Spécialité', profession: 'Profession',
    nationalId: 'N° de la carte nationale (CIN)', nationalIdHint: 'Enregistré chiffré.', address: 'Adresse', email: 'E-mail',
    maritalStatus: 'Situation familiale', priorMembership: 'Avez-vous déjà adhéré à une association ?', when: 'Quand ?', which: 'Nom de l’association',
    languages: 'Langues parlées', skills: 'Compétences maîtrisées', otherSkills: 'Autres compétences', committees: 'Commissions où vous vous voyez',
    documents: 'Pièces jointes', idCopy: 'Copie de la carte nationale (photo ou PDF)', fee: 'Cotisation annuelle : 50 MAD (à régler auprès de l’association)',
    consent: 'J’approuve les statuts et le règlement intérieur de l’association, et je respecte et m’engage à suivre les décisions du bureau dirigeant',
    phone: 'Téléphone', birthDate: 'Date de naissance', guardian: 'Je déclare avoir l’accord de mon représentant légal (moins de 18 ans)',
    save: 'Enregistrer', saved: 'Enregistré.', required: 'Champ obligatoire',
  },
  apply: {
    title: 'Postuler à cette mission', login: 'Connectez-vous pour postuler', register: 'Créer un compte',
    complete: 'Complétez votre profil avant de postuler', motivation: 'Un mot (facultatif) : pourquoi souhaitez-vous participer ?', submit: 'Envoyer ma candidature',
    done: (ref: string) => `Candidature envoyée. Référence : ${ref}`, already: (s: string) => `Vous avez déjà postulé. Statut : ${s}`, closed: 'Les inscriptions à cette mission sont fermées.',
  },
  cert: {
    title: 'Attestation de participation bénévole', body: 'L’Association Jeunesse de Futur atteste que', took: 'a participé comme bénévole à', hours: (h: number) => `pour un total de ${h} heures de bénévolat`, on: 'le',
    verify: 'Pour vérifier cette attestation, scannez le code', code: 'Code de l’attestation', print: 'Télécharger / imprimer (PDF)', valid: 'Attestation authentique délivrée par l’association',
    notFound: 'Aucune attestation ne correspond à ce code.',
  },
  error: 'Une erreur est survenue, réessayez.',
}

export const accountDict = { ar, fr }
export const ta = (lang: Lang) => accountDict[lang]

/** Server messages are "arabic / français": keep the half in the page language. */
export const pickLang = (message: string | undefined, lang: Lang) => {
  if (!message) return ''
  const parts = message.split(' / ')
  return parts.length === 2 ? parts[lang === 'ar' ? 0 : 1]! : message
}
