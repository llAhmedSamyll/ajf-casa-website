'use client'
import { useTranslation } from '@payloadcms/ui'

const labels: Record<string, [string, string, string]> = {
  submitted: ['جديد', 'Nouvelle', 'is-new'],
  reviewing: ['قيد المراجعة', 'En examen', 'is-warn'],
  accepted: ['مقبول', 'Acceptée', 'is-on'],
  waitlisted: ['انتظار', 'Attente', 'is-warn'],
  rejected: ['غير مقبول', 'Non retenue', 'is-off'],
  withdrawn: ['ملغى', 'Retirée', 'is-off'],
  // membership status ("applicant" = never asked to join: a volunteer only)
  applicant: ['متطوع', 'Bénévole', 'is-new'],
  pending: ['متطوع · طلب انخراط', 'Bénévole · adhésion demandée', 'is-warn'],
  member: ['عضو منخرط', 'Membre adhérent', 'is-on'],
  former: ['عضو سابق', 'Ancien membre', 'is-off'],
  locked: ['مقفلة', 'Verrouillé', 'is-off'],
  requested: ['طلب تعديل', 'Demande de modif.', 'is-new'],
  approved: ['تعديل مسموح', 'Modif. autorisée', 'is-warn'],
}

/** Application status as a coloured badge in the review list. */
export function StatusCell({ cellData, field }: { cellData?: unknown; field?: { name?: string } }) {
  const { i18n } = useTranslation()
  // "rejected" means two different things: an application not retained, or a membership form to correct.
  if (field?.name === 'memberStatus' && cellData === 'rejected') return <span className="ajf-status is-warn">{i18n.language === 'fr' ? 'Bénévole · formulaire à corriger' : 'متطوع · استمارة للتصحيح'}</span>
  const [ar, fr, tone] = labels[String(cellData)] ?? [String(cellData ?? '—'), String(cellData ?? '—'), 'is-off']
  return <span className={`ajf-status ${tone}`}>{i18n.language === 'fr' ? fr : ar}</span>
}
