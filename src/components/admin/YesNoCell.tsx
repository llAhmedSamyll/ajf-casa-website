'use client'
import { useTranslation } from '@payloadcms/ui'

/** Yes/no columns read "نعم / لا" (Oui / Non) with a colour badge instead of صحيح / كاذب. */
export function YesNoCell({ cellData }: { cellData?: unknown }) {
  const { i18n } = useTranslation()
  const fr = i18n.language === 'fr'
  const on = cellData === true
  return <span className={`ajf-status ${on ? 'is-on' : 'is-off'}`}>{on ? (fr ? 'Oui' : 'نعم') : fr ? 'Non' : 'لا'}</span>
}
