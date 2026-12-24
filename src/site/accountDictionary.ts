import { arHours, type Lang } from './i18n.ts'

const ar = {
  account: 'حسابي', signIn: 'تسجيل الدخول', signOut: 'تسجيل الخروج',
  chooser: {
    title: 'تسجيل الدخول', lead: 'اختر نوع حسابك للمتابعة.', back: 'تغيير نوع الحساب',
    volunteer: { title: 'متطوع', text: 'طلباتك وساعاتك وشهاداتك.' },
    admin: { title: 'مسؤول', text: 'لوحة إدارة الموقع، لفريق الجمعية.' },
  },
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
  flow: {
    welcome: 'تم إنشاء حسابك بنجاح. مرحبًا بك في فريق المتطوعين!', saved: 'تم حفظ ملفك بنجاح.',
    applied: (r: string) => `تم إرسال طلبك بنجاح (المرجع ${r}). سيراجعه فريق الجمعية ويخبرك بالقرار هنا وعبر البريد.`,
    nextTitle: 'خطواتك', step1: 'أرسل استمارة الانخراط (البيانات، الصورة، وثيقة الهوية)', step2: 'أدِّ 100 درهم بمقر الجمعية وانتظر الموافقة', step3: 'قدّم على فرص التطوع', step4: 'احضر النشاط بإظهار رمز الحضور',
    submitted: 'تم إرسال استمارة انخراطك. الخطوة التالية: أداء واجب الانخراط (100 درهم) بمقر الجمعية، ثم يوافق مسؤول التطوع على انخراطك.',
    pendingTitle: 'انخراطك في انتظار الموافقة', pendingText: 'أدِّ واجب الانخراط السنوي (100 درهم) بمقر الجمعية. بعد مراجعة استمارتك والموافقة عليها يمكنك التقديم على فرص التطوع.',
    rejectedTitle: 'استمارتك بحاجة إلى تصحيح', rejectedText: 'صحّح ما يلي ثم أعد إرسال الاستمارة:', fix: 'تصحيح الاستمارة',
    applicantTitle: 'أرسل استمارة الانخراط', applicantText: 'الاستمارة إلزامية: البيانات كاملة، صورة شمسية ووثيقة إثبات الهوية. لا يمكنك التقديم على فرص التطوع قبل الموافقة على انخراطك.', fill: 'ملء الاستمارة الآن',
    memberTitle: 'بطاقة العضوية', memberText: 'أظهر هذا الرمز لمسؤول التطوع ليفتح ملف انخراطك. لا يفتح إلا لفريق الجمعية.', memberSince: 'عضو منذ',
    doProfile: 'أكمل ملفي الآن', browse: 'تصفح فرص التطوع', back: 'العودة إلى الفرصة للتقديم', done: 'تم',
  },
  file: {
    title: 'ملف الانخراط في الجمعية', lead: 'يُسلَّم لدى مقر الجمعية لتصبح عضوًا منخرطًا. تتحدث هذه القائمة تلقائيًا عند تسلّم كل وثيقة.',
    received: 'تم التسليم', pending: 'لم يُسلَّم بعد', paid: (y: string) => `مؤدى عن سنة ${y}`,
  },
  upload: {
    choose: 'اختيار ملف', replace: 'استبدال', remove: 'حذف', uploading: (p: string) => `جارٍ الرفع… ${p}%`, uploaded: 'تم الرفع والحفظ', empty: 'لم يُرفع بعد',
    removed: 'تم الحذف', confirmRemove: 'حذف هذا الملف؟', photo1: 'الصورة 1', photo2: 'الصورة 2', photos: 'الصور الشمسية (صورتان)',
    photosHint: 'صورتان حديثتان للوجه بخلفية فاتحة. تُضغطان تلقائيًا وتُحفظان فور الرفع.', pdf: 'ملف PDF',
  },
  dash: {
    hello: (n: string) => `مرحبًا ${n}`, profile: 'ملفي (استمارة الانخراط)', completeTitle: 'أكمل ملفك', completeText: 'املأ بيانات استمارة الانخراط الرسمية لتتمكن من التقديم.',
    completeDone: 'ملفك مكتمل.', missing: 'ناقص:', hours: 'ساعات التطوع', applications: 'الطلبات', certificates: 'الشهادات',
    myApplications: 'طلباتي', none: 'لم تقدّم على أي فرصة بعد.', browse: 'تصفح فرص التطوع',
    qrTitle: 'رمز الحضور', qrText: 'أظهر هذا الرمز لمسؤول النشاط عند وصولك. يختفي بعد انتهاء النشاط.', reference: 'المرجع',
    certificate: 'عرض الشهادة', withdraw: 'إلغاء الطلب', confirmWithdraw: 'هل تريد إلغاء هذا الطلب؟', credited: (h: number) => `${arHours(h)} محتسبة`,
    attended: 'تم تسجيل حضورك. تُحتسب الساعات في نهاية اليوم.',
    member: { applicant: 'الاستمارة لم تُرسل بعد', pending: 'انخراط في انتظار الموافقة', member: 'عضو منخرط', rejected: 'استمارة بحاجة إلى تصحيح', former: 'عضو سابق' } as Record<string, string>,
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
    documents: 'الوثائق المرفقة', idCopy: 'نسخة من بطاقة التعريف الوطنية (صورة أو PDF)', fee: 'واجب الانخراط السنوي: 100 درهم (يُؤدى لدى الجمعية)',
    consent: 'أوافق على القانون الأساسي والداخلي للجمعية وأحترم قرارات المكتب المسير وألتزم بها',
    phone: 'رقم الهاتف', birthDate: 'تاريخ الازدياد', guardian: 'أصرّح أن ولي أمري موافق على تطوعي (للقاصرين أقل من 18 سنة)',
    save: 'حفظ', saved: 'تم الحفظ.', required: 'حقل مطلوب',
    idTitle: 'وثيقة إثبات الهوية', idDocType: 'نوع الوثيقة', idFront: 'الوجه الأمامي للبطاقة / صفحة الجواز', idBack: 'الوجه الخلفي للبطاقة', idHint: 'صورة واضحة أو PDF. تُحفظ في مخزن خاص لا يطّلع عليه إلا فريق التطوع.', idInPerson: 'تُقدَّم وثيقة الهوية بمقر الجمعية عند أداء الواجب.',
    submit: 'إرسال الاستمارة', saveEdit: 'حفظ التعديل', missingList: 'أكمل الحقول التالية قبل الإرسال:', optional: '(اختياري)', idCopyBack: 'الوجه الخلفي للبطاقة', idDocTypeL: 'نوع وثيقة الهوية',
    lockedTitle: 'الاستمارة مقفلة', lockedText: 'أُرسلت استمارتك ولا يمكن تعديلها مباشرة. إن احتجت إلى تصحيح معلومة، اطلب التعديل وسيراجع فريق التطوع طلبك.',
    requestBtn: 'طلب تعديل', requestNote: 'ما الذي تريد تعديله؟ (اختياري)', requestSend: 'إرسال الطلب', cancel: 'إلغاء',
    requested: 'طلب التعديل قيد المراجعة. ستتوصل برسالة عند الموافقة.',
    approvedTitle: 'تمت الموافقة على تعديل واحد', approvedText: 'عدّل ما تحتاج إليه ثم احفظ. بعد الحفظ تُقفل الاستمارة من جديد.',
    firstFill: 'بعد حفظ الاستمارة كاملة تُقفل، ولا تُعدّل بعدها إلا بموافقة فريق التطوع.',
    choose: 'اختر…', chooseMany: 'اختر واحدًا أو أكثر', chosen: (n: string) => `${n} مختارة`, done: 'تم',
  },
  apply: {
    title: 'التقديم على هذه الفرصة', login: 'سجّل الدخول للتقديم', register: 'أنشئ حسابًا',
    complete: 'أرسل استمارة الانخراط قبل التقديم', notMember: 'التقديم متاح للأعضاء المنخرطين فقط.', pending: 'انخراطك في انتظار موافقة الجمعية (بعد أداء 100 درهم بالمقر). يمكنك التقديم بعد الموافقة.', fixForm: 'استمارتك بحاجة إلى تصحيح قبل التقديم.', motivation: 'رسالة قصيرة (اختياري): لماذا ترغب في المشاركة؟', submit: 'أرسل طلبي',
    done: (ref: string) => `تم إرسال طلبك. المرجع: ${ref}`, already: (s: string) => `قدّمت على هذه الفرصة. الحالة: ${s}`, closed: 'التسجيل في هذه الفرصة مغلق.',

  },
  pass: {
    accepted: 'تم قبولك في هذا النشاط', acceptedLead: 'مكانك محجوز. نراك في الموعد!', status: 'حالة طلبك', reference: 'المرجع',
    qrTitle: 'رمز الحضور', qrText: 'أظهر هذا الرمز لمسؤول النشاط عند وصولك ليُسجَّل حضورك. ارفع سطوع الشاشة.',
    qrLater: (when: string) => `سيظهر رمز الحضور هنا يوم النشاط، ابتداءً من ${when}.`,
    attended: 'تم تسجيل حضورك. شكرًا لمشاركتك!', certificate: 'عرض شهادة المشاركة', myApps: 'طلباتي',
    waiting: 'طلبك قيد المعالجة. ستصلك النتيجة قريبًا.', waitlisted: 'أنت في لائحة الانتظار. سنخبرك إذا تحرر مكان.', rejected: 'لم يُقبل طلبك هذه المرة. شكرًا لاهتمامك، وننتظرك في أنشطة قادمة.', withdrawn: 'ألغيت طلبك لهذا النشاط.', finished: 'انتهى هذا النشاط.',
  },
  cert: {
    title: 'شهادة مشاركة تطوعية', body: 'تشهد جمعية شباب المستقبل بأن', took: 'شارك(ت) متطوعًا في', hours: (h: number) => `بمجموع ${arHours(h)} من التطوع`, on: 'بتاريخ',
    verify: 'للتحقق من صحة الشهادة، امسح الرمز', code: 'رمز الشهادة', print: 'تحميل / طباعة PDF', valid: 'شهادة صحيحة صادرة عن الجمعية',
    notFound: 'لا توجد شهادة بهذا الرمز.',
  },
  error: 'حدث خطأ، حاول مجددًا.',
}

