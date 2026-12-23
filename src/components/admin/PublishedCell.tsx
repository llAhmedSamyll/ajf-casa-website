'use client'
import { useTranslation } from '@payloadcms/ui'

/** List column for "published": منشور / غير منشور instead of the generic صحيح / كاذب. */
export function PublishedCell({ cellData }: { cellData?: unknown }) {
  const { i18n } = useTranslation()
  const fr = i18n.language === 'fr'
  const on = cellData === true
  return <span className={`ajf-status ${on ? 'is-on' : 'is-off'}`}>{on ? (fr ? 'Publié' : 'منشور') : fr ? 'Non publié' : 'غير منشور'}</span>
}
