'use client'
import { useAuth } from '../authState.ts'
import { t } from '../dictionary.ts'
import type { Lang } from '../i18n.ts'
import { Icon } from './Icons.tsx'

/**
 * Downloads the membership form. One address for everyone: the server decides from the session (blank form,
 * or the signed-in member's own form filled in), so a stale page can never hand out the wrong one. Only the
 * label follows the session here.
 */
export function MembershipPdf({ lang }: { lang: Lang }) {
  const m = t(lang).volunteer.membership
  const { session } = useAuth()
  const mine = session?.kind === 'volunteer' && session.member
  return <a className="btn btn-ghost btn-sm" href="/forms/membership" download><Icon name="download" size={16} />{mine ? m.myPdf : m.pdf}</a>
}
