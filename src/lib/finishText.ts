/** Words of the "finish the activity and credit the hours" button, shared by the dashboard, the mission's page and the scanner. */
export const finishText = {
  ar: {
    title: 'الحضور والساعات', finish: 'إنهاء النشاط واحتساب الساعات', ask: 'إنهاء النشاط واحتساب الساعات؟',
    message: ({ present, accepted, hours }: { present: number; accepted: number; hours: number }) => present
      ? `الحاضرون: ${present} من ${accepted} مقبولين. تُحتسب لكل حاضر ${hours} ساعة وتصدر شهادته. من لم يُمسح رمزه لا تُحتسب له ساعات، ولا يمكن مسحه بعد الإنهاء.`
      : 'لم يُسجَّل حضور أحد بعد: لن تُحتسب ساعات ولن تصدر شهادات. امسح رموز الحاضرين أولًا إن كان هناك من شارك.',
    early: 'انتبه: موعد نهاية النشاط لم يحن بعد.',
    done: 'انتهى النشاط واحتُسبت الساعات للحاضرين.', nobody: 'انتهى النشاط. لم يُسجَّل حضور، فلم تُحتسب ساعات.',
    present: 'حاضرون', accepted: 'مقبولون', finished: 'منتهٍ، والساعات محتسبة.', notYet: 'يظهر الزر عند بداية النشاط.', later: 'يظهر بعد حفظ النشاط.', dirty: 'احفظ تغييراتك أولًا.', loading: 'جارٍ التحميل…', error: 'تعذّر تحميل الحضور. أعد فتح الصفحة.',
  },
  fr: {
    title: 'Présence et heures', finish: 'Terminer et créditer les heures', ask: 'Terminer la mission et créditer les heures ?',
    message: ({ present, accepted, hours }: { present: number; accepted: number; hours: number }) => present
      ? `Présents : ${present} sur ${accepted} acceptés. Chaque présent reçoit ${hours} h et son certificat. Qui n’a pas été scanné ne reçoit rien et ne pourra plus l’être.`
      : 'Aucune présence enregistrée : ni heures ni certificats. Si des bénévoles ont participé, scannez d’abord leurs codes.',
    early: 'Attention : l’heure de fin n’est pas encore passée.',
    done: 'Mission terminée, heures créditées aux présents.', nobody: 'Mission terminée. Aucune présence, donc aucune heure créditée.',
    present: 'présents', accepted: 'acceptés', finished: 'Terminée, heures créditées.', notYet: 'Le bouton apparaît au début de la mission.', later: 'Disponible après l’enregistrement.', dirty: 'Enregistrez d’abord vos modifications.', loading: 'Chargement…', error: 'Présences non chargées. Rouvrez la page.',
  },
}
