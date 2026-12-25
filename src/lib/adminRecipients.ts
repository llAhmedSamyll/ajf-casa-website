import { mailTestSender } from './mail.ts'

/**
 * Who receives the messages meant for the association's team: "new application", "membership form sent",
 * "correction requested", and the contact form. This file is the only place that decides it.
 *
 * TEMPORARY MODE (Ahmed's decision, 2026-12-25, until the domain is verified in Resend)
 *   While MAIL_FROM is Resend's test sender (onboarding@resend.dev), everything above goes to
 *   TEMPORARY_ADMIN_EMAIL only. ADMIN_NOTIFY_EMAIL and Volunteer settings → notification e-mail are ignored.
 *   Resend delivers from that sender only if this address is the one the Resend account was opened with.
 *
 * BACK TO NORMAL: automatic, no code change.
 *   1. Resend > Domains: wait until the domain says "Verified".
 *   2. Vercel: MAIL_FROM="AJF CASA <no-reply@that-domain>", then redeploy.
 *   The team's notices then go to ADMIN_EMAILS plus the configured extra addresses, and the contact form to
 *   ADMIN_EMAILS. Remove an unwanted ADMIN_NOTIFY_EMAIL before that: it starts receiving notices again.
 *
 * Messages to volunteers (address confirmation, password, decisions) never pass through here.
 *
 * Server only: never import this file from a 'use client' component, so the addresses are not shipped to
 * visitors' browsers (src/lib/adminRecipients.test.ts checks it).
 */
export const ADMIN_EMAILS = ['associationjeunessedefuture@gmail.com', 'ahmedsamywezoo@gmail.com'] as const
export const TEMPORARY_ADMIN_EMAIL = ADMIN_EMAILS[1]

/** The contact form: both addresses, or the temporary one alone. Never an extra address. */
export const contactRecipients = (): string[] => (mailTestSender() ? [TEMPORARY_ADMIN_EMAIL] : [...ADMIN_EMAILS])

/**
 * The team's notices: as above, plus any extra address already configured (Volunteer settings → notification
 * e-mail, or ADMIN_NOTIFY_EMAIL). An extra address is added, it never replaces them; duplicates are removed.
 * In temporary mode the extra addresses are ignored.
 */
export function adminRecipients(...extra: (string | null | undefined)[]): string[] {
  if (mailTestSender()) return contactRecipients()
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
