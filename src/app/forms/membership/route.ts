import config from '@payload-config'
import { REST_GET } from '@payloadcms/next/routes'
import { getPayload } from 'payload'

import { audit } from '@/lib/audit'
import { BLANK_FORM_FILE, filledForm, readBlankForm } from '@/lib/membershipPdf'

export const dynamic = 'force-dynamic'

const pdf = (body: Buffer, name: string) =>
  new Response(new Uint8Array(body), {
    headers: {
      'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}"`, 'Content-Length': String(body.length),
      // The same address gives different people different files: never kept by a browser or a cache in between.
      'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    },
  })

/**
 * GET /forms/membership — the «PDF» button of the membership form (Ahmed's decision, 2026-12-25):
 *  - not signed in, or signed in without being a member (منخرط): the blank form, to fill in and hand over;
 *  - signed-in member: the same form with their own registered answers in it.
 * «استمارتي PDF» in the member's account adds ?own=ar|fr: members only, so anyone else (a session that has ended,
 * say) is sent to the sign-in page instead of receiving a blank form.
 * There is no way to name another person: the record is always the one of the session, read with the
 * member's own rights (so the national ID stays masked, as everywhere in their account).
 */
export async function GET(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const own = new URL(request.url).searchParams.get('own')
  const notMember = async () => {
    if (!own) return pdf(await readBlankForm(), BLANK_FORM_FILE)
    const lang = own === 'fr' ? 'fr' : 'ar'
    return new Response(null, { status: 303, headers: { Location: user ? `/${lang}/account` : `/${lang}/account/login?next=/${lang}/account`, 'Cache-Control': 'no-store' } })
  }
  if (user?.collection !== 'volunteers') return notMember()
  const me = (await payload.findByID({ collection: 'volunteers', id: user.id, depth: 1, overrideAccess: false, user })) as unknown as Record<string, unknown> & { id: number }
  if (me.memberStatus !== 'member') return notMember()
  try {
    const file = await filledForm(me, await ownPhoto(request, me.photo))
    await audit({ payload, user } as never, { action: 'membership.formDownloaded', targetCollection: 'volunteers', targetId: me.id, summary: 'official form (PDF)' })
    return pdf(file, `ajf-casa-adhesion-${String(me.id).padStart(5, '0')}.pdf`)
  } catch (err) {
    // Never the blank form instead of the member's: that would look like lost data.
    payload.logger.error({ err, msg: 'membership form PDF failed' })
    return new Response('تعذّر إعداد الاستمارة. أعد المحاولة بعد قليل. / Impossible de préparer le formulaire. Réessayez dans un instant.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  }

  /** The member's photo, read through the normal private-file route, so its access rule applies here too. */
  async function ownPhoto(req: Request, photo: unknown) {
    const url = photo && typeof photo === 'object' ? (photo as { url?: string | null }).url : null
    const name = url ? decodeURIComponent(new URL(url, req.url).pathname.split('/').pop() ?? '') : ''
    if (!name) return null
    try {
      const target = new URL(`/api/volunteer-files/file/${encodeURIComponent(name)}`, req.url)
      // Same session, same origin checks: without these headers Payload ignores the session cookie.
      const headers = new Headers()
      for (const h of ['cookie', 'origin', 'sec-fetch-site']) if (req.headers.has(h)) headers.set(h, req.headers.get(h)!)
      const res = await REST_GET(config)(new Request(target, { headers }), { params: Promise.resolve({ slug: ['volunteer-files', 'file', name] }) })
      if (!res.ok) throw new Error(`photo ${res.status}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (err) {
      payload.logger.error({ err, msg: 'membership form PDF: photo left out' })
      return null
    }
  }
}
