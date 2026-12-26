import { sql } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest, Where } from 'payload'

import { audit } from './audit.ts'
import { certificatePrefix } from './certificate.ts'
import { randomCode, sign, verifySigned } from './crypto.ts'
import { bilingualHtml, sendMailSafe, siteUrl } from './mail.ts'
import { href } from '../site/i18n.ts'

/**
 * Attendance rules (owner decision):
 * - each accepted volunteer has a personal QR code, shown in their account on the event day only;
 * - a team member scanning it in /admin/scan = attendance approved (nothing else to confirm);
 * - at the end of the day (daily job, or the "finish the activity" button in the dashboard, the mission or the scanner) every scanned volunteer is
 *   credited the opportunity's full predefined hours, gets a certificate code, and the opportunity is
 *   archived (state "finished"): QR codes and the scanner disappear for it.
 */
export const SCAN_OPENS_BEFORE_MS = 3 * 60 * 60 * 1000
export const SCAN_CLOSES_AFTER_MS = 3 * 60 * 60 * 1000
export const QR_SHOWN_BEFORE_MS = 12 * 60 * 60 * 1000

export const attendanceToken = (applicationId: number | string) => `AJF1.${applicationId}.${sign(`att:${applicationId}`)}`

export function readAttendanceToken(raw: string) {
  const m = raw.trim().match(/^AJF1\.(\d+)\.([A-Za-z0-9_-]{16})$/)
  if (!m || !verifySigned(`att:${m[1]}`, m[2]!)) return null
  return Number(m[1])
}

type Opp = { id: number; startsAt: string; endsAt: string; hours: number; state?: string | null; title?: string }
export const scanWindowOpen = (opp: Pick<Opp, 'startsAt' | 'endsAt'>, now = Date.now()) =>
  now >= new Date(opp.startsAt).getTime() - SCAN_OPENS_BEFORE_MS && now <= new Date(opp.endsAt).getTime() + SCAN_CLOSES_AFTER_MS
export const qrVisible = (opp: Pick<Opp, 'startsAt' | 'endsAt' | 'state'>, now = Date.now()) =>
  opp.state !== 'finished' && now >= new Date(opp.startsAt).getTime() - QR_SHOWN_BEFORE_MS && now <= new Date(opp.endsAt).getTime() + SCAN_CLOSES_AFTER_MS

export type ScanResult =
  | { ok: true; volunteerName: string; opportunity: string; already: boolean }
  | { ok: false; reason: 'invalid' | 'notFound' | 'notAccepted' | 'wrongEvent' | 'outsideWindow' | 'closed' }

export async function scanAttendance(req: PayloadRequest, token: string, opportunityId?: number): Promise<ScanResult> {
  let id = readAttendanceToken(token)
  // Manual fallback in the scanner: the application reference (AJF-26-XXXXXX), typed by a team member.
  if (!id && /^AJF-\d{2}-[A-Z0-9]{6}$/.test(token.trim().toUpperCase())) {
    const found = await req.payload.find({ collection: 'applications', overrideAccess: true, depth: 0, limit: 1, where: { reference: { equals: token.trim().toUpperCase() } } })
    id = (found.docs[0]?.id as number | undefined) ?? null
  }
  if (!id) return { ok: false, reason: 'invalid' }
  const app = await req.payload.findByID({ collection: 'applications', id, depth: 1, overrideAccess: true }).catch(() => null)
  if (!app) return { ok: false, reason: 'notFound' }
  const opp = app.opportunity as Opp | null
  if (!opp || typeof opp !== 'object') return { ok: false, reason: 'notFound' }
  if (opportunityId && opp.id !== opportunityId) return { ok: false, reason: 'wrongEvent' }
  if (app.status !== 'accepted') return { ok: false, reason: 'notAccepted' }
  if (opp.state === 'finished' || app.creditedAt) return { ok: false, reason: 'closed' }
  if (!scanWindowOpen(opp)) return { ok: false, reason: 'outsideWindow' }
  if (app.attendedAt) return { ok: true, volunteerName: app.volunteerName ?? '', opportunity: String(opp.title ?? ''), already: true }

  await req.payload.update({
    collection: 'applications', id, overrideAccess: true, req,
    data: { attendedAt: new Date().toISOString(), attendanceBy: (req.user as { id: number }).id },
  })
  await audit(req, { action: 'attendance.scanned', targetCollection: 'applications', targetId: id })
  return { ok: true, volunteerName: app.volunteerName ?? '', opportunity: String(opp.title ?? ''), already: false }
}

/**
 * Credits one scanned volunteer and gives the certificate its number (AJF-2027-0001) and its secret code (the QR).
 * One database statement that only succeeds while the hours are not credited yet: the button pressed twice, or
 * pressed while the evening job runs, can never credit twice or change a number already given. Two people
 * credited at the same moment may ask for the same number; the unique index refuses one, which tries again.
 */
