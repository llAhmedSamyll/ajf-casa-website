import { ta } from '../accountDictionary.ts'
import { formatNumber, type Lang } from '../i18n.ts'
import { LogoutButton } from './account.tsx'

/**
 * Account header: greeting with role chips (volunteer, member or membership status) and, for a
 * volunteer, their volunteering numbers beside the name (hours, applications, certificates — counts the
 * site already keeps; missing values show 0). Membership alone adds no numbers.
 */
export function AccountHead({ lang, name, chips, numbers }: {
  lang: Lang; name: string; chips: string[]
  numbers: { hours?: number | null; applications: number; certificates: number } | null
}) {
  const t = ta(lang)
  const head = numbers ? [
    { key: 'hours', value: Number(numbers.hours) || 0, label: t.head.hours },
    { key: 'applications', value: numbers.applications || 0, label: t.head.applications },
    { key: 'certificates', value: numbers.certificates || 0, label: t.head.certificates },
  ] : []
  return (
    <section className="page-hero account-hero">
      <div className={`container account-head${head.length ? '' : ' no-numbers'}`}>
        <div className="account-id">
          <h1>{t.dash.hello(name)}</h1>
          <p className="account-status">
            {chips.map((c) => <span key={c} className="chip">{c}</span>)}
            <LogoutButton lang={lang} />
          </p>
        </div>
        {head.length > 0 && (
          <ul className="head-stats" aria-label={t.head.label}>
            {head.map((h) => (
              <li key={h.key}>
                <strong>{formatNumber(lang, h.value)}</strong>
                <span>{h.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
