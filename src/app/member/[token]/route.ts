import { htmlHeaders, loadMember } from '@/lib/memberAccess'
import { renderMemberFile } from '@/lib/memberFile'

export const dynamic = 'force-dynamic'

/**
 * /member/<signed token | id> — the member file, opened by scanning a member card QR, from the
 * membership queue or a volunteer record. ?print=1 opens the print / save-as-PDF dialog at once.
 * The official form replica is at /member/<token | id>/form.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const m = await loadMember(request, token, 'member file (QR / queue / record)')
  if (!m.ok) return m.response
  const html = renderMemberFile(m.volunteer as never, {
    lang: m.lang, canDecide: true, adminUrl: `/admin/collections/volunteers/${m.volunteer.id}`, idEnabled: m.idEnabled, formUrl: `/member/${token}/form`,
  })
  return new Response(html, { headers: htmlHeaders })
}
