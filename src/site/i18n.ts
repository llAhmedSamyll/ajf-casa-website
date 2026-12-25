import { moroccoZone } from '../lib/moroccoTime.ts'

export const locales = ['ar', 'fr'] as const
export type Lang = (typeof locales)[number]
export const defaultLang: Lang = 'ar'
export const isLang = (v: unknown): v is Lang => v === 'ar' || v === 'fr'
export const dirOf = (lang: Lang) => (lang === 'ar' ? 'rtl' : 'ltr')
export const otherLang = (lang: Lang): Lang => (lang === 'ar' ? 'fr' : 'ar')
export const LANG_COOKIE = 'ajf-lang'

/**
 * Internal route key -> address segment per language. Arabic uses short Latin segments
 * (readable when shared); French uses French words. next.config.ts maps the French ones.
 */
export const segments = {
  about: { ar: 'about', fr: 'a-propos' },
  domains: { ar: 'domains', fr: 'domaines' },
  projects: { ar: 'projects', fr: 'projets' },
  volunteer: { ar: 'volunteer', fr: 'benevolat' },
  news: { ar: 'news', fr: 'actualites' },
  donate: { ar: 'donate', fr: 'faire-un-don' },
  partners: { ar: 'partners', fr: 'partenaires' },
  contact: { ar: 'contact', fr: 'contact' },
  page: { ar: 'page', fr: 'page' },
  account: { ar: 'account', fr: 'account' },
  certificate: { ar: 'certificate', fr: 'certificate' },
} as const
export type RouteKey = keyof typeof segments

/** Builds a site address: href('fr', 'projects', 'slug') -> /fr/projets/slug */
export function href(lang: Lang, key?: RouteKey, slug?: string) {
  const parts = [lang, key ? segments[key][lang] : undefined, slug ? encodeURIComponent(slug) : undefined]
  return '/' + parts.filter(Boolean).join('/')
}

/** Same page in the other language: /fr/projets/x <-> /ar/projects/x */
export function switchPath(pathname: string, to: Lang) {
  const [, , first, ...rest] = pathname.split('/')
  if (!first) return `/${to}`
  const entry = Object.values(segments).find((s) => s.ar === first || s.fr === first)
  return ['', to, entry ? entry[to] : first, ...rest].join('/')
}

export const htmlLang = (lang: Lang) => (lang === 'ar' ? 'ar-MA' : 'fr-MA')

/** Every date and time on the site is shown in Moroccan time, whatever the visitor's own time zone. */
// Latin digits in both languages (as used in Morocco); 24-hour clock.
const localeOf = (lang: Lang) => (lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA')
const dateFmt = (lang: Lang, value: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(localeOf(lang), { timeZone: moroccoZone(value), ...opts })

export const formatDate = (lang: Lang, value?: string | null, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  value ? dateFmt(lang, value, opts).format(new Date(value)) : ''

export const formatNumber = (lang: Lang, n: number) => new Intl.NumberFormat(localeOf(lang)).format(n)

/** Calendar day in Moroccan time (YYYY-MM-DD), to compare days. */
export const dayKey = (value: string | Date) => new Intl.DateTimeFormat('en-CA', { timeZone: moroccoZone(value) }).format(new Date(value))

/** 24-hour time in Moroccan time: 09:00. */
export const formatTime = (lang: Lang, value?: string | null) =>
  value ? dateFmt(lang, value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value)) : ''

/**
 * Date of an activity, alone or as a range, with no time mixed in (times have their own line):
 * "الخميس 15 يناير 2027" · "15 – 16 يناير 2027" · "jeudi 15 janvier 2027".
 */
export function formatDateRange(lang: Lang, start?: string | null, end?: string | null, { weekday = true } = {}) {
  if (!start) return ''
  if (!end || dayKey(start) === dayKey(end)) return formatDate(lang, start, { ...(weekday ? { weekday: 'long' } : {}), day: 'numeric', month: 'long', year: 'numeric' })
  const f = dateFmt(lang, start, { day: 'numeric', month: 'long', year: 'numeric' })
  return f.formatRange(new Date(start), new Date(end))
}

/** "من 09:00 إلى 13:00" / "de 09:00 à 13:00" — words instead of a dash, so the order never flips in Arabic. */
export function formatTimeRange(lang: Lang, start?: string | null, end?: string | null) {
  if (!start) return ''
  const a = formatTime(lang, start)
  if (!end) return a
  const b = formatTime(lang, end)
  return lang === 'ar' ? `من ${a} إلى ${b}` : `de ${a} à ${b}`
}

/**
 * Day and time of an activity in one short line: "الخميس 24 دجنبر، 09:00–13:00". The year appears only when it is not
 * the current one. Hours are returned apart, because they always read left to right.
 */
export function whenParts(lang: Lang, start: string, end?: string | null, now = new Date()) {
  const sameDay = !end || dayKey(start) === dayKey(end)
  const year = dayKey(start).slice(0, 4) === dayKey(now).slice(0, 4) ? {} : { year: 'numeric' as const }
  // French names are long: abbreviated, the whole line fits a phone.
  const names = lang === 'fr' ? 'short' as const : 'long' as const
  const day = sameDay ? formatDate(lang, start, { weekday: names, day: 'numeric', month: names, ...year }) : formatDateRange(lang, start, end)
  return { day, hours: sameDay && end ? `${formatTime(lang, start)}–${formatTime(lang, end)}` : formatTime(lang, start) }
}

/** Arabic counted noun for hours: 1 ساعة واحدة, 2 ساعتان, 3–10 ساعات, 11+ ساعة. */
export function arHours(n: number, formatted = String(n)) {
  if (n === 1) return 'ساعة واحدة'
  if (n === 2) return 'ساعتان'
  return `${formatted} ${n % 100 >= 3 && n % 100 <= 10 ? 'ساعات' : 'ساعة'}`
}
