import { MEMBERSHIP_FILE } from '../../lib/officialForm.ts'
import { ta } from '../accountDictionary.ts'
import type { Lang } from '../i18n.ts'
import { Icon } from './Icons.tsx'

type Status = { filePhotos?: boolean | null; fileIdCopy?: boolean | null; fileForm?: boolean | null; feePaidYear?: number | null }

/**
 * The paper membership file (2 photos, CIN copy, signed form, 100 MAD yearly fee).
 * With a volunteer's status it becomes a checklist of what the association has received.
 */
export function MembershipFile({ lang, status, compact }: { lang: Lang; status?: Status; compact?: boolean }) {
  const f = ta(lang).file
  return (
    <section className={`membership-file ${compact ? 'is-compact' : ''}`} aria-labelledby="membership-file-title">
      <div className="membership-file-head">
        <span className="membership-file-icon" aria-hidden="true"><Icon name="box" size={24} /></span>
        <div>
          <h2 id="membership-file-title">{f.title}</h2>
          <p>{f.lead}</p>
        </div>
      </div>
      <ul>
        {MEMBERSHIP_FILE.map((item) => {
          const value = status?.[item.key as keyof Status]
          const done = item.key === 'feePaidYear' ? typeof value === 'number' && value >= new Date().getFullYear() : Boolean(value)
          return (
            <li key={item.key} className={status ? (done ? 'is-done' : 'is-pending') : ''}>
              <span className="mf-dot" aria-hidden="true">{status && done ? <Icon name="check" size={15} /> : null}</span>
              <span className="mf-text">{lang === 'ar' ? item.ar : item.fr}</span>
              {status && (
                <span className="mf-state">
                  {item.key === 'feePaidYear' && typeof value === 'number' ? f.paid(String(value)) : done ? f.received : f.pending}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
