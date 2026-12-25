'use client'
import { useDocumentInfo, useFormFields, useTranslation } from '@payloadcms/ui'

import { hasMembershipFile, isApprovedMember, membershipNumber } from '../../lib/volunteerProfile.ts'
import { Fa } from '../Fa.tsx'
import { ViewFileLink } from '../FileViewer.tsx'
import { HelpTip } from '../HelpTip.tsx'
import { ActionButton, FeedbackHost } from './DashboardUI.tsx'
import { Status } from './DashList.tsx'

const T = {
  ar: {
    volunteer: 'متطوع', member: 'عضو منخرط', applying: 'متطوع · طلب انخراط قيد المعالجة', former: 'متطوع · عضو منخرط سابق',
    volunteerText: 'حساب متطوع بسيط: لا استمارة انخراط، لا واجب، ولا بطاقة عضوية.', memberText: 'له بطاقة عضوية وملف عضو. تطوعه (الطلبات والساعات) مستقل عن انخراطه.', applyingText: 'يمكنه التطوع الآن. الانخراط يحتاج إلى 100 درهم وموافقتك من صفحة «المنخرطون».', formerText: 'لم تعد له بطاقة عضوية. يمكنه التطوع كالمعتاد.',
    form: 'الاستمارة الرسمية (عرض / PDF)', file: 'ملف العضو (صور ووثائق)', requestFile: 'ملف طلب الانخراط', apps: 'طلبات تطوعه', volunteers: 'كل المتطوعين', members: 'كل المنخرطين', review: 'مراجعة طلب الانخراط',
    emailNo: 'البريد غير مؤكد', confirmEmail: 'تأكيد البريد يدويًا', confirmQ: 'هل تحققت من أن هذا البريد لصاحب الحساب؟', confirmMsg: 'استعمله فقط إن تحققت منه بنفسك (بالهاتف أو بالمقر). يُسجَّل في سجل العمليات.', done: 'أُكّد البريد.',
  },
  fr: {
    volunteer: 'Bénévole', member: 'Membre adhérent', applying: 'Bénévole · demande d’adhésion en cours', former: 'Bénévole · ancien membre adhérent',
    volunteerText: 'Compte bénévole simple : ni formulaire d’adhésion, ni cotisation, ni carte de membre.', memberText: 'Il a une carte et un dossier de membre. Son bénévolat (candidatures, heures) est indépendant de son adhésion.', applyingText: 'La personne peut déjà être bénévole. L’adhésion demande 100 MAD et votre validation, depuis la page « Membres ».', formerText: 'Plus de carte de membre. La personne peut être bénévole normalement.',
    form: 'Formulaire officiel (voir / PDF)', file: 'Dossier du membre (photos, pièces)', requestFile: 'Dossier de demande', apps: 'Ses candidatures', volunteers: 'Tous les bénévoles', members: 'Tous les membres', review: 'Examiner la demande d’adhésion',
    emailNo: 'E-mail non confirmé', confirmEmail: 'Confirmer l’e-mail à la main', confirmQ: 'Avez-vous vérifié que cet e-mail est bien le sien ?', confirmMsg: 'À utiliser seulement si vous l’avez vérifié vous-même (téléphone ou siège). C’est noté dans le journal.', done: 'E-mail confirmé.',
  },
}

/** Top of a person's record: who they are in plain words, and only the shortcuts that match. */
export function PersonBanner() {
  const { id } = useDocumentInfo()
  const { i18n } = useTranslation()
  const lang = i18n.language === 'fr' ? 'fr' : 'ar'
  const t = T[lang]
  const status = useFormFields(([fields]) => fields?.memberStatus?.value)
  const verified = useFormFields(([fields]) => fields?.emailVerifiedAt?.value)
  if (!id) return null
  const member = isApprovedMember(status), file = hasMembershipFile(status), former = status === 'former'
  return (
    <div className={`ajf-person ${member ? 'is-member' : 'is-volunteer'}`}>
      <p><strong>{member ? t.member : former ? t.former : file ? t.applying : t.volunteer}{member && <> · <bdi dir="ltr">{membershipNumber(id)}</bdi></>} {!verified && <Status tone="wait">{t.emailNo}</Status>} <HelpTip label={lang === 'fr' ? 'Explication' : 'شرح'}>{member ? t.memberText : former ? t.formerText : file ? t.applyingText : t.volunteerText}</HelpTip></strong></p>
      <div className="ajf-actions">
        {file && !member && !former && <a className="ajf-btn ajf-btn--primary" href="/admin/membership?tab=pending">{t.review}</a>}
        {file && <ViewFileLink className="ajf-btn" url={`/member/${id}`} name={member ? t.file : t.requestFile} kind="page" printable><Fa name="folder" size={15} /> {member ? t.file : t.requestFile}</ViewFileLink>}
        {file && <ViewFileLink className="ajf-btn" url={`/member/${id}/form`} name={t.form} kind="page" printable><Fa name="print" size={15} /> {t.form}</ViewFileLink>}
        <a className="ajf-btn" href={`/admin/collections/applications?where[or][0][and][0][volunteer][equals]=${id}`}><Fa name="hand" size={15} /> {t.apps}</a>
        {!verified && <ActionButton lang={lang} icon="mailCheck" label={t.confirmEmail} request={{ url: `/api/volunteers/${id}/confirm-email`, method: 'POST', body: {} }} success={t.done} confirm={{ title: t.confirmQ, message: t.confirmMsg, confirm: t.confirmEmail }} />}
        <a className="ajf-btn ajf-btn--quiet" href={member ? '/admin/membership?tab=member' : '/admin/volunteers'}>{member ? t.members : t.volunteers}</a>
      </div>
      <FeedbackHost lang={lang} />
    </div>
  )
}
