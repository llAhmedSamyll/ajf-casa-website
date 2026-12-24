/**
 * Automatic journey (Site settings → Impact and journey → timeline).
 *
 * Editors type the date as they want it shown ("20 مارس 2016", "Février 2026", "رمضان 2026",
 * "2016–2018"…). This file reads that text in Arabic or French, puts the entries in date order and
 * says whether each one is past, current or upcoming, so a new or edited entry lands in the right
 * place without anyone reordering the list or changing code. Nothing here needs a database change.
 *
 * - Day and month are optional; a year alone covers the whole year, a month the whole month.
 * - "Ramadan YYYY" starts on the Gregorian day Ramadan begins that year and lasts about 30 days.
 * - An entry with no recognisable year stays right after the entry typed before it.
 * - Equal dates keep the order typed in the admin.
 */

export type JourneyState = 'past' | 'current' | 'upcoming' | 'undated'

export type ParsedPeriod = { year: number; month: number | null; day: number | null; endYear: number | null; spanDays?: number } | null

type Dated = { start: string; end: string } // YYYY-MM-DD, inclusive

const TZ = 'Africa/Casablanca'

/** Arabic letters folded (أإآ→ا, ى→ي), Arabic-Indic digits to 0-9, French accents removed, lower case. */
function normalise(text: string) {
  return text
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ـ/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, '')
    .toLowerCase()
}

/** Month names as written in Morocco, the Mashreq, France and English, already normalised. */
const MONTHS: [number, string[]][] = [
  [1, ['يناير', 'جانفي', 'كانون الثاني', 'janvier', 'janv', 'january', 'jan']],
  [2, ['فبراير', 'فيفري', 'شباط', 'fevrier', 'fevr', 'fev', 'february', 'feb']],
  [3, ['مارس', 'اذار', 'mars', 'march', 'mar']],
  [4, ['ابريل', 'افريل', 'نيسان', 'avril', 'avr', 'april', 'apr']],
  [5, ['مايو', 'ماي', 'ايار', 'mai', 'may']],
  [6, ['يونيو', 'يونيه', 'جوان', 'حزيران', 'juin', 'june', 'jun']],
  [7, ['يوليوز', 'يوليو', 'يوليه', 'جويلية', 'تموز', 'juillet', 'juil', 'july', 'jul']],
  [8, ['غشت', 'اغسطس', 'اوت', 'aout', 'august', 'aug']],
  [9, ['شتنبر', 'سبتمبر', 'ايلول', 'septembre', 'sept', 'september', 'sep']],
  [10, ['اكتوبر', 'تشرين الاول', 'octobre', 'october', 'oct']],
  [11, ['نونبر', 'نوفمبر', 'تشرين الثاني', 'novembre', 'november', 'nov']],
  [12, ['دجنبر', 'ديسمبر', 'كانون الاول', 'decembre', 'december', 'dec']],
]
const RAMADAN = ['رمضان', 'ramadan', 'ramadhan']

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** A whole word: no letter right before or after (works for Arabic and Latin). */
const wordRe = (words: string[]) => new RegExp(`(?<![\\p{L}])(${words.map(escape).sort((a, b) => b.length - a.length).join('|')})\\.?(?![\\p{L}])`, 'u')

const monthRes = MONTHS.map(([n, names]) => [n, wordRe(names)] as const)
const ramadanRe = wordRe(RAMADAN)

const ramadanCache = new Map<number, { month: number; day: number } | null>()
/** Gregorian day on which Ramadan starts in `year` (Umm al-Qura calendar); null if unavailable. */
export function ramadanStart(year: number): { month: number; day: number } | null {
  if (ramadanCache.has(year)) return ramadanCache.get(year)!
  let found: { month: number; day: number } | null = null
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric', timeZone: 'UTC' })
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
      const month = Number(fmt.formatToParts(d).find((p) => p.type === 'month')?.value)
      if (month === 9) { found = { month: d.getUTCMonth() + 1, day: d.getUTCDate() }; break }
    }
  } catch {
    found = null
  }
  ramadanCache.set(year, found)
  return found
}
export const ramadanMonth = (year: number) => ramadanStart(year)?.month ?? null

