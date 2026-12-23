import { htmlHeaders, loadMember } from '@/lib/memberAccess'
import { renderOfficialForm } from '@/lib/officialForm.html'

export const dynamic = 'force-dynamic'

/**
 * /member/<signed token | id>/form — the association's official membership form (2025-2026), as a
 * clean digital replica filled with the volunteer's answers, one A4 page. ?print=1 opens the
 * print / save-as-PDF dialog at once. Same access rules and audit as the member file.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const m = await loadMember(request, token, 'official form (replica)')
  if (!m.ok) return m.response
  return new Response(renderOfficialForm(m.volunteer as never, { memberUrl: `/member/${token}`, lang: m.lang }), { headers: htmlHeaders })
}
