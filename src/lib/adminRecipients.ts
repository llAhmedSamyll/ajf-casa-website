/**
 * Who receives the messages meant for the association's team: "new application", "membership form sent",
 * "correction requested" and the contact form. Ahmed's decision (2026-12-25): BOTH addresses, always.
 *
 * Server only: never import this file from a 'use client' component, so the addresses are not shipped to
 * visitors' browsers (src/lib/adminRecipients.test.ts checks it).
 */
export const ADMIN_EMAILS = ['associationjeunessedefuture@gmail.com', 'ahmedsamywezoo@gmail.com'] as const

/**
 * The two addresses above plus any extra one already configured (Volunteer settings → notification e-mail,
 * or ADMIN_NOTIFY_EMAIL). An extra address is added, it never replaces them; duplicates are removed.
 */
export function adminRecipients(...extra: (string | null | undefined)[]): string[] {
  const seen = new Set<string>()
  return [...ADMIN_EMAILS, ...extra, process.env.ADMIN_NOTIFY_EMAIL]
    .map((e) => (e ?? '').trim())
    .filter((e) => {
      const key = e.toLowerCase()
      if (!e.includes('@') || seen.has(key)) return false
      seen.add(key)
      return true
    })
}
