import Link from 'next/link'

import { MEMBERSHIP_FILE } from '../../lib/officialForm.ts'
import { ta } from '../accountDictionary.ts'
import { HelpTip } from '../../components/HelpTip.tsx'
import { t } from '../dictionary.ts'
import { href, type Lang } from '../i18n.ts'
import { Icon } from './Icons.tsx'

type Status = { filePhotos?: boolean | null; fileIdCopy?: boolean | null; fileForm?: boolean | null; feePaidYear?: number | null }

const Items = ({ lang, status }: { lang: Lang; status?: Status }) => {
  const f = ta(lang).file
  return (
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
  )
}

/** Signed in: the paper membership file (2 photos, CIN copy, signed form, 100 MAD) as a checklist of what the association has received. */
export function MembershipFile({ lang, status, compact }: { lang: Lang; status: Status; compact?: boolean }) {
  const f = ta(lang).file
  return (
    <section className={`membership-file ${compact ? 'is-compact' : ''}`} aria-labelledby="membership-file-title">
      <h2 id="membership-file-title">{f.title} <HelpTip label={f.title}>{f.lead}</HelpTip></h2>
      <Items lang={lang} status={status} />
    </section>
  )
}

/** The blank official form, ready to print (made from lib/officialForm.html.ts; no personal data). */
export const BLANK_FORM = '/forms/ajf-casa-adhesion.pdf'

/** Visitors: becoming a member in one small block — fill the form online, or download it as a PDF. */
export function MembershipCta({ lang }: { lang: Lang }) {
  const m = t(lang).volunteer.membership
  return (
    <section className="member-cta" aria-labelledby="membership">
      <h2 id="membership"><Icon name="idCard" size={20} />{m.title} <HelpTip label={t(lang).volunteer.what}>{m.text}</HelpTip></h2>
      <div className="member-cta-do">
        <Link className="btn btn-primary btn-sm" href={href(lang, 'account', 'profile')}><Icon name="pen" size={16} />{m.online}</Link>
        <a className="btn btn-ghost btn-sm" href={BLANK_FORM} download><Icon name="download" size={16} />{m.pdf}</a>
      </div>
      <details className="membership-file is-plain">
        <summary>{m.docs}</summary>
        <Items lang={lang} />
      </details>
    </section>
  )
}
