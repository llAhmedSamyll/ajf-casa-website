import { Gutter } from '@payloadcms/ui'
import type { ServerProps, Where } from 'payload'

import { emptyBankFields } from '../../lib/donation.ts'
import { getVolunteerRules } from '../../globals/VolunteerSettings.ts'
import { applicationCounts, membersWhere, membersWhoVolunteer, volunteersWhere } from '../../lib/people.ts'
import { BankStatus } from './BankStatus.tsx'
import { ActionButton, DashTabs, FeedbackHost, TabLink, type DashTab } from './DashboardUI.tsx'
import { DataList, Help, SectionHead, Status } from './DashList.tsx'
import { EditRequests, MemberList, MembershipRequests, PeopleFigures, VolunteerList, type Person } from './PeopleLists.tsx'
import { QuickScan } from './QuickScan.tsx'

type L = 'ar' | 'fr'
type Role = 'admin' | 'editor' | 'volunteerManager' | undefined

const copy = {
  ar: {
    hello: 'مرحبًا', tabsLabel: 'أقسام لوحة التحكم',
    partial: 'تعذّر تحميل بعض البيانات الآن، وقد تكون بعض الأرقام والقوائم ناقصة. أعد فتح الصفحة بعد قليل.',
    roles: { admin: 'مدير', editor: 'محرر المحتوى', volunteerManager: 'مسؤول التطوع' } as Record<string, string>,
    roleCan: {
      admin: 'يمكنك كل شيء: الطلبات، الانخراط، فرص التطوع، المحتوى، إعدادات الموقع والمستخدمون.',
      editor: 'يمكنك إدارة محتوى الموقع (المشاريع، الأخبار، الصفحات، الصور) وفرص التطوع.',
      volunteerManager: 'تدير المتطوعين وطلباتهم، والمنخرطين وطلبات انخراطهم، والحضور وفرص التطوع.',
    } as Record<string, string>,
    tabs: { overview: 'البداية', volunteers: 'المتطوعون', members: 'المنخرطون', opportunities: 'فرص التطوع', content: 'محتوى الموقع', settings: 'الإعدادات' },
    next: 'الخطوة التالية', allClear: 'لا شيء ينتظرك الآن.', allClearHint: 'يمكنك إضافة فرصة تطوع جديدة أو خبر جديد.',
    nextDo: {
      applications: (n: number) => `راجع ${n} ${n === 1 ? 'طلب تطوع' : 'طلبات تطوع'}`, membership: (n: number) => `راجع ${n} ${n === 1 ? 'طلب انخراط' : 'طلبات انخراط'}`,
      edits: (n: number) => `${n} ${n === 1 ? 'طلب' : 'طلبات'} تعديل استمارة`, drafts: (n: number) => `${n} ${n === 1 ? 'محتوى غير منشور' : 'محتويات غير منشورة'}`,
    },
    start: 'ابدأ', areasTitle: 'أقسام العمل',
    areas: {
      volunteers: ['حساب بسيط، يقدّمون على فرص التطوع', (n: number) => `${n} طلبات تطوع تنتظر`, 'لا طلبات تنتظر'],
      members: ['استمارة + 100 درهم + بطاقة عضوية', (n: number) => `${n} طلبات انخراط تنتظر`, 'لا طلبات تنتظر'],
      opportunities: ['إضافة نشاط، فتح أو إغلاق التسجيل', (n: number) => `${n} مفتوحة للتسجيل`, 'لا فرصة مفتوحة'],
      scan: ['تسجيل حضور المتطوعين يوم النشاط', (n: number) => `${n} نشاط اليوم`, 'لا نشاط اليوم'],
      content: ['المشاريع والأخبار والصفحات والصور', (n: number) => `${n} غير منشور بعد`, 'كل شيء منشور'],
      settings: ['الموقع والتطوع والتبرع والمستخدمون', null, 'للمدير فقط'],
    } as Record<string, [string, ((n: number) => string) | null, string]>, scanTab: 'مسح الحضور', figures: 'أرقام الجمعية', everything: 'كل أقسام الإدارة', activity: 'آخر العمليات',
    s: { members: 'أعضاء منخرطون', volunteers: 'متطوعون', both: 'منخرطون يتطوعون أيضًا', paid: (y: number) => `أدّوا واجب ${y}`, waiting: 'طلبات تطوع تنتظر', requests: 'طلبات انخراط تنتظر', hours: 'ساعات تطوع محتسبة', missions: 'فرص مفتوحة للتسجيل', projects: 'مشاريع منشورة', news: 'أخبار منشورة' },
    open: 'فتح', edit: 'تعديل', view: 'عرض', seeAll: 'عرض الكل مع البحث والتصفية', newOpp: 'فرصة تطوع جديدة', newProject: 'مشروع جديد', newNews: 'خبر جديد', site: 'عرض الموقع',
    app: {
      help: 'طلب التطوع يعني أن متطوعًا يريد المشاركة في نشاط محدد. قبوله لا يجعله عضوًا منخرطًا: الانخراط مسار منفصل (استمارة + 100 درهم).',
      more: 'عند القبول أو الانتظار أو الرفض يصل المتطوع بريد تلقائي. يوم النشاط يظهر للمقبولين رمز الحضور، وتمسحه أنت من «مسح QR».',
      moreLabel: 'ماذا يحدث بعد قراري؟', pending: 'تنتظر قرارك', decided: 'آخر القرارات',
      cols: { volunteer: 'المتطوع', activity: 'النشاط', sent: 'أُرسل', status: 'الحالة' },
      accept: 'قبول', wait: 'انتظار', reject: 'رفض', back: 'إعادة للمراجعة',
      acceptQ: 'قبول هذا المتطوع في النشاط؟', acceptMsg: 'سيصله بريد يخبره بالقبول، وسيظهر له رمز الحضور يوم النشاط.',
      waitQ: 'وضعه في لائحة الانتظار؟', waitMsg: 'سيصله بريد يخبره أنه في لائحة الانتظار.',
      rejectQ: 'عدم قبول هذا الطلب؟', rejectMsg: 'سيصله بريد لطيف يخبره بعدم القبول. يمكنك إعادته للمراجعة لاحقًا.',
      accepted: 'تم القبول وأُرسل البريد.', waited: 'وُضع في لائحة الانتظار.', rejected: 'تم تسجيل عدم القبول.', backDone: 'أُعيد الطلب إلى المراجعة.',
      empty: 'لا توجد طلبات تنتظر قرارك. ستظهر هنا عندما يقدّم متطوع على فرصة.', emptyDecided: 'لم تُتخذ قرارات بعد.',
      status: { submitted: 'جديد', reviewing: 'قيد المراجعة', accepted: 'مقبول', waitlisted: 'انتظار', rejected: 'غير مقبول', withdrawn: 'ألغاه المتطوع' } as Record<string, string>,
    },
    vol: { list: 'أحدث المتطوعين', all: 'كل المتطوعين مع البحث' },
    mem: {
      help: 'المنخرطون غير المتطوعين: أرسلوا استمارة الانخراط الرسمية وأدوا 100 درهم ووافقت عليهم الجمعية، ولهم بطاقة عضوية (QR).',
      more: 'قبول الانخراط لا يقبل أي طلب تطوع، والعكس صحيح. من يريد التطوع فقط لا يحتاج إلى الانخراط ولن تجده هنا. بعد إرسال الاستمارة تُقفل، ولا تُعدّل إلا إذا سمحت بتعديل واحد.',
      moreLabel: 'ما الفرق بين المنخرط والمتطوع؟', pending: 'طلبات انخراط تنتظر موافقتك', edits: 'طلبات تعديل الاستمارة المقفلة', list: 'الأعضاء المنخرطون', all: 'كل المنخرطين مع البحث',
    },
    opp: {
      help: 'لكل فرصة حالة تسجيل: «مفتوح» يقبل طلبات جديدة، «مغلق» يوقفها (والطلبات السابقة تبقى)، «منتهٍ» بعد النشاط تلقائيًا.',
      more: 'إغلاق التسجيل يمنع التقديم فعليًا على الخادم، وليس فقط إخفاء الزر. «ظاهر على الموقع» يعني أن الفرصة منشورة للزوار؛ النشر يحتاج العربية والفرنسية معًا.',
      moreLabel: 'ما الفرق بين المفتوح والمغلق والمنشور؟', list: 'الفرص القادمة والجارية',
      cols: { title: 'الفرصة', when: 'الموعد', reg: 'التسجيل', site: 'على الموقع', places: 'المقبولون' },
      openNow: 'مفتوح', closedNow: 'مغلق', shown: 'ظاهر', hidden: 'غير منشور',
      close: 'إغلاق التسجيل', closeQ: 'إغلاق التسجيل في هذه الفرصة؟', closeMsg: 'لن يستطيع أحد التقديم عليها حتى تفتحها من جديد. الطلبات السابقة تبقى.', closed: 'أُغلق التسجيل.',
      reopen: 'فتح التسجيل', reopened: 'فُتح التسجيل.',
      empty: 'لا توجد فرص قادمة. أنشئ أول فرصة ليقدّم عليها المتطوعون.',
      global: 'التسجيل والتقديم على الموقع كله', globalOn: 'مفتوحان: يمكن إنشاء حسابات والتقديم على الفرص المفتوحة.', globalOff: 'مغلقان: لا تسجيل ولا تقديم على الموقع، مهما كانت حالة كل فرصة.',
      globalClose: 'إغلاق الكل', globalOpen: 'فتح الكل', globalCloseQ: 'إغلاق التسجيل والتقديم على الموقع كله؟', globalCloseMsg: 'يتوقف إنشاء الحسابات والتقديم على كل الفرص حتى تعيد الفتح.',
      globalClosed: 'أُغلق التسجيل والتقديم على الموقع.', globalOpened: 'فُتح التسجيل والتقديم على الموقع.',
    },
    con: {
      help: 'المحتوى غير المنشور لا يراه زوار الموقع. «نشر» يجعله ظاهرًا للجميع، ويتطلب أن يكون العنوان مكتوبًا بالعربية والفرنسية.',
      more: 'لإيقاف ظهور محتوى منشور: افتحه بزر «تعديل» وأزل علامة «منشور على الموقع» ثم احفظ.', moreLabel: 'كيف أُخفي محتوى منشورًا؟',
      drafts: 'غير منشور بعد', cols: { title: 'العنوان', type: 'النوع', changed: 'آخر تعديل' },
      publish: 'نشر', publishQ: 'نشر هذا المحتوى على الموقع؟', publishMsg: 'سيصبح ظاهرًا لكل الزوار.', published: 'تم النشر على الموقع.',
      empty: 'كل المحتوى منشور. أضف مشروعًا أو خبرًا جديدًا عندما يكون لديك جديد.', lists: 'كل المحتوى',
      types: { projects: 'مشروع', news: 'خبر', pages: 'صفحة', partners: 'شريك' } as Record<string, string>,
    },
    set: {
      help: 'هذه الإعدادات للمدير فقط، ومحمية على الخادم: لا يراها ولا يغيّرها غيره.',
      items: {
        site: ['إعدادات الموقع', 'اسم الجمعية، صور الواجهة، معلومات التواصل، الأسئلة الشائعة، المسار والمجالات.'],
        volunteer: ['إعدادات التطوع', 'فتح أو إغلاق التسجيل والتقديم، بريد الإشعارات، مدة الاحتفاظ بالبيانات.'],
        donation: ['إعدادات التبرع', 'اسم صاحب الحساب والبنك وRIB. تظهر في الصفحة الرئيسية وصفحة التبرع فور حفظها.'],
        users: ['المستخدمون والأدوار', 'من يدخل إلى لوحة التحكم: مدير، محرر محتوى، أو مسؤول تطوع.'],
        audit: ['سجل العمليات', 'من فعل ماذا ومتى (بدون أي بيانات شخصية).'],
        files: ['الملفات الخاصة', 'نماذج ووثائق داخلية لا تظهر على الموقع.'],
      } as Record<string, [string, string]>,
    },
    groups: {
      volunteers: 'المتطوعون', members: 'المنخرطون', accounts: 'سجل الحسابات', content: 'محتوى الموقع', media: 'الصور', admin: 'الإدارة',
    } as Record<string, string>,
    links: {
      membership: 'الأعضاء وطلبات الانخراط', volunteers: 'قائمة المتطوعين', applications: 'طلبات التطوع', scan: 'مسح الحضور', accounts: 'كل الحسابات (متطوعون ومنخرطون)', volunteerFiles: 'صور ووثائق الأشخاص',
      opportunities: 'فرص التطوع', projects: 'المشاريع', news: 'الأخبار', pages: 'الصفحات', partners: 'الشركاء', media: 'مكتبة الصور',
      siteSettings: 'إعدادات الموقع', volunteerSettings: 'إعدادات التطوع', donation: 'إعدادات التبرع', users: 'المستخدمون', audit: 'سجل العمليات', privateFiles: 'الملفات الخاصة',
    } as Record<string, string>,
    acts: {
      'volunteer.registered': 'إنشاء حساب متطوع', 'volunteer.updated': 'تعديل بيانات حساب', 'volunteer.deleted': 'حذف حساب', 'membership.submitted': 'إرسال استمارة انخراط', 'membership.approved': 'قبول انخراط',
      'membership.returned': 'إرجاع استمارة', 'membership.fileViewed': 'فتح ملف عضو', 'application.submitted': 'طلب تطوع جديد', 'application.statusChanged': 'تغيير حالة طلب', 'attendance.scanned': 'تسجيل حضور',
      'volunteer.passwordChanged': 'تغيير كلمة مرور', 'settings.changed': 'تغيير الإعدادات', 'volunteer.nationalIdViewed': 'اطلاع على رقم البطاقة',
      'volunteer.editRequested': 'طلب تعديل استمارة', 'volunteer.editApproved': 'السماح بتعديل', 'volunteer.editRefused': 'رفض طلب تعديل', 'volunteer.editUsed': 'تعديل استمارة', 'volunteer.editLocked': 'قفل الاستمارة',
      'membership.changed': 'تغيير حالة الانخراط', 'application.withdrawn': 'سحب طلب', 'attendance.credited': 'احتساب ساعات', 'event.closed': 'إغلاق نشاط', 'retention.cleanup': 'حذف بيانات قديمة',
    } as Record<string, string>,
  },
  fr: {
    partial: 'Certaines données n’ont pas pu être chargées ; des chiffres ou des listes peuvent manquer. Rouvrez la page dans un instant.',
    hello: 'Bonjour', tabsLabel: 'Sections du tableau de bord',
    roles: { admin: 'Administrateur', editor: 'Éditeur', volunteerManager: 'Responsable bénévoles' } as Record<string, string>,
    roleCan: {
      admin: 'Vous pouvez tout faire : candidatures, adhésions, missions, contenu, réglages du site et utilisateurs.',
      editor: 'Vous gérez le contenu du site (projets, actualités, pages, images) et les missions bénévoles.',
      volunteerManager: 'Vous gérez les bénévoles et leurs candidatures, les membres et leurs adhésions, la présence et les missions.',
    } as Record<string, string>,
    tabs: { overview: 'Accueil', volunteers: 'Bénévoles', members: 'Membres', opportunities: 'Missions', content: 'Contenu du site', settings: 'Réglages' },
    next: 'Prochaine étape', allClear: 'Rien ne vous attend pour l’instant.', allClearHint: 'Vous pouvez ajouter une nouvelle mission ou une actualité.',
    nextDo: {
      applications: (n: number) => `Examiner ${n} candidature${n > 1 ? 's' : ''}`, membership: (n: number) => `Examiner ${n} demande${n > 1 ? 's' : ''} d’adhésion`,
      edits: (n: number) => `${n} demande${n > 1 ? 's' : ''} de modification`, drafts: (n: number) => `${n} contenu${n > 1 ? 's' : ''} non publié${n > 1 ? 's' : ''}`,
    },
    start: 'Commencer', areasTitle: 'Vos espaces de travail',
    areas: {
      volunteers: ['Compte simple, postulent aux missions', (n: number) => `${n} candidature${n > 1 ? 's' : ''} à décider`, 'Rien en attente'],
      members: ['Formulaire + 100 MAD + carte de membre', (n: number) => `${n} adhésion${n > 1 ? 's' : ''} à examiner`, 'Rien en attente'],
      opportunities: ['Ajouter une action, ouvrir ou fermer les inscriptions', (n: number) => `${n} ouverte${n > 1 ? 's' : ''}`, 'Aucune mission ouverte'],
      scan: ['Noter la présence le jour de l’action', (n: number) => `${n} aujourd’hui`, 'Pas d’action aujourd’hui'],
      content: ['Projets, actualités, pages et images', (n: number) => `${n} non publié${n > 1 ? 's' : ''}`, 'Tout est publié'],
      settings: ['Site, bénévolat, dons et utilisateurs', null, 'Administrateur uniquement'],
    } as Record<string, [string, ((n: number) => string) | null, string]>, scanTab: 'Présence (scan)', figures: 'Chiffres de l’association', everything: 'Toutes les sections', activity: 'Activité récente',
    s: { members: 'Membres adhérents', volunteers: 'Bénévoles', both: 'Membres aussi bénévoles', paid: (y: number) => `Cotisation ${y} réglée`, waiting: 'Candidatures en attente', requests: 'Adhésions en attente', hours: 'Heures créditées', missions: 'Missions ouvertes', projects: 'Projets publiés', news: 'Actualités publiées' },
    open: 'Ouvrir', edit: 'Modifier', view: 'Voir', seeAll: 'Tout voir, avec recherche et filtres', newOpp: 'Nouvelle mission', newProject: 'Nouveau projet', newNews: 'Nouvelle actualité', site: 'Voir le site',
    app: {
      help: 'Une candidature, c’est un bénévole qui veut participer à une action précise. L’accepter n’en fait pas un membre adhérent : l’adhésion est un parcours distinct (formulaire + 100 MAD).',
      more: 'Acceptation, attente ou refus : le bénévole reçoit un e-mail automatique. Le jour J, les acceptés voient leur code de présence, que vous scannez depuis « Scanner un QR ».',
      moreLabel: 'Que se passe-t-il après ma décision ?', pending: 'À décider', decided: 'Dernières décisions',
      cols: { volunteer: 'Bénévole', activity: 'Action', sent: 'Envoyée', status: 'Statut' },
      accept: 'Accepter', wait: 'Attente', reject: 'Refuser', back: 'Remettre en examen',
      acceptQ: 'Accepter ce bénévole pour cette action ?', acceptMsg: 'Il recevra un e-mail d’acceptation et verra son code de présence le jour J.',
      waitQ: 'Le mettre sur liste d’attente ?', waitMsg: 'Il recevra un e-mail l’informant qu’il est sur liste d’attente.',
      rejectQ: 'Ne pas retenir cette candidature ?', rejectMsg: 'Il recevra un e-mail aimable. Vous pourrez la remettre en examen plus tard.',
      accepted: 'Candidature acceptée, e-mail envoyé.', waited: 'Mise sur liste d’attente.', rejected: 'Candidature non retenue.', backDone: 'Candidature remise en examen.',
      empty: 'Aucune candidature en attente. Elles apparaîtront ici quand un bénévole postulera.', emptyDecided: 'Aucune décision pour l’instant.',
      status: { submitted: 'Nouvelle', reviewing: 'En examen', accepted: 'Acceptée', waitlisted: 'Attente', rejected: 'Non retenue', withdrawn: 'Retirée' } as Record<string, string>,
    },
    vol: { list: 'Derniers bénévoles', all: 'Tous les bénévoles, avec recherche' },
    mem: {
      help: 'Les membres ne sont pas les bénévoles : ils ont envoyé le formulaire officiel, réglé 100 MAD et ont été validés. Ils ont une carte de membre (QR).',
      more: 'Valider une adhésion n’accepte aucune candidature, et inversement. Qui veut seulement être bénévole n’a pas besoin d’adhérer et n’apparaît pas ici. Une fois envoyé, le formulaire est verrouillé, sauf si vous autorisez une modification.',
      moreLabel: 'Membre ou bénévole : quelle différence ?', pending: 'Adhésions à valider', edits: 'Modifications du formulaire demandées', list: 'Membres adhérents', all: 'Tous les membres, avec recherche',
    },
    opp: {
      help: 'Chaque mission a un état d’inscription : « Ouvertes » accepte de nouvelles candidatures, « Fermées » les arrête (les candidatures reçues restent), « Terminée » automatiquement après l’action.',
      more: 'Fermer les inscriptions bloque vraiment les candidatures sur le serveur, pas seulement le bouton. « Visible sur le site » : la mission est publiée ; publier demande l’arabe et le français.',
      moreLabel: 'Ouvert, fermé, publié : quelle différence ?', list: 'Missions à venir et en cours',
      cols: { title: 'Mission', when: 'Date', reg: 'Inscriptions', site: 'Sur le site', places: 'Acceptés' },
      openNow: 'Ouvertes', closedNow: 'Fermées', shown: 'Visible', hidden: 'Non publiée',
      close: 'Fermer les inscriptions', closeQ: 'Fermer les inscriptions à cette mission ?', closeMsg: 'Plus personne ne pourra postuler jusqu’à la réouverture. Les candidatures reçues restent.', closed: 'Inscriptions fermées.',
      reopen: 'Ouvrir les inscriptions', reopened: 'Inscriptions ouvertes.',
      empty: 'Aucune mission à venir. Créez la première pour que les bénévoles puissent postuler.',
      global: 'Inscriptions et candidatures sur tout le site', globalOn: 'Ouvertes : on peut créer un compte et postuler aux missions ouvertes.', globalOff: 'Fermées : ni inscription ni candidature sur le site, quel que soit l’état de chaque mission.',
      globalClose: 'Tout fermer', globalOpen: 'Tout ouvrir', globalCloseQ: 'Fermer les inscriptions et candidatures sur tout le site ?', globalCloseMsg: 'Plus de création de compte ni de candidature jusqu’à la réouverture.',
      globalClosed: 'Inscriptions et candidatures fermées sur le site.', globalOpened: 'Inscriptions et candidatures ouvertes sur le site.',
    },
    con: {
      help: 'Un contenu non publié est invisible pour les visiteurs. « Publier » le rend visible à tous, et demande un titre en arabe et en français.',
      more: 'Pour retirer un contenu publié : ouvrez-le avec « Modifier », décochez « Publié sur le site » puis enregistrez.', moreLabel: 'Comment retirer un contenu publié ?',
      drafts: 'Pas encore publié', cols: { title: 'Titre', type: 'Type', changed: 'Modifié le' },
      publish: 'Publier', publishQ: 'Publier ce contenu sur le site ?', publishMsg: 'Il sera visible par tous les visiteurs.', published: 'Publié sur le site.',
      empty: 'Tout est publié. Ajoutez un projet ou une actualité quand vous avez du nouveau.', lists: 'Tout le contenu',
      types: { projects: 'Projet', news: 'Actualité', pages: 'Page', partners: 'Partenaire' } as Record<string, string>,
    },
    set: {
      help: 'Ces réglages sont réservés à l’administrateur et protégés sur le serveur : personne d’autre ne peut les voir ni les modifier.',
      items: {
        site: ['Réglages du site', 'Nom, images d’accueil, contact, questions fréquentes, parcours et domaines.'],
        volunteer: ['Réglages bénévolat', 'Ouvrir ou fermer inscriptions et candidatures, e-mail de notification, durées de conservation.'],
        donation: ['Réglages des dons', 'Titulaire, banque et RIB. Affichés sur l’accueil et la page de don dès l’enregistrement.'],
        users: ['Utilisateurs et rôles', 'Qui accède au tableau de bord : administrateur, éditeur ou responsable bénévoles.'],
        audit: ['Journal des opérations', 'Qui a fait quoi et quand (sans données personnelles).'],
        files: ['Fichiers privés', 'Modèles et documents internes, jamais publiés sur le site.'],
      } as Record<string, [string, string]>,
    },
    groups: {
      volunteers: 'Bénévoles', members: 'Membres', accounts: 'Registre des comptes', content: 'Contenu du site', media: 'Images', admin: 'Administration',
    } as Record<string, string>,
    links: {
      membership: 'Membres et demandes d’adhésion', volunteers: 'Liste des bénévoles', applications: 'Candidatures', scan: 'Présence (scan)', accounts: 'Tous les comptes (bénévoles et membres)', volunteerFiles: 'Photos et pièces des personnes',
      opportunities: 'Missions', projects: 'Projets', news: 'Actualités', pages: 'Pages', partners: 'Partenaires', media: 'Médiathèque',
      siteSettings: 'Réglages du site', volunteerSettings: 'Réglages bénévolat', donation: 'Réglages des dons', users: 'Utilisateurs', audit: 'Journal des opérations', privateFiles: 'Fichiers privés',
    } as Record<string, string>,
    acts: {
      'volunteer.registered': 'Compte bénévole créé', 'volunteer.updated': 'Compte modifié', 'volunteer.deleted': 'Compte supprimé', 'membership.submitted': 'Adhésion envoyée', 'membership.approved': 'Adhésion validée',
      'membership.returned': 'Formulaire renvoyé', 'membership.fileViewed': 'Dossier ouvert', 'application.submitted': 'Nouvelle candidature', 'application.statusChanged': 'Statut modifié', 'attendance.scanned': 'Présence enregistrée',
      'volunteer.passwordChanged': 'Mot de passe changé', 'settings.changed': 'Réglages modifiés', 'volunteer.nationalIdViewed': 'Consultation du n° CIN',
      'volunteer.editRequested': 'Modification demandée', 'volunteer.editApproved': 'Modification autorisée', 'volunteer.editRefused': 'Modification refusée', 'volunteer.editUsed': 'Formulaire modifié', 'volunteer.editLocked': 'Formulaire verrouillé',
      'membership.changed': 'Adhésion modifiée', 'application.withdrawn': 'Candidature retirée', 'attendance.credited': 'Heures créditées', 'event.closed': 'Mission clôturée', 'retention.cleanup': 'Nettoyage des données',
    } as Record<string, string>,
  },
}

