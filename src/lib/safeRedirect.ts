/**
 * Return-address guard for every "next" / "redirect" style parameter.
 *
 * Only a relative path on this site is accepted (for example /ar/volunteer/slug?x=1#apply).
 * Anything else — absolute URLs (https:, javascript:, data:…), protocol-relative //host,
 * backslash forms (/\host, \\host), control characters or spaces that browsers strip
 * (/\t/host), percent-encoded versions of all of these (%2F%2F, %5C, %09…), malformed
 * encoding, or a path that climbs out of the required prefix (/ar/../admin) — is replaced
 * by the fallback, which must itself be an internal path built by our own code.
 *
 * The value returned is the normalised form (dot segments resolved), never the raw input.
 */

const BASE = 'http://internal.invalid'
const MAX_LENGTH = 2048
const MAX_DECODE_ROUNDS = 5

/* eslint-disable no-control-regex */
// C0/C1 controls, DEL, all whitespace (browsers drop tab/CR/LF inside URLs), and backslash.
const FORBIDDEN = /[\u0000-\u0020\u007F-\u009F\u00A0\u1680\u2000-\u200F\u2028\u2029\u202F\u205F\u3000\uFEFF\\]/
/* eslint-enable no-control-regex */

/** A path that starts with exactly one "/" and holds nothing a browser could turn into a host. */
function looksInternal(value: string) {
  return value.startsWith('/') && value[1] !== '/' && !FORBIDDEN.test(value)
}

/**
 * Checks the raw value, then the path part (before ? or #) and every decoded layer of it
 * (double / triple encoding included). The query string and fragment cannot change the host,
 * so they are only checked raw and may keep their own %-encoding (spaces, nested paths…).
 */
function everyLayerInternal(value: string) {
  if (FORBIDDEN.test(value)) return false
  const cut = value.search(/[?#]/)
  let current = cut === -1 ? value : value.slice(0, cut)
  for (let round = 0; round <= MAX_DECODE_ROUNDS; round++) {
    if (!looksInternal(current)) return false
    let decoded: string
    try {
      decoded = decodeURIComponent(current)
    } catch {
      return false // malformed %-sequence
    }
    if (decoded === current) return true
    current = decoded
  }
  return false // still changing after many rounds: refuse rather than guess
}

/**
 * Returns `value` as a safe internal path, or `fallback`.
 * `prefix` (for example "/ar/") additionally requires the normalised path to stay under it.
 */
export function safeInternalPath(value: unknown, fallback: string, opts: { prefix?: string } = {}): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return fallback
  if (!everyLayerInternal(value)) return fallback
  let url: URL
  try {
    url = new URL(value, BASE)
  } catch {
    return fallback
  }
  if (url.origin !== BASE || url.username || url.password) return fallback
  const path = url.pathname
  if (!path.startsWith('/') || path.startsWith('//')) return fallback
  if (opts.prefix && !path.startsWith(opts.prefix)) return fallback
  const result = `${path}${url.search}${url.hash}`
  // Final belt-and-braces: the normalised result must pass the same checks as the input.
  return everyLayerInternal(result) ? result : fallback
}

/** Like safeInternalPath, but returns '' when the value is missing or refused (for optional links). */
export function optionalInternalPath(value: unknown, opts: { prefix?: string } = {}): string {
  return safeInternalPath(value, '', opts)
}
