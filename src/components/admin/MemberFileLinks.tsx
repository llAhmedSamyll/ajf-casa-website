'use client'
import { useDocumentInfo, useFormFields, useTranslation } from '@payloadcms/ui'

import { hasMembershipFile } from '../../lib/volunteerProfile.ts'

const T = {
  ar: { title: 'ملف الانخراط', none: 'متطوع فقط: لم يرسل استمارة الانخراط، فلا يوجد ملف انخراط ولا رمز عضوية.', form: 'الاستمارة الرسمية', pdf: 'تحميل الاستمارة PDF', open: 'الملف الكامل (صور ووثائق)', note: 'الاستمارة الرسمية مملوءة ببيانات المتطوع على ورقة A4 واحدة. الملف الكامل يضم الصور ووثائق الهوية وهو ما يظهر عند مسح البطاقة.' },
  fr: { title: 'Dossier d’adhésion', none: 'Bénévole uniquement : pas de formulaire d’adhésion envoyé, donc ni dossier ni QR de membre.', form: 'Formulaire officiel', pdf: 'Télécharger le formulaire (PDF)', open: 'Dossier complet (photos, pièces)', note: 'Le formulaire officiel rempli sur une page A4. Le dossier complet (photos, pièces d’identité) est celui qui s’ouvre au scan de la carte.' },
}

/** Sidebar of a volunteer record: the official form replica (view / PDF) and the member file (same page as the member card QR). */
export function MemberFileLinks() {
  const { id } = useDocumentInfo()
  const { i18n } = useTranslation()
  const t = T[i18n.language === 'fr' ? 'fr' : 'ar']
  const memberStatus = useFormFields(([fields]) => fields?.memberStatus?.value)
  if (!id) return null
  // A volunteer who never sent the membership form has no member file (the routes refuse it too).
  if (!hasMembershipFile(memberStatus)) return <div className="ajf-mf-links"><strong>{t.title}</strong><p>{t.none}</p></div>
  return (
    <div className="ajf-mf-links">
      <strong>{t.title}</strong>
      <a className="ajf-btn ajf-btn--primary" href={`/member/${id}/form`} target="_blank" rel="noopener">▤ {t.form} ↗</a>
      <a className="ajf-btn" href={`/member/${id}/form?print=1`} target="_blank" rel="noopener">⤓ {t.pdf}</a>
      <a className="ajf-btn" href={`/member/${id}`} target="_blank" rel="noopener">{t.open} ↗</a>
      <p>{t.note}</p>
    </div>
  )
}

/** List column: one-click access to each volunteer's member file. */
export function MemberFileCell({ rowData }: { rowData?: { id?: number | string; memberStatus?: string | null } }) {
  const { i18n } = useTranslation()
  if (!rowData?.id) return null
  if (!hasMembershipFile(rowData.memberStatus)) return <span aria-hidden="true">—</span>
  return (
    <a className="ajf-mf-cell" href={`/member/${rowData.id}`} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>
      {i18n.language === 'fr' ? 'Dossier' : 'الملف'} ↗
    </a>
  )
}