const fr: typeof ar = {
  account: 'Mon espace', signIn: 'Se connecter', signOut: 'Se déconnecter',
  chooser: {
    title: 'Se connecter', lead: 'Choisissez votre type de compte.', back: 'Changer de type de compte',
    volunteer: { title: 'Bénévole', text: 'Vos candidatures, vos heures et vos attestations.' },
    admin: { title: 'Responsable', text: 'Administration du site, pour l’équipe.' },
  },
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
  flow: {
    welcome: 'Votre compte est créé. Bienvenue dans l’équipe des bénévoles !', saved: 'Votre profil est enregistré.',
    applied: (r: string) => `Candidature envoyée (référence ${r}). L’équipe l’examinera et vous informera ici et par e-mail.`,
    nextTitle: 'Vos étapes', step1: 'Envoyer le formulaire d’adhésion (données, photo, pièce d’identité)', step2: 'Régler 100 MAD au siège et attendre la validation', step3: 'Postuler aux missions', step4: 'Venir à l’action avec votre code de présence',
    submitted: 'Votre formulaire d’adhésion est envoyé. Étape suivante : régler la cotisation (100 MAD) au siège, puis le responsable bénévoles valide votre adhésion.',
    pendingTitle: 'Adhésion en attente de validation', pendingText: 'Réglez la cotisation annuelle (100 MAD) au siège de l’association. Après vérification et validation de votre formulaire, vous pourrez postuler aux missions.',
    rejectedTitle: 'Votre formulaire est à corriger', rejectedText: 'Corrigez ce qui suit puis renvoyez le formulaire :', fix: 'Corriger le formulaire',
    applicantTitle: 'Envoyez votre formulaire d’adhésion', applicantText: 'Le formulaire est obligatoire : données complètes, photo d’identité et pièce d’identité. Vous ne pourrez postuler aux missions qu’après validation de votre adhésion.', fill: 'Remplir le formulaire',
    memberTitle: 'Carte de membre', memberText: 'Montrez ce code au responsable bénévoles pour ouvrir votre dossier d’adhésion. Il ne s’ouvre que pour l’équipe.', memberSince: 'Membre depuis',
    doProfile: 'Compléter mon profil', browse: 'Voir les missions', back: 'Revenir à la mission pour postuler', done: 'Fait',
  },
  file: {
    title: 'Dossier d’adhésion', lead: 'À déposer au siège de l’association pour devenir membre adhérent. Cette liste se met à jour à la réception de chaque pièce.',
    received: 'Reçu', pending: 'À fournir', paid: (y: string) => `Réglée pour ${y}`,
  },
  upload: {
    choose: 'Choisir un fichier', replace: 'Remplacer', remove: 'Supprimer', uploading: (p: string) => `Envoi… ${p} %`, uploaded: 'Envoyé et enregistré', empty: 'Pas encore envoyé',
    removed: 'Supprimé', confirmRemove: 'Supprimer ce fichier ?', photo1: 'Photo 1', photo2: 'Photo 2', photos: 'Photos d’identité (deux)',
    photosHint: 'Deux photos récentes du visage sur fond clair. Compressées et enregistrées dès l’envoi.', pdf: 'Fichier PDF',
  },
  dash: {
    hello: (n: string) => `Bonjour ${n}`, profile: 'Mon profil (formulaire d’adhésion)', completeTitle: 'Complétez votre profil', completeText: 'Remplissez le formulaire officiel d’adhésion pour pouvoir postuler.',
    completeDone: 'Votre profil est complet.', missing: 'Manquant :', hours: 'Heures de bénévolat', applications: 'Candidatures', certificates: 'Attestations',
    myApplications: 'Mes candidatures', none: 'Vous n’avez encore postulé à aucune mission.', browse: 'Voir les missions',
    qrTitle: 'Code de présence', qrText: 'Montrez ce code au responsable à votre arrivée. Il disparaît après la mission.', reference: 'Référence',
    certificate: 'Voir l’attestation', withdraw: 'Retirer', confirmWithdraw: 'Retirer cette candidature ?', credited: (h: number) => `${h} h créditées`,
    attended: 'Présence enregistrée. Les heures sont créditées en fin de journée.',
    member: { applicant: 'Formulaire non envoyé', pending: 'Adhésion en attente', member: 'Membre adhérent', rejected: 'Formulaire à corriger', former: 'Ancien membre' } as Record<string, string>,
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
    documents: 'Pièces jointes', idCopy: 'Copie de la carte nationale (photo ou PDF)', fee: 'Cotisation annuelle : 100 MAD (à régler auprès de l’association)',
    consent: 'J’approuve les statuts et le règlement intérieur de l’association, et je respecte et m’engage à suivre les décisions du bureau dirigeant',
    phone: 'Téléphone', birthDate: 'Date de naissance', guardian: 'Je déclare avoir l’accord de mon représentant légal (moins de 18 ans)',
    save: 'Enregistrer', saved: 'Enregistré.', required: 'Champ obligatoire',
    idTitle: 'Pièce d’identité', idDocType: 'Type de pièce', idFront: 'Recto de la CIN / page du passeport', idBack: 'Verso de la CIN', idHint: 'Photo nette ou PDF. Conservée dans un espace privé, visible uniquement par l’équipe bénévoles.', idInPerson: 'La pièce d’identité est présentée au siège lors du paiement de la cotisation.',
    submit: 'Envoyer le formulaire', saveEdit: 'Enregistrer la modification', missingList: 'Complétez avant l’envoi :', optional: '(facultatif)', idCopyBack: 'Verso de la CIN', idDocTypeL: 'Type de pièce d’identité',
    lockedTitle: 'Formulaire verrouillé', lockedText: 'Votre formulaire a été envoyé et ne peut plus être modifié directement. Pour corriger une information, demandez une modification : l’équipe bénévoles examinera votre demande.',
    requestBtn: 'Demander une modification', requestNote: 'Que souhaitez-vous modifier ? (facultatif)', requestSend: 'Envoyer la demande', cancel: 'Annuler',
    requested: 'Votre demande de modification est en cours d’examen. Vous recevrez un e-mail en cas d’accord.',
    approvedTitle: 'Une modification autorisée', approvedText: 'Modifiez ce qui est nécessaire puis enregistrez. Le formulaire se verrouille à nouveau après l’enregistrement.',
    firstFill: 'Une fois complet et enregistré, le formulaire est verrouillé et ne se modifie qu’avec l’accord de l’équipe bénévoles.',
    choose: 'Choisir…', chooseMany: 'Choisir un ou plusieurs', chosen: (n: string) => `${n} sélectionné(s)`, done: 'OK',
  },
  apply: {
    title: 'Postuler à cette mission', login: 'Connectez-vous pour postuler', register: 'Créer un compte',
    complete: 'Envoyez votre formulaire d’adhésion avant de postuler', notMember: 'Les candidatures sont réservées aux membres adhérents.', pending: 'Votre adhésion attend la validation de l’association (après paiement de 100 MAD au siège). Vous pourrez postuler ensuite.', fixForm: 'Votre formulaire doit être corrigé avant de postuler.', motivation: 'Un mot (facultatif) : pourquoi souhaitez-vous participer ?', submit: 'Envoyer ma candidature',
    done: (ref: string) => `Candidature envoyée. Référence : ${ref}`, already: (s: string) => `Vous avez déjà postulé. Statut : ${s}`, closed: 'Les inscriptions à cette mission sont fermées.',

  },
  pass: {
    accepted: 'Vous êtes accepté(e) pour cette mission', acceptedLead: 'Votre place est réservée. À bientôt !', status: 'Votre candidature', reference: 'Référence',
    qrTitle: 'Code de présence', qrText: 'Montrez ce code au responsable à votre arrivée pour enregistrer votre présence. Augmentez la luminosité de l’écran.',
    qrLater: (when: string) => `Votre code de présence apparaîtra ici le jour de la mission, à partir du ${when}.`,
    attended: 'Votre présence est enregistrée. Merci pour votre participation !', certificate: 'Voir l’attestation', myApps: 'Mes candidatures',
    waiting: 'Votre candidature est en cours d’examen. Vous aurez bientôt une réponse.', waitlisted: 'Vous êtes sur liste d’attente. Nous vous préviendrons si une place se libère.', rejected: 'Votre candidature n’a pas été retenue cette fois. Merci, et à bientôt pour d’autres missions.', withdrawn: 'Vous avez retiré votre candidature.', finished: 'Cette mission est terminée.',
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
