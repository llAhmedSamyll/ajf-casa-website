'use client'
import { useDocumentInfo, useFormFields, useTranslation } from '@payloadcms/ui'

import { hasMembershipFile, isApprovedMember } from '../../lib/volunteerProfile.ts'
import { ViewFileLink } from '../FileViewer.tsx'

const T = {
  ar: {
    volunteer: 'متطوع', member: 'عضو منخرط', applying: 'متطوع · طلب انخراط قيد المعالجة', former: 'متطوع · عضو منخرط سابق',
    volunteerText: 'حساب متطوع بسيط: لا استمارة انخراط، لا واجب، ولا بطاقة عضوية.', memberText: 'له بطاقة عضوية وملف عضو. تطوعه (الطلبات والساعات) مستقل عن انخراطه.', applyingText: 'يمكنه التطوع الآن. الانخراط يحتاج إلى 100 درهم وموافقتك من صفحة «المنخرطون».', formerText: 'لم تعد له بطاقة عضوية. يمكنه التطوع كالمعتاد.',
    form: 'الاستمارة الرسمية (عرض / PDF)', file: 'ملف العضو (صور ووثائق)', requestFile: 'ملف طلب الانخراط', apps: 'طلبات تطوعه', volunteers: 'كل المتطوعين', members: 'كل المنخرطين', review: 'مراجعة طلب الانخراط',
  },
  fr: {
    volunteer: 'Bénévole', member: 'Membre adhérent', applying: 'Bénévole · demande d’adhésion en cours', former: 'Bénévole · ancien membre adhérent',
    volunteerText: 'Compte bénévole simple : ni formulaire d’adhésion, ni cotisation, ni carte de membre.', memberText: 'Il a une carte et un dossier de membre. Son bénévolat (candidatures, heures) est indépendant de son adhésion.', applyingText: 'La personne peut déjà être bénévole. L’adhésion demande 100 MAD et votre validation, depuis la page « Membres ».', formerText: 'Plus de carte de membre. La personne peut être bénévole normalement.',
    form: 'Formulaire officiel (voir / PDF)', file: 'Dossier du membre (photos, pièces)', requestFile: 'Dossier de demande', apps: 'Ses candidatures', volunteers: 'Tous les bénévoles', members: 'Tous les membres', review: 'Examiner la demande d’adhésion',
  },
}

/** Top of a person's record: who they are in plain words, and only the shortcuts that match. */
export function PersonBanner() {
  const { id } = useDocumentInfo()
  const { i18n } = useTranslation()
  const t = T[i18n.language === 'fr' ? 'fr' : 'ar']
  const status = useFormFields(([fields]) => fields?.memberStatus?.value)
  if (!id) return null
  const member = isApprovedMember(status), file = hasMembershipFile(status), former = status === 'former'
  return (
    <div className={`ajf-person ${member ? 'is-member' : 'is-volunteer'}`}>
      <p><strong>{member ? `✓ ${t.member}` : former ? t.former : file ? t.applying : t.volunteer}</strong><span>{member ? t.memberText : former ? t.formerText : file ? t.applyingText : t.volunteerText}</span></p>
      <div className="ajf-actions">
        {file && !member && !former && <a className="ajf-btn ajf-btn--primary" href="/admin/membership?tab=pending">{t.review}</a>}
        {file && <ViewFileLink className="ajf-btn" url={`/member/${id}`} name={member ? t.file : t.requestFile} kind="page" printable>▤ {member ? t.file : t.requestFile}</ViewFileLink>}
        {file && <ViewFileLink className="ajf-btn" url={`/member/${id}/form`} name={t.form} kind="page" printable>⎙ {t.form}</ViewFileLink>}
        <a className="ajf-btn" href={`/admin/collections/applications?where[or][0][and][0][volunteer][equals]=${id}`}>✋ {t.apps}</a>
        <a className="ajf-btn ajf-btn--quiet" href={member ? '/admin/membership?tab=member' : '/admin/volunteers'}>{member ? t.members : t.volunteers}</a>
      </div>
    </div>
  )
}