async function creditOne(payload: Payload, app: { id: number | string; startsAt?: string | null }, hours: number) {
  const prefix = certificatePrefix(app.startsAt)
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await payload.db.drizzle.execute(sql`
        UPDATE "applications" SET "hours_credited" = ${hours}, "credited_at" = now(), "updated_at" = now(), "certificate_code" = ${randomCode(10)},
          "certificate_number" = ${prefix} || (
            SELECT lpad(n::text, greatest(4, length(n::text)), '0') FROM (
              SELECT coalesce(max(substring("certificate_number" FROM 10)::int), 0) + 1 AS n FROM "applications" WHERE "certificate_number" LIKE ${`${prefix}%`}
            ) AS next)
        WHERE "id" = ${Number(app.id)} AND "attended_at" IS NOT NULL AND "credited_at" IS NULL
        RETURNING "certificate_code" AS code`)
      return ((res as unknown as { rows: { code: string }[] }).rows[0]?.code) ?? null
    } catch (err) {
      const e = err as { code?: string; cause?: { code?: string } }
      if ((e.code ?? e.cause?.code) !== '23505' || attempt >= 12) throw err
      await new Promise((r) => setTimeout(r, 15 * attempt * Math.random()))
    }
  }
}

/**
 * Credits hours and archives one opportunity. Safe to run again. Everything is saved first and the e-mails go last,
 * so a slow e-mail service can never leave an activity half credited.
 */
export async function closeOpportunity(payload: Payload, opportunityId: number, req?: PayloadRequest) {
  const opp = (await payload.findByID({ collection: 'opportunities', id: opportunityId, depth: 0, overrideAccess: true, locale: 'ar' })) as unknown as Opp
  const { docs } = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 0, limit: 1000, pagination: false,
    where: { and: [{ opportunity: { equals: opportunityId } }, { attendedAt: { exists: true } }, { creditedAt: { exists: false } }] },
  })
  const thanks: { app: (typeof docs)[number]; code: string }[] = []
  for (const app of docs) {
    const code = await creditOne(payload, { id: app.id, startsAt: app.opportunityTitle?.startsAt ?? opp.startsAt }, opp.hours)
    if (code) thanks.push({ app, code })
  }
  const credited = thanks.length
  // Totals for everyone credited at this event (also repairs an interrupted earlier run).
  const creditedApps = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 0, limit: 1000, pagination: false,
    where: { and: [{ opportunity: { equals: opportunityId } }, { creditedAt: { exists: true } }] },
  })
  const volunteers = new Set(creditedApps.docs.map((a) => Number((a.volunteer as { id?: number })?.id ?? a.volunteer)).filter(Boolean))
  for (const id of volunteers) await recomputeHours(payload, id)
  if (opp.state !== 'finished')
    await payload.update({ collection: 'opportunities', id: opportunityId, overrideAccess: true, data: { state: 'finished', archivedAt: new Date().toISOString() } as never })
  await audit(req, { payload, action: 'event.closed', targetCollection: 'opportunities', targetId: opportunityId, summary: `credited ${credited} × ${opp.hours} h` })
  for (const { app, code } of thanks) {
    const volunteerId = Number((app.volunteer as { id?: number })?.id ?? app.volunteer)
    const volunteer = volunteerId ? await payload.findByID({ collection: 'volunteers', id: volunteerId, depth: 0, overrideAccess: true }).catch(() => null) : null
    if (volunteer?.email)
      await sendMailSafe(payload.logger, {
        to: volunteer.email,
        subject: 'شكرًا لمشاركتك – شهادتك جاهزة / Merci – votre attestation est prête',
        html: bilingualHtml(
          { title: app.opportunityTitle?.ar ?? 'شكرًا', lines: [`احتُسبت لك ${opp.hours} ساعة تطوع. شهادتك متاحة الآن.`] },
          { title: app.opportunityTitle?.fr ?? 'Merci', lines: [`${opp.hours} h de bénévolat vous ont été créditées. Votre attestation est disponible.`] },
          { url: `${siteUrl()}/ar/certificate/${code}`, urlFr: `${siteUrl()}${href('fr', 'certificate', code)}`, ar: 'عرض الشهادة', fr: 'Voir l’attestation' },
        ),
      })
  }
  return { credited, hours: opp.hours }
}

/** What the "finish the activity" button needs to know: accepted, present, and present but not credited yet. */
export async function attendanceSummary(payload: Payload, opportunityId: number) {
  const n = (where: Where) => payload.count({ collection: 'applications', overrideAccess: true, where: { and: [{ opportunity: { equals: opportunityId } }, where] } }).then((r) => r.totalDocs)
  const [accepted, present, waiting] = await Promise.all([
    n({ status: { equals: 'accepted' } }), n({ attendedAt: { exists: true } }), n({ and: [{ attendedAt: { exists: true } }, { creditedAt: { exists: false } }] }),
  ])
  return { accepted, present, waiting }
}

export async function recomputeHours(payload: Payload, volunteerId: number) {
  const { docs } = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 0, limit: 10000, pagination: false,
    where: { and: [{ volunteer: { equals: volunteerId } }, { hoursCredited: { exists: true } }] },
  })
  const total = docs.reduce((s, d) => s + (d.hoursCredited ?? 0), 0)
  await payload.update({ collection: 'volunteers', id: volunteerId, overrideAccess: true, data: { totalHours: total }, context: { system: true } })
  return total
}

/** End of day: every opportunity that has ended and is not archived yet. */
export async function closeEndedOpportunities(payload: Payload) {
  const { docs } = await payload.find({
    collection: 'opportunities', overrideAccess: true, depth: 0, limit: 200, pagination: false,
    where: { and: [{ endsAt: { less_than: new Date().toISOString() } }, { state: { not_equals: 'finished' } }] },
  })
  const results = []
  for (const o of docs) results.push({ id: o.id, ...(await closeOpportunity(payload, o.id as number)) })
  return results
}