/** Reads the displayed date text. Returns null when it holds no year. */
export function parsePeriod(text: string | null | undefined): ParsedPeriod {
  if (!text) return null
  const s = normalise(text)
  const years = [...s.matchAll(/(?<!\d)(1[89]\d{2}|2[01]\d{2})(?!\d)/g)].map((m) => ({ year: Number(m[1]), at: m.index ?? 0 }))
  if (!years.length) return null
  const first = years[0]!
  const endYear = years.length > 1 && years[1]!.year > first.year ? years[1]!.year : null

  // The month written before the first year (e.g. "20 mars 2016"), else anywhere.
  let month: number | null = null
  let monthAt = -1
  let monthLen = 0
  for (const [n, re] of monthRes) {
    const m = re.exec(s)
    if (m && (monthAt === -1 || (m.index < monthAt))) { month = n; monthAt = m.index; monthLen = m[0].length }
  }
  if (month === null && ramadanRe.test(s)) {
    const r = ramadanStart(first.year)
    if (r) return { year: first.year, month: r.month, day: r.day, endYear: null, spanDays: 30 }
  }

  let day: number | null = null
  if (monthAt >= 0) {
    const before = /(?<!\d)(\d{1,2})(?:er|e)?\s*$/.exec(s.slice(0, monthAt))
    const after = /^\s*(\d{1,2})(?!\d)/.exec(s.slice(monthAt + monthLen)) // "March 20, 2016"
    const n = Number(before?.[1] ?? after?.[1] ?? NaN)
    if (n >= 1 && n <= 31) day = n
  }
  return { year: first.year, month, day, endYear }
}

const pad = (n: number) => String(n).padStart(2, '0')
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

/** First and last calendar day the entry covers. */
export function periodRange(p: NonNullable<ParsedPeriod>): Dated {
  const { year, month, day, endYear, spanDays } = p
  const start = `${year}-${pad(month ?? 1)}-${pad(month && day ? Math.min(day, lastDay(year, month)) : 1)}`
  let end: string
  if (spanDays && month && day) end = new Date(Date.UTC(year, month - 1, day + spanDays - 1)).toISOString().slice(0, 10)
  else if (endYear) end = `${endYear}-12-31`
  else if (month && day) end = start
  else if (month) end = `${year}-${pad(month)}-${pad(lastDay(year, month))}`
  else end = `${year}-12-31`
  return { start, end }
}

/** Today in Moroccan time, as YYYY-MM-DD. */
export const todayKey = (now: Date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now)

export function periodState(p: ParsedPeriod, today: string): JourneyState {
  if (!p) return 'undated'
  const { start, end } = periodRange(p)
  if (today < start) return 'upcoming'
  if (today > end) return 'past'
  return 'current'
}

export type JourneyItem<T> = { item: T; state: JourneyState; parsed: ParsedPeriod }

/**
 * Entries in date order (oldest first) with their state.
 * `limit` keeps the most recent entries, with at most the nearest upcoming one among them.
 */
export function orderJourney<T extends { period?: string | null }>(items: readonly T[] | null | undefined, opts: { now?: Date; limit?: number } = {}): JourneyItem<T>[] {
  const list = items ?? []
  if (!list.length) return []
  const today = todayKey(opts.now)
  let previous = '' // undated entries follow the entry typed before them
  const keyed = list.map((item, index) => {
    const parsed = parsePeriod(item.period)
    const key = parsed ? periodRange(parsed).start : previous
    previous = key
    return { item, index, parsed, key, state: periodState(parsed, today) }
  })
  keyed.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.index - b.index))
  let shown = keyed
  if (opts.limit && opts.limit > 0 && keyed.length > opts.limit) {
    const upcoming = keyed.filter((k) => k.state === 'upcoming')
    const rest = keyed.filter((k) => k.state !== 'upcoming')
    const next = upcoming.slice(0, 1)
    shown = [...rest.slice(-(opts.limit - next.length)), ...next]
    if (shown.length < opts.limit) shown = keyed.slice(0, opts.limit) // only upcoming entries: show the first ones
  }
  return shown.map(({ item, state, parsed }) => ({ item, state, parsed }))
}
