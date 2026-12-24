/**
 * Where the association is, for "open in maps" links (contact page and the FAQ).
 *
 * ASSOCIATION_MAP_PIN is the Google Maps pin the association supplied (docs/BRIEF.md, "Maps link
 * supplied by Ahmed"), with its share-tracking parameter removed. It is used first because a pin is
 * exact, while a search on the written address may land on the wrong street. If it is ever emptied,
 * the link falls back to a maps search on the headquarters address typed in Site settings → Contact.
 * Google Maps links open the Maps app on phones and the website on computers.
 */
export const ASSOCIATION_MAP_PIN = 'https://maps.app.goo.gl/ztZunkE57mqtxn9m8'

const MAX_ADDRESS = 300

/** Only https links to Google Maps hosts are accepted as a pin. */
function isMapsUrl(value: string) {
  try {
    const u = new URL(value)
    return u.protocol === 'https:' && !u.username && !u.password && /^(maps\.app\.goo\.gl|(www\.)?google\.[a-z.]+|maps\.google\.[a-z.]+)$/i.test(u.hostname)
  } catch {
    return false
  }
}

/** Maps link for the association, or null when neither a pin nor an address is known. */
export function mapLink(address?: string | null, pin: string = ASSOCIATION_MAP_PIN): string | null {
  if (pin && isMapsUrl(pin)) return pin
  const query = (address ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_ADDRESS)
  if (!query) return null
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}