type AppDoc = { id: number; volunteerName?: string | null; status: string; createdAt: string; decidedAt?: string | null; motivation?: string | null; opportunityTitle?: { ar?: string | null; fr?: string | null; startsAt?: string | null } | null }
type OppDoc = { id: number; title?: string | null; startsAt: string; state: string; published?: boolean | null; capacity?: number | null }

/**
 * Admin home, organised as tabs so each kind of work has one screen (phone first):
 * overview · volunteers (their applications and accounts) · members (membership requests, members, fee) ·
 * opportunities · website content · settings (admin only). Volunteers and members are never listed together.
 * Every list is a table on computers and cards on phones, with the approve and edit buttons on each row.
 * Each tab exists only for the roles that may do that work, and the server enforces the same rules.
 */
export async function Dashboard({ payload, i18n, user }: ServerProps) {
  const lang: L = i18n?.language === 'fr' ? 'fr' : 'ar'
  const t = copy[lang]
  const role = (user as { role?: string } | undefined)?.role as Role
  const isAdmin = role === 'admin'
  const people = isAdmin || role === 'volunteerManager'
  const content = isAdmin || role === 'editor'
  const missions = isAdmin || role === 'editor' || role === 'volunteerManager'
  const sys = { overrideAccess: true, depth: 0 } as const
  const count = async (collection: string, where?: Where) => (await payload.count({ collection: collection as never, where, overrideAccess: true })).totalDocs
  const startOfDay = new Date(); startOfDay.setUTCHours(0, 0, 0, 0)
  const endOfDay = new Date(startOfDay.getTime() + 86_400_000)
  const fmt = new Intl.NumberFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA')
  const dateFmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Casablanca' })
  const dateTime = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Casablanca' })
  const day = (v?: string | null) => (v ? dateFmt.format(new Date(v)) : '—')
  const today = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { dateStyle: 'full', timeZone: 'Africa/Casablanca' }).format(new Date())
  const oppTitle = (a: AppDoc) => (lang === 'fr' ? a.opportunityTitle?.fr : a.opportunityTitle?.ar) || a.opportunityTitle?.ar || '—'

  /* ---------- data, by role ---------- */
  // One failing query must not take the dashboard down: its figures stay empty, the rest shows, and a notice says so.
  let partial = false
  async function safe<T>(work: () => Promise<T>, empty: T): Promise<T> {
    try { return await work() } catch (err) {
      partial = true
      payload.logger.error({ err, msg: 'Dashboard: one part could not load' })
      return empty
    }
  }
  const both = people ? await safe(() => membersWhoVolunteer(payload), []) : []
  const year = new Date().getFullYear()
  const [pendingApps, decidedApps, pendingMembers, editRequests, members, volunteers, openMissions, todayEvents, paidMembers, latestVolunteers, latestMembers] = await Promise.all([
    people ? safe(() => payload.find({ collection: 'applications', where: { status: { in: ['submitted', 'reviewing'] } }, sort: 'createdAt', limit: 50, ...sys }).then((r) => r.docs as unknown as AppDoc[]), []) : [],
    people ? safe(() => payload.find({ collection: 'applications', where: { status: { in: ['accepted', 'waitlisted', 'rejected'] } }, sort: '-updatedAt', limit: 8, ...sys }).then((r) => r.docs as unknown as AppDoc[]), []) : [],
    people ? safe(() => payload.find({ collection: 'volunteers', where: { memberStatus: { equals: 'pending' } }, sort: 'membershipSubmittedAt', limit: 50, ...sys }).then((r) => r.docs as unknown as Person[]), []) : [],
    people ? safe(() => payload.find({ collection: 'volunteers', where: { editStatus: { equals: 'requested' } }, sort: 'editRequestedAt', limit: 50, ...sys }).then((r) => r.docs as unknown as Person[]), []) : [],
    people ? safe(() => count('volunteers', { memberStatus: { equals: 'member' } }), null) : null,
    people ? safe(() => count('volunteers', volunteersWhere(both)), null) : null,
    missions ? safe(() => count('opportunities', { and: [{ published: { equals: true } }, { state: { equals: 'open' } }] }), null) : null,
    people ? safe(() => count('opportunities', { and: [{ startsAt: { less_than: endOfDay.toISOString() } }, { endsAt: { greater_than: startOfDay.toISOString() } }, { state: { not_equals: 'finished' } }] }), null) : null,
    people ? safe(() => count('volunteers', { and: [membersWhere, { feePaidYear: { greater_than_equal: year } }] }), 0) : 0,
    people ? safe(() => payload.find({ collection: 'volunteers', where: volunteersWhere(both), sort: '-createdAt', limit: 5, ...sys }).then((r) => r.docs as unknown as Person[]), []) : [],
    people ? safe(() => payload.find({ collection: 'volunteers', where: membersWhere, sort: '-membershipDecidedAt', limit: 5, ...sys }).then((r) => r.docs as unknown as Person[]), []) : [],
  ])
  const volunteerCounts = await safe(() => applicationCounts(payload, latestVolunteers.map((v) => v.id)), {} as Awaited<ReturnType<typeof applicationCounts>>)
  let hours: number | null = null
  if (people) {
    hours = await safe(async () => {
      const { docs } = await payload.find({ collection: 'applications', where: { hoursCredited: { exists: true } }, limit: 10000, pagination: false, ...sys, select: { hoursCredited: true } })
      return docs.reduce((sum, d) => sum + ((d as { hoursCredited?: number }).hoursCredited ?? 0), 0) as number | null
    }, null)
  }
  const opps = missions
    ? await safe(async () => (await payload.find({ collection: 'opportunities', where: { state: { not_equals: 'finished' } }, sort: 'startsAt', limit: 50, locale: lang, fallbackLocale: 'ar', ...sys })).docs as unknown as OppDoc[], [])
    : []
  const accepted: Record<number, number> = {}
  if (opps.length) {
    const docs = await safe(async () => (await payload.find({ collection: 'applications', where: { and: [{ opportunity: { in: opps.map((o) => o.id) } }, { status: { equals: 'accepted' } }] }, limit: 5000, pagination: false, ...sys, select: { opportunity: true } })).docs as unknown[], [])
    for (const d of docs as { opportunity?: number | { id: number } }[]) { const id = typeof d.opportunity === 'object' ? d.opportunity?.id : d.opportunity; if (id) accepted[id] = (accepted[id] ?? 0) + 1 }
  }
  const draftCollections = ['projects', 'news', 'pages', 'partners'] as const
  const drafts = content
    ? (await Promise.all(draftCollections.map((collection) => safe(async () => {
      const { docs } = await payload.find({ collection, where: { published: { not_equals: true } }, sort: '-updatedAt', limit: 20, locale: lang, fallbackLocale: 'ar', ...sys })
      return docs.map((d) => ({ collection, id: d.id as number, title: String((d as { title?: string; name?: string }).title || (d as { name?: string }).name || '—'), updatedAt: d.updatedAt as string }))
    }, [])))).flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    : []
  const [publishedProjects, publishedNews] = content
    ? await Promise.all([safe<number | null>(() => count('projects', { published: { equals: true } }), null), safe<number | null>(() => count('news', { published: { equals: true } }), null)])
    : [null, null]
  const rules = isAdmin ? await safe<Awaited<ReturnType<typeof getVolunteerRules>> | null>(() => getVolunteerRules(payload as never), null) : null
  const bank = isAdmin ? await safe(async () => emptyBankFields(await payload.findGlobal({ slug: 'donation-settings', ...sys }) as never), null) : null
  const activity = isAdmin
    ? await safe(async () => (await payload.find({ collection: 'audit-logs', sort: '-createdAt', limit: 10, ...sys })).docs as { id: number; action: string; createdAt: string; actorEmail?: string; actorType?: string }[], [])
    : []

  /* ---------- overview ---------- */
  const queues = [
    people && { tab: 'volunteers', value: pendingApps.length, icon: '✋', next: t.nextDo.applications },
    people && { tab: 'members', value: pendingMembers.length, icon: '🪪', next: t.nextDo.membership },
    people && { tab: 'members', value: editRequests.length, icon: '🔓', next: t.nextDo.edits },
    content && { tab: 'content', value: drafts.length, icon: '📝', next: t.nextDo.drafts },
  ].filter(Boolean) as { tab: string; value: number; icon: string; next: (n: number) => string }[]
  const nextUp = queues.find((q) => q.value > 0)
  // The main sections as cards: what each is for, and what is waiting there.
  const areas = [
    people && { key: 'volunteers', icon: '✋', n: pendingApps.length, todo: true },
    people && { key: 'members', icon: '🪪', n: pendingMembers.length + editRequests.length, todo: true },
    missions && { key: 'opportunities', icon: '📅', n: openMissions ?? 0, todo: false },
    people && { key: 'scan', icon: '▣', n: todayEvents ?? 0, todo: true },
    content && { key: 'content', icon: '📰', n: drafts.length, todo: true },
    isAdmin && { key: 'settings', icon: '⚙', n: 0, todo: false },
  ].filter(Boolean) as { key: string; icon: string; n: number; todo: boolean }[]
  const figures = [
    people && { label: t.s.volunteers, value: volunteers },
    people && { label: t.s.members, value: members },
    people && { label: t.s.both, value: both.length },
    people && { label: t.s.hours, value: hours },
    missions && { label: t.s.missions, value: openMissions },
    content && { label: t.s.projects, value: publishedProjects },
    content && { label: t.s.news, value: publishedNews },
  ].filter(Boolean) as { label: string; value: number | null }[]
  const sections = [
    (people || missions) && { key: 'volunteers', links: [...(people ? [['volunteers', '/admin/volunteers'], ['applications', '/admin/collections/applications'], ['scan', '/admin/scan']] : []), ['opportunities', '/admin/collections/opportunities']] },
    people && { key: 'members', links: [['membership', '/admin/membership']] },
    people && { key: 'accounts', links: [['accounts', '/admin/collections/volunteers'], ['volunteerFiles', '/admin/collections/volunteer-files']] },
    content && { key: 'content', links: [['projects', '/admin/collections/projects'], ['news', '/admin/collections/news'], ['pages', '/admin/collections/pages'], ['partners', '/admin/collections/partners']] },
    { key: 'media', links: [['media', '/admin/collections/media']] },
    isAdmin && { key: 'admin', links: [['siteSettings', '/admin/globals/site-settings'], ['volunteerSettings', '/admin/globals/volunteer-settings'], ['donation', '/admin/globals/donation-settings'], ['users', '/admin/collections/users'], ['audit', '/admin/collections/audit-logs'], ['privateFiles', '/admin/collections/private-files']] },
  ].filter(Boolean) as { key: string; links: [string, string][] }[]

  const u = user as { name?: string | null; email?: string | null } | undefined
  const userName = u?.name?.trim() || (u?.email ? String(u.email).split('@')[0] : '')

  const overview = (
    <div className="ajf-stack">
      {nextUp ? (
        <section className="ajf-next" aria-labelledby="ajf-next-title">
          <p className="ajf-next__eyebrow" id="ajf-next-title">{t.next}</p>
          <p className="ajf-next__what"><span aria-hidden="true">{nextUp.icon}</span>{nextUp.next(nextUp.value)}</p>
          <TabLink tab={nextUp.tab} className="ajf-btn ajf-btn--primary ajf-btn--lg">{t.start}</TabLink>
        </section>
      ) : (
        <section className="ajf-next is-clear" aria-labelledby="ajf-next-title">
          <p className="ajf-next__eyebrow" id="ajf-next-title">{t.next}</p>
          <p className="ajf-next__what"><span aria-hidden="true">✓</span>{t.allClear}</p>
          <p className="ajf-next__hint">{t.allClearHint}</p>
          <div className="ajf-actions">
            {missions && <a className="ajf-btn ajf-btn--primary" href="/admin/collections/opportunities/create">＋ {t.newOpp}</a>}
            {content && <a className="ajf-btn" href="/admin/collections/news/create">＋ {t.newNews}</a>}
          </div>
        </section>
      )}

      {people && Boolean(todayEvents) && <QuickScan lang={lang} />}

      <section aria-labelledby="ajf-areas">
        <h2 id="ajf-areas" className="ajf-h2">{t.areasTitle}</h2>
        <ul className="ajf-areas">
          {areas.map((x) => {
            const [what, some, none] = t.areas[x.key]!
            const inner = (
              <>
                <span className="ajf-area__icon" aria-hidden="true">{x.icon}</span>
                <strong>{x.key === 'scan' ? t.scanTab : t.tabs[x.key as keyof typeof t.tabs]}</strong>
                <span className="ajf-area__what">{what}</span>
                <span className={`ajf-area__state ${x.todo && x.n ? 'is-todo' : ''}`}>{x.n && some ? <>{x.todo && <i aria-hidden="true">●</i>} {some(x.n)}</> : none}</span>
              </>
            )
            return <li key={x.key}>{x.key === 'scan' ? <a className="ajf-area" href="/admin/scan">{inner}</a> : <TabLink tab={x.key} className="ajf-area">{inner}</TabLink>}</li>
          })}
        </ul>
      </section>

      {people && !todayEvents && <QuickScan lang={lang} />}

      {figures.length > 0 && (
        <section aria-labelledby="ajf-figures">
          <SectionHead title={t.figures} />
          <ul className="ajf-figures" id="ajf-figures">
            {figures.map((f) => <li key={f.label}><span className="ajf-figures__n">{f.value === null ? '—' : fmt.format(f.value)}</span><span>{f.label}</span></li>)}
          </ul>
        </section>
      )}

      <details className="ajf-more">
        <summary>{t.everything}</summary>
        <div className="ajf-groups">
          {sections.map((g) => (
            <div key={g.key} className="ajf-group">
              <h3>{t.groups[g.key]}</h3>
              <ul>{g.links.map(([k, href]) => <li key={href}><a href={href}>{t.links[k]}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </details>

      {activity.length > 0 && (
        <details className="ajf-more">
          <summary>{t.activity}</summary>
          <ul className="ajf-activity">
            {activity.map((a) => (
              <li key={a.id}><span>{t.acts[a.action] ?? a.action}</span><small>{a.actorEmail ?? (a.actorType === 'volunteer' ? (lang === 'ar' ? 'صاحب الحساب' : 'titulaire du compte') : a.actorType === 'system' ? (lang === 'ar' ? 'تلقائي' : 'automatique') : '')}</small><time dateTime={a.createdAt}>{dateTime.format(new Date(a.createdAt))}</time></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )

  /* ---------- volunteer applications ---------- */
  const appStatus = (s: string) => <Status tone={s === 'accepted' ? 'ok' : s === 'rejected' || s === 'withdrawn' ? 'no' : s === 'submitted' ? 'new' : 'wait'}>{t.app.status[s] ?? s}</Status>
  const appUrl = (id: number) => `/api/applications/${id}`
  const volunteersTab = (
    <div className="ajf-stack">
      <Help more={t.app.more} moreLabel={t.app.moreLabel}>{t.app.help}</Help>
      <PeopleFigures items={[{ n: fmt.format(volunteers ?? 0), label: t.s.volunteers }, { n: fmt.format(pendingApps.length), label: t.s.waiting }, { n: fmt.format(hours ?? 0), label: t.s.hours }]} />
      <section>
        <SectionHead title={t.app.pending} count={pendingApps.length} action={<a className="ajf-link" href="/admin/collections/applications">{t.seeAll}</a>} />
        <DataList
          caption={t.app.pending}
          columns={[{ key: 'v', label: t.app.cols.volunteer }, { key: 'sent', label: t.app.cols.sent }, { key: 'status', label: t.app.cols.status }]}
          empty={<p>{t.app.empty}</p>}
          rows={pendingApps.map((a) => ({
            id: a.id, title: a.volunteerName || '—', sub: oppTitle(a),
            cells: { sent: day(a.createdAt), status: appStatus(a.status) },
            actions: (
              <>
                <ActionButton lang={lang} tone="primary" icon="✓" label={t.app.accept} request={{ url: appUrl(a.id), body: { status: 'accepted' } }} success={t.app.accepted} confirm={{ title: t.app.acceptQ, message: t.app.acceptMsg, confirm: t.app.accept }} />
                <ActionButton lang={lang} icon="⏳" label={t.app.wait} request={{ url: appUrl(a.id), body: { status: 'waitlisted' } }} success={t.app.waited} confirm={{ title: t.app.waitQ, message: t.app.waitMsg, confirm: t.app.wait }} />
                <ActionButton lang={lang} tone="danger" icon="✕" label={t.app.reject} request={{ url: appUrl(a.id), body: { status: 'rejected' } }} success={t.app.rejected} confirm={{ title: t.app.rejectQ, message: t.app.rejectMsg, confirm: t.app.reject, danger: true }} />
                <a className="ajf-btn ajf-btn--quiet" href={`/admin/collections/applications/${a.id}`}>✎ {t.edit}</a>
              </>
            ),
          }))}
        />
      </section>
      <section>
        <SectionHead title={t.app.decided} />
        <DataList
          caption={t.app.decided}
          columns={[{ key: 'v', label: t.app.cols.volunteer }, { key: 'when', label: t.app.cols.sent }, { key: 'status', label: t.app.cols.status }]}
          empty={<p>{t.app.emptyDecided}</p>}
          rows={decidedApps.map((a) => ({
            id: a.id, title: a.volunteerName || '—', sub: oppTitle(a),
            cells: { when: day(a.createdAt), status: appStatus(a.status) },
            actions: (
              <>
                <ActionButton lang={lang} icon="↺" label={t.app.back} request={{ url: appUrl(a.id), body: { status: 'reviewing' } }} success={t.app.backDone} />
                <a className="ajf-btn ajf-btn--quiet" href={`/admin/collections/applications/${a.id}`}>✎ {t.edit}</a>
              </>
            ),
          }))}
        />
      </section>
      <section>
        <SectionHead title={t.vol.list} count={volunteers} action={<a className="ajf-link" href="/admin/volunteers">{t.vol.all}</a>} />
        <VolunteerList lang={lang} people={latestVolunteers} counts={volunteerCounts} caption={t.vol.list} />
      </section>
    </div>
  )

  /* ---------- members (membership form + fee + approval) ---------- */
  const membersTab = (
    <div className="ajf-stack">
      <Help more={t.mem.more} moreLabel={t.mem.moreLabel}>{t.mem.help}</Help>
      <PeopleFigures items={[{ n: fmt.format(members ?? 0), label: t.s.members }, { n: fmt.format(paidMembers), label: t.s.paid(year) }, { n: fmt.format(pendingMembers.length), label: t.s.requests }]} />
      <section>
        <SectionHead title={t.mem.pending} count={pendingMembers.length} />
        <MembershipRequests lang={lang} people={pendingMembers} caption={t.mem.pending} />
      </section>
      {editRequests.length > 0 && (
        <section>
          <SectionHead title={t.mem.edits} count={editRequests.length} />
          <EditRequests lang={lang} people={editRequests} caption={t.mem.edits} />
        </section>
      )}
      <section>
        <SectionHead title={t.mem.list} count={members} action={<a className="ajf-link" href="/admin/membership?tab=member">{t.mem.all}</a>} />
        <MemberList lang={lang} people={latestMembers} both={new Set(both)} caption={t.mem.list} />
      </section>
    </div>
  )

  /* ---------- opportunities ---------- */
  const opportunitiesTab = (
    <div className="ajf-stack">
      <Help more={t.opp.more} moreLabel={t.opp.moreLabel}>{t.opp.help}</Help>
      {rules && (
        <section className={`ajf-switch ${rules.applicationsOpen ? 'is-on' : 'is-off'}`} aria-labelledby="ajf-global">
          <div>
            <h2 id="ajf-global">{t.opp.global}</h2>
            <p><Status tone={rules.applicationsOpen ? 'ok' : 'no'}>{rules.applicationsOpen ? t.opp.openNow : t.opp.closedNow}</Status> {rules.applicationsOpen ? t.opp.globalOn : t.opp.globalOff}</p>
          </div>
          {rules.applicationsOpen
            ? <ActionButton lang={lang} tone="danger" icon="🔒" label={t.opp.globalClose} request={{ url: '/api/globals/volunteer-settings', method: 'POST', body: { applicationsOpen: false } }} success={t.opp.globalClosed} confirm={{ title: t.opp.globalCloseQ, message: t.opp.globalCloseMsg, confirm: t.opp.globalClose, danger: true }} />
            : <ActionButton lang={lang} tone="primary" icon="🔓" label={t.opp.globalOpen} request={{ url: '/api/globals/volunteer-settings', method: 'POST', body: { applicationsOpen: true } }} success={t.opp.globalOpened} />}
        </section>
      )}
      <section>
        <SectionHead title={t.opp.list} count={opps.length} action={<a className="ajf-btn ajf-btn--primary" href="/admin/collections/opportunities/create">＋ {t.newOpp}</a>} />
        <DataList
          caption={t.opp.list}
          columns={[{ key: 't', label: t.opp.cols.title }, { key: 'reg', label: t.opp.cols.reg }, { key: 'site', label: t.opp.cols.site }, { key: 'places', label: t.opp.cols.places }]}
          empty={<p>{t.opp.empty}</p>}
          rows={opps.map((o) => ({
            id: o.id, title: o.title || '—', sub: dateTime.format(new Date(o.startsAt)),
            cells: {
              reg: o.state === 'open' ? <Status tone="ok">{t.opp.openNow}</Status> : <Status tone="no">{t.opp.closedNow}</Status>,
              site: o.published ? <Status tone="info">{t.opp.shown}</Status> : <Status tone="off">{t.opp.hidden}</Status>,
              places: <bdi dir="ltr">{fmt.format(accepted[o.id] ?? 0)} / {fmt.format(o.capacity ?? 0)}</bdi>,
            },
            actions: (
              <>
                {o.state === 'open'
                  ? <ActionButton lang={lang} icon="🔒" label={t.opp.close} request={{ url: `/api/opportunities/${o.id}`, body: { state: 'closed' } }} success={t.opp.closed} confirm={{ title: t.opp.closeQ, message: t.opp.closeMsg, confirm: t.opp.close }} />
                  : <ActionButton lang={lang} tone="primary" icon="🔓" label={t.opp.reopen} request={{ url: `/api/opportunities/${o.id}`, body: { state: 'open' } }} success={t.opp.reopened} />}
                <a className="ajf-btn ajf-btn--quiet" href={`/admin/collections/opportunities/${o.id}`}>✎ {t.edit}</a>
              </>
            ),
          }))}
        />
      </section>
    </div>
  )

  /* ---------- content ---------- */
  const contentTab = (
    <div className="ajf-stack">
      <Help more={t.con.more} moreLabel={t.con.moreLabel}>{t.con.help}</Help>
      <div className="ajf-actions ajf-actions--start">
        <a className="ajf-btn ajf-btn--primary" href="/admin/collections/projects/create">＋ {t.newProject}</a>
        <a className="ajf-btn" href="/admin/collections/news/create">＋ {t.newNews}</a>
      </div>
      <section>
        <SectionHead title={t.con.drafts} count={drafts.length} />
        <DataList
          caption={t.con.drafts}
          columns={[{ key: 't', label: t.con.cols.title }, { key: 'type', label: t.con.cols.type }, { key: 'changed', label: t.con.cols.changed }]}
          empty={<p>{t.con.empty}</p>}
          rows={drafts.map((d) => ({
            id: `${d.collection}-${d.id}`, title: d.title,
            cells: { type: t.con.types[d.collection], changed: day(d.updatedAt) },
            actions: (
              <>
                <ActionButton lang={lang} tone="primary" icon="↑" label={t.con.publish} request={{ url: `/api/${d.collection}/${d.id}`, body: { published: true } }} success={t.con.published} confirm={{ title: t.con.publishQ, message: t.con.publishMsg, confirm: t.con.publish }} />
                <a className="ajf-btn ajf-btn--quiet" href={`/admin/collections/${d.collection}/${d.id}`}>✎ {t.edit}</a>
              </>
            ),
          }))}
        />
      </section>
      <section>
        <SectionHead title={t.con.lists} />
        <ul className="ajf-linklist">
          {(['projects', 'news', 'pages', 'partners', 'media'] as const).map((k) => <li key={k}><a href={`/admin/collections/${k}`}>{t.links[k]}</a></li>)}
        </ul>
      </section>
    </div>
  )

  /* ---------- settings (administrators only) ---------- */
  const settingsTab = (
    <div className="ajf-stack">
      <Help>{t.set.help}</Help>
      {bank && <BankStatus empty={bank} lang={lang} link />}
      <ul className="ajf-settings">
        {([['site', '/admin/globals/site-settings'], ['volunteer', '/admin/globals/volunteer-settings'], ['donation', '/admin/globals/donation-settings'], ['users', '/admin/collections/users'], ['audit', '/admin/collections/audit-logs'], ['files', '/admin/collections/private-files']] as const).map(([k, href]) => (
          <li key={k}>
            <div><h3>{t.set.items[k]![0]}</h3><p>{t.set.items[k]![1]}</p></div>
            <a className="ajf-btn" href={href}>{t.open}</a>
          </li>
        ))}
      </ul>
    </div>
  )

  const tabs: DashTab[] = [
    { id: 'overview', label: t.tabs.overview, icon: '⌂', content: overview },
    ...(people ? [{ id: 'volunteers', label: t.tabs.volunteers, icon: '✋', badge: pendingApps.length, content: volunteersTab }] : []),
    ...(people ? [{ id: 'members', label: t.tabs.members, icon: '🪪', badge: pendingMembers.length + editRequests.length, content: membersTab }] : []),
    ...(missions ? [{ id: 'opportunities', label: t.tabs.opportunities, icon: '📅', content: opportunitiesTab }] : []),
    ...(content ? [{ id: 'content', label: t.tabs.content, icon: '📰', badge: drafts.length, content: contentTab }] : []),
    ...(isAdmin ? [{ id: 'settings', label: t.tabs.settings, icon: '⚙', content: settingsTab }] : []),
  ]

  return (
    <Gutter>
      <div className="ajf-dash" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <header className="ajf-dash__head">
          <div>
            <p className="ajf-dash__date">{today}</p>
            <h1>{t.hello}{userName ? `${lang === 'ar' ? '، ' : ', '}${userName}` : ''}</h1>
            {role && <p className="ajf-dash__role"><span className="ajf-badge is-info">{t.roles[role]}</span> {t.roleCan[role]}</p>}
          </div>
          <a className="ajf-btn ajf-btn--quiet" href={`/${lang}`} target="_blank" rel="noopener noreferrer">↗ {t.site}</a>
        </header>
        {partial && <p className="ajf-partfail" role="status">{t.partial}</p>}
        <DashTabs label={t.tabsLabel} tabs={tabs} lang={lang} />
        <FeedbackHost lang={lang} />
      </div>
    </Gutter>
  )
}
