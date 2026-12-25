import type { BeforeListTableServerProps, Field } from 'payload'

import { auditAction, auditCollection, auditSummary } from '../../lib/auditLabels.ts'
import { moroccoDate } from '../../lib/moroccoTime.ts'
import { Fa } from '../Fa.tsx'
import { Status } from './DashList.tsx'

type L = 'ar' | 'fr'
type Doc = Record<string, unknown> & { id: number | string }
type Named = Field & { name: string; label?: unknown; options?: unknown; type: string; relationTo?: unknown }

const t = {
  ar: { edit: 'تعديل', view: 'عرض', sort: 'الترتيب', newest: 'الأحدث أولًا', empty: 'لا شيء هنا بعد.', noMatch: 'لا توجد نتيجة مطابقة.', clear: 'مسح البحث والتصفية', yes: 'نعم', no: 'لا', cards: 'القائمة', unset: 'غير محدد', noAlt: 'الوصف ناقص', holder: 'صاحب الحساب', auto: 'تلقائي' },
  fr: { edit: 'Modifier', view: 'Voir', sort: 'Trier', newest: 'Plus récents d’abord', empty: 'Rien ici pour l’instant.', noMatch: 'Aucun résultat.', clear: 'Effacer la recherche et les filtres', yes: 'Oui', no: 'Non', cards: 'Liste', unset: 'Non précisé', noAlt: 'Description manquante', holder: 'Titulaire du compte', auto: 'Automatique' },
}

const text = (v: unknown, lang: L): string => {
  if (typeof v === 'string') return v
  if (v && typeof v === 'object') { const o = v as Record<string, unknown>; return String(o[lang] ?? o.ar ?? o.fr ?? '') }
  return ''
}

/** Friendlier card titles than the record's technical title. */
const TITLES: Record<string, string> = { applications: 'volunteerName', users: 'name' }
/** Same colours and symbols as the dashboard for the values that are a status. */
const TONES: Record<string, 'new' | 'wait' | 'ok' | 'no' | 'off'> = {
  submitted: 'new', reviewing: 'wait', waitlisted: 'wait', pending: 'wait', requested: 'wait', accepted: 'ok', approved: 'ok', member: 'ok', open: 'ok',
  rejected: 'no', withdrawn: 'no', closed: 'no', suspended: 'no', finished: 'off', former: 'off', applicant: 'new', locked: 'off',
}

/** Flattens rows, collapsibles and tabs so every named field of the collection can be looked up by name. */
function flatten(fields: Field[], out: Map<string, Named> = new Map()): Map<string, Named> {
  for (const f of fields) {
    const anyF = f as unknown as { name?: string; fields?: Field[]; tabs?: { name?: string; fields: Field[] }[]; type: string }
    if (anyF.type === 'tabs') for (const tab of anyF.tabs ?? []) { if (!tab.name) flatten(tab.fields, out) }
    else if ((anyF.type === 'row' || anyF.type === 'collapsible') && anyF.fields) flatten(anyF.fields, out)
    else if (anyF.name) out.set(anyF.name, f as Named)
  }
  return out
}

/**
 * Phone view of every admin list. Payload's table stays on computers; on phones (≤ 860px) the same documents
 * — already searched, filtered, sorted and paginated by Payload's own controls above — are shown as cards
 * with the same visible columns and an Edit button. A small sort menu keeps sorting usable without the table.
 */
