type L = 'ar' | 'fr'

/**
 * Morocco left GMT+1 for GMT on 20 September 2026 (decree 2.26.530). Phones and servers with older time-zone data
 * still add an hour, so from that day the zone is named directly; the result is the same on up-to-date ones.
 */
const GMT_SINCE = Date.UTC(2026, 8, 20, 1)
export const moroccoZone = (value: string | number | Date) => (new Date(value).getTime() >= GMT_SINCE ? 'UTC' : 'Africa/Casablanca')

/** Dates in the dashboard are always in Moroccan time, whatever the computer's own time zone. */
export function moroccoDate(lang: L, value: unknown, withTime = false): string {
  const d = value ? new Date(String(value)) : null
  if (!d || Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: moroccoZone(d),
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' as const } : {}),
  }).format(d)
}
