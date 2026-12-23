import config from '@payload-config'
import { getPayload } from 'payload'

import { getVolunteerRules } from '@/globals/VolunteerSettings'
import { hasRole } from '@/lib/access'
import { audit } from '@/lib/audit'
import { readMemberToken } from '@/lib/memberCard'
import { renderMemberFile } from '@/lib/memberFile'

export const dynamic = 'force-dynamic'

const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' }

/**
 * /member/<signed token> — opened by scanning a member card QR, or from the membership queue.
 * Only a signed-in admin or volunteer manager sees the file; others are sent to the admin sign-in
 * and come back here. Every opening is written to the audit log.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const id = readMemberToken(decodeURIComponent(token))
  if (!id) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const here = new URL(request.url)
  if (!user || (user as { collection?: string }).collection !== 'users') {
    return Response.redirect(new URL(`/admin/login?redirect=${encodeURIComponent(here.pathname)}`, here), 303)
  }
  if (!hasRole(user, 'admin', 'volunteerManager')) return new Response('Réservé aux responsables bénévoles / مخصص لمسؤولي التطوع', { status: 403, headers })

  const v = await payload.findByID({ collection: 'volunteers', id, depth: 1, overrideAccess: true, disableErrors: true })
  if (!v) return new Response('Not found', { status: 404, headers })
  const req = { payload, user } as never
  await audit(req, { action: 'membership.fileViewed', targetCollection: 'volunteers', targetId: id, summary: 'member file (QR / queue)' })

  const cookieLang = /(?:^|;\s*)payload-lng=(fr|ar)/.exec(request.headers.get('cookie') ?? '')?.[1]
  const lang = (here.searchParams.get('lang') ?? cookieLang) === 'fr' ? 'fr' : 'ar'
  const rules = await getVolunteerRules(payload)
  const html = renderMemberFile(v as never, { lang, canDecide: true, adminUrl: `/admin/collections/volunteers/${id}`, idEnabled: rules.collectNationalId })
  return new Response(html, { headers })
}
