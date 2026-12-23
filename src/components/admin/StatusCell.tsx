'use client'
import { useTranslation } from '@payloadcms/ui'

const labels: Record<string, [string, string, string]> = {
  submitted: ['جديد', 'Nouvelle', 'is-new'],
  reviewing: ['قيد المراجعة', 'En examen', 'is-warn'],
  accepted: ['مقبول', 'Acceptée', 'is-on'],
  waitlisted: ['انتظار', 'Attente', 'is-warn'],
  rejected: ['غير مقبول', 'Non retenue', 'is-off'],
  withdrawn: ['ملغى', 'Retirée', 'is-off'],
}

/** Application status as a coloured badge in the review list. */
export function StatusCell({ cellData }: { cellData?: unknown }) {
  const { i18n } = useTranslation()
  const [ar, fr, tone] = labels[String(cellData)] ?? [String(cellData ?? '—'), String(cellData ?? '—'), 'is-off']
  return <span className={`ajf-status ${tone}`}>{i18n.language === 'fr' ? fr : ar}</span>
}
