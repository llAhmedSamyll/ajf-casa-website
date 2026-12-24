import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

import { getVolunteerRules } from '../globals/VolunteerSettings.ts'
import { hasRole } from './access.ts'
import { audit } from './audit.ts'
import { readMemberToken } from './memberCard.ts'
import { hasMembershipFile } from './volunteerProfile.ts'

export const htmlHeaders = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' }

type Loaded = { ok: true; payload: Payload; volunteer: Record<string, unknown> & { id: number }; lang: 'ar' | 'fr'; idEnabled: boolean } | { ok: false; response: Response }

/**
 * Shared gate for the member pages (/member/<token|id> and /member/<token|id>/form): signed member
 * card token or record number, signed-in admin / volunteer manager only (others go to the admin
 * sign-in and come back), audit entry for every opening.
 */
export async function loadMember(request: Request, token: string, what: string): Promise<Loaded> {
  let raw = ''
  try {
    raw = decodeURIComponent(token)
  } catch {
    raw = ''
  }
  const id = readMemberToken(raw) ?? (/^\d{1,9}$/.test(raw) ? Number(raw) : null)
  if (!id) return { ok: false, response: new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } }) }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const here = new URL(request.url)
  if (!user || (user as { collection?: string }).collection !== 'users') {
    return { ok: false, response: Response.redirect(new URL(`/admin/login?redirect=${encodeURIComponent(here.pathname + here.search)}`, here), 303) }
  }
  if (!hasRole(user, 'admin', 'volunteerManager')) return { ok: false, response: new Response('Réservé aux responsables bénévoles / مخصص لمسؤولي التطوع', { status: 403, headers: htmlHeaders }) }

  const volunteer = await payload.findByID({ collection: 'volunteers', id, depth: 1, overrideAccess: true, disableErrors: true })
  if (!volunteer) return { ok: false, response: new Response('Not found', { status: 404, headers: htmlHeaders }) }
  // Member file and official form exist only for people who sent the membership form. A plain
  // volunteer account has no member file and no membership QR, whatever link or code is tried.
  if (!hasMembershipFile((volunteer as { memberStatus?: unknown }).memberStatus))
    return { ok: false, response: new Response('لا يوجد ملف انخراط لهذا الحساب (متطوع فقط). / Aucun dossier d’adhésion pour ce compte (bénévole uniquement).', { status: 404, headers: htmlHeaders }) }
  await audit({ payload, user } as never, { action: 'membership.fileViewed', targetCollection: 'volunteers', targetId: id, summary: what })

  const cookieLang = /(?:^|;\s*)payload-lng=(fr|ar)/.exec(request.headers.get('cookie') ?? '')?.[1]
  const lang = (here.searchParams.get('lang') ?? cookieLang) === 'fr' ? 'fr' : 'ar'
  const rules = await getVolunteerRules(payload)
  return { ok: true, payload, volunteer: volunteer as never, lang, idEnabled: rules.collectNationalId }
}
