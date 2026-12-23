'use client'
import { useDocumentInfo, useTranslation } from '@payloadcms/ui'

const T = {
  ar: { title: 'ملف الانخراط', form: 'الاستمارة الرسمية', pdf: 'تحميل الاستمارة PDF', open: 'الملف الكامل (صور ووثائق)', note: 'الاستمارة الرسمية مملوءة ببيانات المتطوع على ورقة A4 واحدة. الملف الكامل يضم الصور ووثائق الهوية وهو ما يظهر عند مسح البطاقة.' },
  fr: { title: 'Dossier d’adhésion', form: 'Formulaire officiel', pdf: 'Télécharger le formulaire (PDF)', open: 'Dossier complet (photos, pièces)', note: 'Le formulaire officiel rempli sur une page A4. Le dossier complet (photos, pièces d’identité) est celui qui s’ouvre au scan de la carte.' },
}

/** Sidebar of a volunteer record: the official form replica (view / PDF) and the member file (same page as the member card QR). */
export function MemberFileLinks() {
  const { id } = useDocumentInfo()
  const { i18n } = useTranslation()
  const t = T[i18n.language === 'fr' ? 'fr' : 'ar']
  if (!id) return null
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
export function MemberFileCell({ rowData }: { rowData?: { id?: number | string } }) {
  const { i18n } = useTranslation()
  if (!rowData?.id) return null
  return (
    <a className="ajf-mf-cell" href={`/member/${rowData.id}`} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>
      {i18n.language === 'fr' ? 'Dossier' : 'الملف'} ↗
    </a>
  )
}
