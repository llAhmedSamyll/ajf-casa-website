'use client'
import { getTranslation } from '@payloadcms/translations'
import { useTranslation } from '@payloadcms/ui'
import { useCallback, useState } from 'react'

import { auditAction, auditCollection, auditSummary } from '../../lib/auditLabels.ts'
import { moroccoDate } from '../../lib/moroccoTime.ts'
import { Fa } from '../Fa.tsx'

type CellProps = {
  cellData?: unknown; link?: boolean; linkURL?: string; collectionSlug?: string
  field?: { name?: string; type?: string; options?: ({ label?: unknown; value: string } | string)[]; admin?: { date?: { pickerAppearance?: string } } }
  rowData?: Record<string, unknown> & { id?: string | number }
}
const useLang = () => { const { i18n } = useTranslation(); return { lang: i18n.language === 'fr' ? ('fr' as const) : ('ar' as const), i18n } }
const NONE = { ar: 'غير محدد', fr: 'Non précisé' }

/** The first column opens the record. */
function Linked({ link, linkURL, collectionSlug, rowData, children }: CellProps & { children: React.ReactNode }) {
  if (!link || rowData?.id === undefined) return <>{children}</>
  return <a href={linkURL || `/admin/collections/${collectionSlug}/${rowData.id}`}>{children}</a>
}

/** Every date column: Moroccan time, and words instead of an empty cell. */
export function DateCell(props: CellProps) {
  const { lang } = useLang()
  const { cellData, field } = props
  if (!cellData) return <span className="ajf-none">{field?.name === 'date' ? NONE[lang] : '—'}</span>
  const time = field?.admin?.date?.pickerAppearance === 'dayAndTime' || field?.name === 'createdAt' || field?.name === 'updatedAt'
  return <Linked {...props}><time dateTime={String(cellData)} className="ajf-when">{moroccoDate(lang, cellData, time)}</time></Linked>
}

/** A choice column: its label, or "not set" when nobody chose yet. */
export function ChoiceCell({ cellData, field }: CellProps) {
  const { lang, i18n } = useLang()
  if (!cellData) return <span className="ajf-none">{NONE[lang]}</span>
  const o = field?.options?.find((x) => (typeof x === 'string' ? x : x.value) === cellData)
  return <>{o && typeof o !== 'string' && o.label ? getTranslation(o.label as never, i18n as never) : String(cellData)}</>
}

/** Description of a photo for blind visitors and search engines: says so when it is missing. */
export function AltCell({ cellData }: CellProps) {
  const { lang } = useLang()
  const text = typeof cellData === 'string' ? cellData.trim() : ''
  return text ? <>{text}</> : <span className="ajf-status is-warn">{lang === 'fr' ? 'Description manquante' : 'الوصف ناقص'}</span>
}

/** File name with its thumbnail: a neutral tile while it loads or when the file has no picture. */
export function FileCell(props: CellProps) {
  const { rowData, cellData } = props
  const [broken, setBroken] = useState(false)
  // The picture may already have failed before this code runs: look once at the start too.
  const look = useCallback((img: HTMLImageElement | null) => { if (img?.complete && !img.naturalWidth) setBroken(true) }, [])
  const src = typeof rowData?.thumbnailURL === 'string' && rowData.thumbnailURL ? rowData.thumbnailURL : String(rowData?.mimeType ?? '').startsWith('image/') && typeof rowData?.url === 'string' ? rowData.url : null
  return (
    <Linked {...props} link>
      <span className="ajf-file">
        <span className="ajf-file__pic"><Fa name={String(rowData?.mimeType ?? '').startsWith('image/') ? 'images' : 'file'} size={16} />{src && !broken && <img ref={look} src={src} alt="" loading="lazy" decoding="async" width={44} height={44} onError={() => setBroken(true)} />}</span>
        <bdi dir="ltr">{String(cellData ?? '')}</bdi>
      </span>
    </Linked>
  )
}

/** Operations log: plain words instead of stored codes. */
export function AuditCell(props: CellProps) {
  const { lang } = useLang()
  const { cellData, field, rowData } = props
  if (field?.name === 'action') return <Linked {...props}>{auditAction(cellData, lang)}</Linked>
  if (field?.name === 'targetCollection') return <>{auditCollection(cellData, lang)}{rowData?.targetId ? <> <bdi dir="ltr">#{String(rowData.targetId)}</bdi></> : null}</>
  if (field?.name === 'actorEmail') {
    const who = rowData?.actorType === 'volunteer' ? (lang === 'fr' ? 'Titulaire du compte' : 'صاحب الحساب') : rowData?.actorType === 'system' ? (lang === 'fr' ? 'Automatique' : 'تلقائي') : null
    return cellData ? <bdi dir="ltr" className="ajf-wrap">{String(cellData)}</bdi> : <>{who ?? '—'}</>
  }
  return <span className="ajf-wrap">{auditSummary(cellData, lang)}</span>
}
