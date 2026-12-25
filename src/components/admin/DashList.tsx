import type { ReactNode } from 'react'

import { Fa, type FaName } from '../Fa.tsx'
import { HelpTip } from '../HelpTip.tsx'

/**
 * Shared dashboard pieces (server-rendered). A list is a table on wide screens and a stack of cards on
 * phones — the same rows, the same information and the same buttons, only laid out differently.
 */

export type Column = { key: string; label: string }
export type Row = { id: string | number; title: ReactNode; sub?: ReactNode; cells: Record<string, ReactNode>; actions?: ReactNode; highlight?: boolean }

export function DataList({ caption, columns, rows, empty }: { caption: string; columns: Column[]; rows: Row[]; empty: ReactNode }) {
  if (!rows.length) return <div className="ajf-empty">{empty}</div>
  return (
    <div className="ajf-list">
      <table className="ajf-table">
        <caption className="ajf-sr">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{columns[0]?.label}</th>
            {columns.slice(1).map((c) => <th key={c.key} scope="col">{c.label}</th>)}
            <th scope="col" className="ajf-table__actions"><span className="ajf-sr">{caption}</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.highlight ? 'is-highlight' : undefined}>
              <th scope="row"><span className="ajf-list__title">{r.title}</span>{r.sub && <span className="ajf-list__sub">{r.sub}</span>}</th>
              {columns.slice(1).map((c) => <td key={c.key}>{r.cells[c.key] ?? '—'}</td>)}
              <td className="ajf-table__actions"><div className="ajf-actions">{r.actions}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="ajf-cards" aria-label={caption}>
        {rows.map((r) => (
          <li key={r.id} className={`ajf-cardrow${r.highlight ? ' is-highlight' : ''}`}>
            <p className="ajf-list__title">{r.title}</p>
            {r.sub && <p className="ajf-list__sub">{r.sub}</p>}
            <dl>
              {columns.slice(1).map((c) => (
                <div key={c.key}><dt>{c.label}</dt><dd>{r.cells[c.key] ?? '—'}</dd></div>
              ))}
            </dl>
            {r.actions && <div className="ajf-actions">{r.actions}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export type Tone = 'new' | 'wait' | 'ok' | 'no' | 'off' | 'info'
const ICONS: Record<Tone, FaName> = { new: 'dot', wait: 'hourglass', ok: 'check', no: 'close', off: 'minus', info: 'info' }

/** Status as text + symbol + colour (never colour alone). */
export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`ajf-badge is-${tone}`}><Fa name={ICONS[tone]} size={tone === 'new' ? 8 : 12} />{children}</span>
}

/** An explanation folded into a small "?" beside the title it belongs to. */
export function Help({ children, more, label }: { children: ReactNode; more?: ReactNode; label: string }) {
  return <HelpTip label={label}><span>{children}</span>{more && <span className="ajf-tipmore">{more}</span>}</HelpTip>
}

/** Icon-only link: its name is read aloud and shown in a bubble. */
export function IconLink({ href, icon, label }: { href: string; icon: FaName; label: string }) {
  return <a className="ajf-icon" href={href} aria-label={label} data-tip={label}><Fa name={icon} size={16} /></a>
}

/** Section heading inside a tab, with an optional "?" and an optional button on the side. */
export function SectionHead({ title, count, action, help }: { title: string; count?: number | null; action?: ReactNode; help?: ReactNode }) {
  return (
    <header className="ajf-sec">
      <h2>{title}{typeof count === 'number' && <span className="ajf-sec__count">{count}</span>}{help}</h2>
      {action}
    </header>
  )
}