export async function ListCards({ data, collectionConfig, listPreferences, i18n, searchParams, payload, user }: BeforeListTableServerProps) {
  const lang: L = i18n?.language === 'fr' ? 'fr' : 'ar'
  const c = t[lang]
  const fields = flatten(collectionConfig.fields as Field[])
  const titleKey = TITLES[collectionConfig.slug] ?? (collectionConfig.admin?.useAsTitle && collectionConfig.admin.useAsTitle !== 'id' ? collectionConfig.admin.useAsTitle : undefined)
  const prefCols = (listPreferences?.columns ?? []) as { accessor: string; active: boolean }[]
  const active = prefCols.length ? prefCols.filter((p) => p.active).map((p) => p.accessor) : (collectionConfig.admin?.defaultColumns ?? [])
  const shown = active.filter((k) => k !== titleKey && k !== 'id' && (fields.has(k) || k === 'createdAt' || k === 'updatedAt')).slice(0, 5)
  const isUpload = Boolean(collectionConfig.upload)
  const label = (k: string) => {
    if (k === 'createdAt') return lang === 'ar' ? 'تاريخ الإنشاء' : 'Créé le'
    if (k === 'updatedAt') return lang === 'ar' ? 'آخر تعديل' : 'Modifié le'
    const f = fields.get(k)
    return text(f?.label, lang) || k
  }
  const docs = (data?.docs ?? []) as Doc[]
  // Related people and records come as numbers here: read their names once, so a card never shows a bare "#64".
  const names = new Map<string, string>()
  await Promise.all(shown.map(async (k) => {
    const f = fields.get(k), to = f?.relationTo
    if (!f || (f.type !== 'relationship' && f.type !== 'upload') || typeof to !== 'string') return
    const ids = [...new Set(docs.map((d) => d[k]).filter((v): v is number => typeof v === 'number'))]
    if (!ids.length) return
    const key = payload.collections[to as 'users']?.config.admin.useAsTitle ?? 'id'
    const found = await payload.find({ collection: to as 'users', where: { id: { in: ids } }, depth: 0, limit: ids.length, overrideAccess: false, user, locale: lang, fallbackLocale: 'ar', select: { [key]: true, ...(to === 'users' ? { name: true } : {}) } as never }).catch(() => null)
    for (const r of (found?.docs ?? []) as unknown as Doc[]) names.set(`${k}:${r.id}`, String((to === 'users' && r.name) || r[key] || `#${r.id}`))
  }))
  const value = (doc: Doc, k: string): string => {
    const v = doc[k]
    if (collectionConfig.slug === 'audit-logs') {
      if (k === 'action') return auditAction(v, lang)
      if (k === 'targetCollection') return `${auditCollection(v, lang)}${doc.targetId ? ` #${doc.targetId}` : ''}`
      if (k === 'summary') return auditSummary(v, lang)
      if (k === 'actorEmail' && !v) return doc.actorType === 'volunteer' ? c.holder : c.auto
    }
    if (v === null || v === undefined || v === '') return k === 'domain' || k === 'date' ? c.unset : k === 'alt' ? c.noAlt : '—'
    const f = fields.get(k)
    if (names.has(`${k}:${v}`)) return names.get(`${k}:${v}`)!
    if (k === 'createdAt' || k === 'updatedAt' || f?.type === 'date') return moroccoDate(lang, v, (collectionConfig.slug === 'audit-logs' && k === 'createdAt') || (f as unknown as { admin?: { date?: { pickerAppearance?: string } } })?.admin?.date?.pickerAppearance === 'dayAndTime')
    if (f?.type === 'checkbox' || typeof v === 'boolean') return v ? c.yes : c.no
    if (f?.type === 'select' || f?.type === 'radio') {
      const opts = (f.options ?? []) as ({ label?: unknown; value: string } | string)[]
      const pick = (val: unknown) => { const o = opts.find((x) => (typeof x === 'string' ? x : x.value) === val); return o ? (typeof o === 'string' ? o : text(o.label, lang) || o.value) : String(val) }
      return Array.isArray(v) ? v.map(pick).join('، ') : pick(v)
    }
    if (typeof v === 'object') {
      if (Array.isArray(v)) return v.length ? String(v.length) : '—'
      const o = v as Record<string, unknown>
      if ('ar' in o || 'fr' in o) return text(o, lang) || '—'
      return String(o.title ?? o.name ?? o.fullName ?? o.filename ?? o.email ?? o.id ?? '—')
    }
    return String(v)
  }

  const cell = (doc: Doc, k: string) => {
    const type = fields.get(k)?.type, v = doc[k]
    if ((type === 'select' || type === 'radio') && typeof v === 'string' && TONES[v] && k !== 'domain') return <Status tone={TONES[v]!}>{value(doc, k)}</Status>
    if (k === 'alt' && !v) return <Status tone="wait">{c.noAlt}</Status>
    if (k === 'published') return <Status tone={v ? 'ok' : 'off'}>{v ? c.yes : c.no}</Status>
    return value(doc, k)
  }

  // Sorting without the table: links that keep the current search, filters and page size.
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(searchParams ?? {})) { if (k === 'sort' || k === 'page') continue; for (const one of Array.isArray(v) ? v : [v]) if (typeof one === 'string') params.append(k, one) }
  const currentSort = typeof searchParams?.sort === 'string' ? searchParams.sort : ''
  const sortable = [titleKey, ...shown].filter((k): k is string => Boolean(k) && (k === 'createdAt' || k === 'updatedAt' || ['text', 'email', 'date', 'number', 'select', 'checkbox', 'radio'].includes(fields.get(k!)?.type ?? '')))
  const sortHref = (s: string) => { const p = new URLSearchParams(params); p.set('sort', s); return `?${p.toString()}` }
  const base = `/admin/collections/${collectionConfig.slug}`

  return (
    <div className="ajf-listcards" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {sortable.length > 0 && docs.length > 1 && (
        <details className="ajf-listcards__sort">
          <summary><Fa name="sort" size={14} /> {c.sort}</summary>
          <ul>
            <li><a href={sortHref('-createdAt')} aria-current={currentSort === '-createdAt' ? 'true' : undefined}>{c.newest}</a></li>
            {sortable.filter((k) => k !== 'createdAt').map((k) => (
              <li key={k}>
                <a href={sortHref(k)} aria-current={currentSort === k ? 'true' : undefined}>{label(k)} <Fa name="up" size={11} /></a>
                <a href={sortHref(`-${k}`)} aria-current={currentSort === `-${k}` ? 'true' : undefined}>{label(k)} <Fa name="down" size={11} /></a>
              </li>
            ))}
          </ul>
        </details>
      )}
      {docs.length === 0 ? (
        <p className="ajf-empty">{searchParams?.search || searchParams?.where ? <>{c.noMatch} <a className="ajf-link" href={base}>{c.clear}</a></> : c.empty}</p>
      ) : (
        <ul className="ajf-cards" aria-label={c.cards}>
          {docs.map((doc) => {
            const title = (titleKey && value(doc, titleKey) !== '—' ? value(doc, titleKey) : '') || (isUpload ? String(doc.filename ?? '') : '') || `#${doc.id}`
            return (
              <li key={String(doc.id)} className="ajf-cardrow">
                <p className="ajf-list__title">
                  {isUpload && typeof doc.thumbnailURL === 'string' && <img className="ajf-listcards__thumb" src={doc.thumbnailURL} alt="" loading="lazy" />}
                  <a href={`${base}/${doc.id}`}>{title}</a>
                </p>
                {shown.length > 0 && (
                  <dl>
                    {shown.map((k) => <div key={k}><dt>{label(k)}</dt><dd>{cell(doc, k)}</dd></div>)}
                  </dl>
                )}
                <div className="ajf-actions">
                  <a className="ajf-btn" href={`${base}/${doc.id}`}><Fa name={collectionConfig.slug === 'audit-logs' ? 'eye' : 'pen'} size={14} /> {collectionConfig.slug === 'audit-logs' ? c.view : c.edit}</a>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
