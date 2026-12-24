/**
 * Links typed by editors (rich text in pages, news, projects, missions) are rendered only when they
 * use a harmless scheme: https / http, mailto, tel, a site path (/…) or an anchor (#…).
 * Anything else (javascript:, data:, vbscript:, file:…, including hidden or encoded variants) is
 * dropped and the link text is shown as plain text.
 */

/* eslint-disable no-control-regex */
const CONTROLS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\uFEFF]/g
/* eslint-enable no-control-regex */
const ALLOWED = new Set(['http:', 'https:', 'mailto:', 'tel:'])

export function safeLinkHref(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const url = value.replace(CONTROLS, '').trim()
  if (!url || url.length > 2048) return null
  if (url.startsWith('#')) return url
  // Backslashes are read as slashes by browsers (a backslash after "/" acts like "//host"): never accepted.
  if (url.includes('\\')) return null
  // Protocol-relative (//host) is an external link in disguise: make it explicit.
  if (url.startsWith('//')) return safeLinkHref(`https:${url}`)
  if (url.startsWith('/')) return url
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    // No scheme at all ("www.example.org"): treat as a web address.
    return /^[\w.-]+\.[a-z]{2,}(?:[/?#].*)?$/i.test(url) && !url.includes(':') ? `https://${url}` : null
  }
  if (!ALLOWED.has(parsed.protocol)) return null
  if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && (parsed.username || parsed.password)) return null
  return parsed.href
}

/** True for absolute links that leave the site (used to add rel="noopener noreferrer"). */
export const isExternalHref = (href: string) => /^https?:\/\//i.test(href)
