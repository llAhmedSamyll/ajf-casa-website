import type { CollectionConfig, Field, GlobalConfig } from 'payload'

import { PUBLIC_ROUTES } from './publicLink.ts'

/**
 * Dashboard rules applied to every collection and setting in one place, so that new fields follow them too:
 * explanations sit in a "?" beside the label, dates are in Moroccan time, the language being edited is always shown.
 * Display only: nothing here changes what is stored or who may see it.
 */
const TIP = '/components/admin/AdminTips#FieldTip'
const VIEW_TIP = '/components/admin/AdminTips#ViewTip'
const TAB_TIP = '/components/admin/AdminTips#TabTip'
const DATE_CELL = '/components/admin/Cells#DateCell'
const DOC_BAR = '/components/admin/DocBar#DocBar'
const PUBLIC_LINK = '/components/admin/PublicLink#PublicLink'
const PHONE_CARDS = '/components/admin/ListCards#ListCards'

type Loose = Record<string, any>

export function decorateFields(fields: Field[]): Field[] {
  return fields.map((field) => {
    const f = { ...field } as Loose
    if (f.fields) f.fields = decorateFields(f.fields)
    if (f.tabs) f.tabs = f.tabs.map(({ description, ...tab }: Loose, i: number) => ({
      ...tab,
      fields: [...(description ? [{ name: `tabTip${i}`, type: 'ui', admin: { components: { Field: { path: TAB_TIP, clientProps: { text: description } } } } }] : []), ...decorateFields(tab.fields)],
    }))
    const cell = f.type === 'date' && !f.admin?.components?.Cell
    const tip = f.admin?.description && !f.admin?.components?.Description
    if (cell || tip) f.admin = { ...f.admin, components: { ...f.admin?.components, ...(cell ? { Cell: DATE_CELL } : {}), ...(tip ? { Description: TIP } : {}) } }
    return f as Field
  })
}

const hasLocalized = (fields: Field[]): boolean =>
  fields.some((f) => { const x = f as Loose; return x.localized || (x.fields && hasLocalized(x.fields)) || (x.tabs && x.tabs.some((t: Loose) => t.localized || hasLocalized(t.fields))) })

/** Payload's own two date columns, unchanged except for how the list shows them. */
const stamp = (name: string, key: string): Field => ({
  name, type: 'date', index: true, label: ({ t }: Loose) => t(`general:${key}`),
  admin: { disableBulkEdit: true, hidden: true, components: { Cell: DATE_CELL } },
}) as unknown as Field

const docBar = (fields: Field[]) => ({ path: DOC_BAR, clientProps: { localized: hasLocalized(fields) } })

export function decorateCollection(c: CollectionConfig): CollectionConfig {
  const comp = c.admin?.components
  return {
    ...c,
    fields: [
      ...(PUBLIC_ROUTES[c.slug] ? [{ name: 'publicLink', type: 'ui', admin: { position: 'sidebar', disableListColumn: true, components: { Field: PUBLIC_LINK } } } as Field] : []),
      ...decorateFields(c.fields), stamp('updatedAt', 'updatedAt'), stamp('createdAt', 'createdAt'),
    ],
    admin: {
      ...c.admin,
      hideAPIURL: true, // developer tab, only confusing for the team
      components: {
        ...comp,
        ...(c.admin?.description ? { Description: VIEW_TIP } : {}),
        edit: { ...comp?.edit, beforeDocumentControls: [...(comp?.edit?.beforeDocumentControls ?? []), docBar(c.fields)] },
        // Every admin list also renders as cards on phones (same documents, same search/filter/sort).
        beforeListTable: [...(comp?.beforeListTable ?? []), PHONE_CARDS],
      },
    },
  }
}

export function decorateGlobal(g: GlobalConfig): GlobalConfig {
  const comp = g.admin?.components
  return {
    ...g,
    fields: decorateFields(g.fields),
    admin: {
      ...g.admin, hideAPIURL: true,
      components: { ...comp, elements: { ...comp?.elements, beforeDocumentControls: [...(comp?.elements?.beforeDocumentControls ?? []), docBar(g.fields)], ...(g.admin?.description ? { Description: VIEW_TIP } : {}) } },
    } as GlobalConfig['admin'],
  }
}
