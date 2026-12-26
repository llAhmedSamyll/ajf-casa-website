'use client'
import type { ReactNode } from 'react'

import { useAuth, useMemberHint } from '../authState.ts'
import { t } from '../dictionary.ts'
import type { Lang } from '../i18n.ts'
import { Icon } from './Icons.tsx'

/**
 * Downloads the membership form; the server decides from the session.
 *  - `own` («استمارتي PDF», in a member's account only): their own form with their registered answers. If the
 *    session has ended the server opens the sign-in page, never the blank form.
 *  - otherwise («الاستمارة PDF», for visitors): the blank form.
 */
export function MembershipPdf({ lang, own }: { lang: Lang; own?: boolean }) {
  const m = t(lang).volunteer.membership
  return own
    ? <a className="btn btn-ghost btn-sm" href={`/forms/membership?own=${lang}`}><Icon name="download" size={16} />{m.myPdf}</a>
    : <a className="btn btn-ghost btn-sm" href="/forms/membership" download><Icon name="download" size={16} />{m.pdf}</a>
}

/** Hides its content from a signed-in member (منخرط). The page itself is the same for everyone and stays cacheable. */
export function NotForMembers({ children }: { children: ReactNode }) {
  const { ready, session } = useAuth()
  const wasMember = useMemberHint()
  const member = ready ? session?.kind === 'volunteer' && session.member : wasMember
  return member ? null : children
}
