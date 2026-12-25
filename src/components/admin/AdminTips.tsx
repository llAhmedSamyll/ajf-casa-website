'use client'
import { getTranslation } from '@payloadcms/translations'
import { useTranslation } from '@payloadcms/ui'

import { HelpTip } from '../HelpTip.tsx'

type Text = string | Record<string, string> | undefined | false

function useText(value: unknown) {
  const { i18n } = useTranslation()
  const fr = i18n.language === 'fr'
  const text = value && typeof value !== 'function' ? getTranslation(value as never, i18n as never) : ''
  return { text: typeof text === 'string' ? text : '', label: fr ? 'Explication' : 'شرح' }
}

/** The explanation of one field, folded into a "?" at the end of its label (set for every field in lib/adminUi.ts). */
export function FieldTip({ field }: { field?: { type?: string; admin?: { description?: Text } } }) {
  const { text, label } = useText(field?.admin?.description)
  return text ? <HelpTip className={`ajf-ftip is-${field?.type ?? 'text'}`} label={label}>{text}</HelpTip> : null
}

/** The explanation of a whole list or record type, beside its title. */
export function ViewTip({ description }: { description?: Text }) {
  const { text, label } = useText(description)
  return text ? <span className="custom-view-description ajf-vtip"><HelpTip label={label}>{text}</HelpTip></span> : null
}

/** The explanation of a tab inside a record. */
export function TabTip({ text: value }: { text?: Text }) {
  const { text, label } = useText(value)
  return text ? <div className="ajf-tabtip"><HelpTip label={label}>{text}</HelpTip></div> : null
}
