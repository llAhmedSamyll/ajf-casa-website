import { APIError, type Endpoint, type PayloadRequest } from 'payload'
import { timingSafeEqual } from 'node:crypto'
import QRCode from 'qrcode'

import { getVolunteerRules } from '../globals/VolunteerSettings.ts'
import { hasRole, isVolunteer } from '../lib/access.ts'
import { attendanceToken, closeEndedOpportunities, closeOpportunity, QR_SHOWN_BEFORE_MS, qrVisible, scanAttendance, scanWindowOpen } from '../lib/attendance.ts'
import { audit } from '../lib/audit.ts'
import { randomCode } from '../lib/crypto.ts'
import { bilingualHtml, mailConfigured, sendMailSafe, siteUrl } from '../lib/mail.ts'
import { deleteVolunteerData, runRetention } from '../lib/retention.ts'

const json = async (req: PayloadRequest) => {
  try {
    return ((await req.json?.()) ?? {}) as Record<string, unknown>
  } catch {
    return {}
  }
}
const err = (ar: string, fr: string, status = 400) => new APIError(`${ar} / ${fr}`, status)
const volunteerId = (req: PayloadRequest) => (isVolunteer(req.user) ? Number((req.user as { id: number }).id) : null)
/** Record numbers sent by the browser: positive whole numbers only. */
const recordId = (v: unknown) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,9}$/.test(v.trim()) ? Number(v) : NaN
  return Number.isSafeInteger(n) && n > 0 ? n : null
}
/** Constant-time comparison, so the cron secret cannot be guessed from response times. */
const sameSecret = (given: string | null, expected: string) => {
  if (!given) return false
  const a = Buffer.from(given), b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Public: what the registration and profile forms should offer. */
export const volunteerConfigEndpoint: Endpoint = {
  path: '/volunteer-config',
  method: 'get',
  handler: async (req) => {
    const rules = await getVolunteerRules(req.payload)
    return Response.json(
      { applicationsOpen: rules.applicationsOpen, collectNationalId: rules.collectNationalId, passwordResetByEmail: mailConfigured() },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  },
}

/** POST /api/applications/apply { opportunity, motivation } — signed-in volunteers only. */
export const applyEndpoint: Endpoint = {
  path: '/apply',
  method: 'post',
  handler: async (req) => {
    const vid = volunteerId(req)
    if (!vid) throw err('سجّل الدخول بحساب متطوع.', 'Connectez-vous avec votre compte bénévole.', 401)
    const body = await json(req)
    const oppId = recordId(body.opportunity)
    if (!oppId) throw err('فرصة غير محددة.', 'Mission non précisée.')

    const rules = await getVolunteerRules(req.payload)
    if (!rules.applicationsOpen) throw err('التقديم مغلق حاليًا.', 'Les candidatures sont fermées pour le moment.', 403)

    const volunteer = await req.payload.findByID({ collection: 'volunteers', id: vid, depth: 0, overrideAccess: true })
    if (volunteer.accountStatus === 'suspended') throw err('حسابك موقوف. تواصل مع الجمعية.', 'Votre compte est suspendu. Contactez l’association.', 403)
    if (volunteer.memberStatus !== 'member') {
      if (volunteer.memberStatus === 'pending')
        throw err('استمارة انخراطك في انتظار موافقة الجمعية (بعد أداء 100 درهم بالمقر). يمكنك التقديم بعد الموافقة.', 'Votre adhésion attend la validation de l’association (après paiement de 100 MAD au siège). Vous pourrez postuler ensuite.', 403)
      throw err('أرسل استمارة الانخراط أولًا. التقديم متاح للأعضاء المنخرطين.', 'Envoyez d’abord votre formulaire d’adhésion. Les candidatures sont réservées aux membres.', 403)
    }

    const opp = (await req.payload.findByID({ collection: 'opportunities', id: oppId, depth: 0, overrideAccess: true, locale: 'all' }).catch(() => null)) as
      | { id: number; title: { ar?: string; fr?: string }; published?: boolean; state?: string; startsAt: string; endsAt: string; hours: number; applyUntil?: string | null }
      | null
    const now = Date.now()
    if (!opp || !opp.published) throw err('الفرصة غير موجودة.', 'Mission introuvable.', 404)
    if (opp.state !== 'open' || new Date(opp.endsAt).getTime() < now || (opp.applyUntil && new Date(opp.applyUntil).getTime() < now))
      throw err('التسجيل في هذه الفرصة مغلق.', 'Les inscriptions à cette mission sont fermées.', 409)

    const existing = await req.payload.find({ collection: 'applications', overrideAccess: true, depth: 0, limit: 1, where: { and: [{ volunteer: { equals: vid } }, { opportunity: { equals: oppId } }] } })
    if (existing.docs[0]) return Response.json({ duplicate: true, application: { id: existing.docs[0].id, reference: existing.docs[0].reference, status: existing.docs[0].status } }, { status: 409 })

    const reference = `AJF-${new Date().getFullYear() % 100}-${randomCode(6)}`
    const application = await req.payload.create({
      collection: 'applications', overrideAccess: true, req,
      data: {
        reference, volunteer: vid, opportunity: oppId, status: 'submitted',
        volunteerName: volunteer.fullName ?? volunteer.email,
        motivation: typeof body.motivation === 'string' ? body.motivation.slice(0, 1500) : undefined,
        opportunityTitle: { ar: opp.title?.ar, fr: opp.title?.fr, startsAt: opp.startsAt, endsAt: opp.endsAt, hours: opp.hours },
      },
    })
    await audit(req, { action: 'application.submitted', targetCollection: 'applications', targetId: application.id, summary: reference })

    if (volunteer.email)
      await sendMailSafe(req.payload.logger, {
        to: volunteer.email,
        subject: `تم استلام طلبك ${reference} / Candidature reçue ${reference}`,
        html: bilingualHtml(
          { title: opp.title?.ar ?? '', lines: [`توصلنا بطلبك (المرجع ${reference}). سيراجعه فريق الجمعية ونخبرك بالقرار.`] },
          { title: opp.title?.fr ?? '', lines: [`Nous avons reçu votre candidature (référence ${reference}). L’équipe l’examinera et vous informera.`] },
          { url: `${siteUrl()}/ar/account`, ar: 'متابعة طلباتي', fr: 'Suivre mes candidatures' },
        ),
      })
    const site = await req.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
    const notify = rules.notifyEmail || process.env.ADMIN_NOTIFY_EMAIL || site.contactEmail
    if (notify)
      await sendMailSafe(req.payload.logger, {
        to: notify,
        subject: `طلب تطوع جديد ${reference} / Nouvelle candidature`,
        html: bilingualHtml(
          { title: 'طلب تطوع جديد', lines: [`${volunteer.fullName ?? ''} — ${opp.title?.ar ?? ''}`, `المرجع: ${reference}`] },
          { title: 'Nouvelle candidature', lines: [`${volunteer.fullName ?? ''} — ${opp.title?.fr ?? ''}`, `Référence : ${reference}`] },
          { url: `${siteUrl()}/admin/collections/applications/${application.id}`, ar: 'فتح الطلب', fr: 'Ouvrir la candidature' },
        ),
      })
    return Response.json({ application: { id: application.id, reference, status: 'submitted' } }, { status: 201 })
  },
}

/**
 * GET /api/applications/my-pass?opportunity=<id> — the signed-in volunteer's own application for one
 * event, shown on the event page: status, reference, and (accepted only, during the check-in window:
 * from 12 h before the start until 3 h after the end) the personal attendance QR code as SVG.
 * Never cached; nothing about other volunteers is returned.
 */
export const myPassEndpoint: Endpoint = {
  path: '/my-pass',
  method: 'get',
  handler: async (req) => {
    const headers = { 'Cache-Control': 'no-store, private' }
    const vid = volunteerId(req)
    if (!vid) return Response.json({ signedIn: false }, { headers })
    const opportunity = Number(new URL(req.url ?? 'http://x').searchParams.get('opportunity'))
    if (!Number.isInteger(opportunity) || opportunity <= 0) throw err('نشاط غير صالح.', 'Mission invalide.')
    const found = await req.payload.find({
      collection: 'applications', depth: 1, limit: 1, overrideAccess: true, sort: '-createdAt',
      where: { and: [{ volunteer: { equals: vid } }, { opportunity: { equals: opportunity } }] },
    })
    const app = found.docs[0]
    if (!app) return Response.json({ signedIn: true, application: null }, { headers })
    const opp = typeof app.opportunity === 'object' && app.opportunity ? app.opportunity : null
    const accepted = app.status === 'accepted'
    const showQr = Boolean(accepted && !app.attendedAt && opp && qrVisible(opp))
    const qr = showQr ? await QRCode.toString(attendanceToken(app.id), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } }) : null
    const qrFrom = opp ? new Date(new Date(opp.startsAt).getTime() - QR_SHOWN_BEFORE_MS).toISOString() : null
    return Response.json({
      signedIn: true,
      application: {
        id: app.id, reference: app.reference, status: app.status,
        attendedAt: app.attendedAt ?? null, certificateCode: app.certificateCode ?? null,
        eventState: opp?.state ?? null, qr, qrFrom: accepted && !app.attendedAt && opp?.state !== 'finished' && !showQr ? qrFrom : null,
        canWithdraw: ['submitted', 'reviewing', 'waitlisted', 'accepted'].includes(app.status) && !app.attendedAt && opp?.state !== 'finished',
      },
    }, { headers })
  },
}

/** POST /api/applications/withdraw { application } — the volunteer cancels before the event. */
export const withdrawEndpoint: Endpoint = {
  path: '/withdraw',
  method: 'post',
  handler: async (req) => {
    const vid = volunteerId(req)
    if (!vid) throw err('سجّل الدخول.', 'Connectez-vous.', 401)
    const appId = recordId((await json(req)).application)
    if (!appId) throw err('طلب غير موجود.', 'Candidature introuvable.', 404)
    const app = await req.payload.findByID({ collection: 'applications', id: appId, depth: 0, overrideAccess: true }).catch(() => null)
    if (!app || Number((app.volunteer as { id?: number })?.id ?? app.volunteer) !== vid) throw err('طلب غير موجود.', 'Candidature introuvable.', 404)
    if (app.attendedAt || app.creditedAt || app.status === 'withdrawn') throw err('لا يمكن إلغاء هذا الطلب.', 'Cette candidature ne peut plus être retirée.', 409)
    await req.payload.update({ collection: 'applications', id: app.id, overrideAccess: true, data: { status: 'withdrawn' } })
    await audit(req, { action: 'application.withdrawn', targetCollection: 'applications', targetId: app.id })
    return Response.json({ ok: true })
  },
}

/** POST /api/volunteers/delete-account { confirm: "DELETE" } — right to erasure, by the volunteer. */
export const deleteAccountEndpoint: Endpoint = {
  path: '/delete-account',
  method: 'post',
  handler: async (req) => {
    const vid = volunteerId(req)
    if (!vid) throw err('سجّل الدخول.', 'Connectez-vous.', 401)
    const { confirm } = await json(req)
    if (confirm !== 'DELETE') throw err('أكّد الحذف.', 'Confirmez la suppression.')
    await audit(req, { action: 'volunteer.deleted', targetCollection: 'volunteers', targetId: vid, summary: 'by the volunteer' })
    await deleteVolunteerData(req.payload, vid)
    const res = Response.json({ ok: true })
    res.headers.append('Set-Cookie', 'payload-token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax')
    return res
  },
}

/** POST /api/volunteers/request-edit — the volunteer asks to change their locked membership form. */
export const requestEditEndpoint: Endpoint = {
  path: '/request-edit',
  method: 'post',
  handler: async (req) => {
    const vid = volunteerId(req)
    if (!vid) throw err('سجّل الدخول.', 'Connectez-vous.', 401)
    const note = String((await json(req)).note ?? '').trim().slice(0, 600)
    const me = (await req.payload.findByID({ collection: 'volunteers', id: vid, depth: 0, overrideAccess: true })) as { editStatus?: string; fullName?: string; memberStatus?: string }
    if (!['pending', 'member', 'former'].includes(me.memberStatus ?? '')) return Response.json({ editStatus: 'open' }) // not submitted yet: nothing to unlock
    if (me.editStatus === 'approved') return Response.json({ editStatus: 'approved' })
    await req.payload.update({
      collection: 'volunteers', id: vid, overrideAccess: true,
      data: { editStatus: 'requested', editRequestNote: note || null, editRequestedAt: new Date().toISOString() } as never,
      req,
    })
    const rules = await getVolunteerRules(req.payload)
    const to = rules.notifyEmail || process.env.ADMIN_NOTIFY_EMAIL
    if (to) {
      await sendMailSafe(req.payload.logger, {
        to,
        subject: `طلب تعديل استمارة / Demande de modification — ${me.fullName ?? vid}`,
        html: bilingualHtml(
          { title: 'طلب تعديل استمارة الانخراط', lines: [`${me.fullName ?? ''} يطلب تعديل استمارته.`, note ? `السبب: ${note}` : ''].filter(Boolean) },
          { title: 'Demande de modification du formulaire', lines: [`${me.fullName ?? ''} demande à modifier son formulaire.`, note ? `Motif : ${note}` : ''].filter(Boolean) },
          { url: `${siteUrl()}/admin/collections/volunteers/${vid}`, ar: 'فتح الملف', fr: 'Ouvrir la fiche' },
        ),
      })
    }
    return Response.json({ editStatus: 'requested' })
  },
}

/**
 * POST /api/volunteers/:id/membership — team decision on a submitted form:
 * { decision: 'approve' | 'return', note?, feePaidYear? }. Runs through the normal update so the
 * hooks stamp who decided, audit it and e-mail the volunteer.
 */
export const membershipDecisionEndpoint: Endpoint = {
  path: '/:id/membership',
  method: 'post',
  handler: async (req) => {
    if (!hasRole(req.user, 'admin', 'volunteerManager')) throw err('غير مسموح.', 'Non autorisé.', 403)
    const id = recordId(req.routeParams?.id)
    const body = await json(req)
    const decision = body.decision
    if (!id || (decision !== 'approve' && decision !== 'return')) throw err('طلب غير صالح.', 'Requête invalide.')
    const note = String(body.note ?? '').trim().slice(0, 600)
    if (decision === 'return' && !note) throw err('اكتب ما يجب تصحيحه.', 'Indiquez ce qu’il faut corriger.')
    const year = Number(body.feePaidYear) || new Date().getFullYear()
    const doc = await req.payload.update({
      collection: 'volunteers', id, req, overrideAccess: false,
      data: (decision === 'approve' ? { memberStatus: 'member', feePaidYear: year } : { memberStatus: 'rejected', membershipNote: note }) as never,
    })
    return Response.json({ id: doc.id, memberStatus: (doc as { memberStatus?: string }).memberStatus })
  },
}

const attendanceTeam = (req: PayloadRequest) => hasRole(req.user, 'admin', 'volunteerManager')

/** GET /api/attendance/events — opportunities whose scan window is open now (for the scanner). */
export const attendanceEventsEndpoint: Endpoint = {
  path: '/attendance/events',
  method: 'get',
  handler: async (req) => {
    if (!attendanceTeam(req)) throw err('غير مسموح.', 'Non autorisé.', 403)
    const lang = req.searchParams.get('lang') === 'fr' ? 'fr' : 'ar'
    const { docs } = await req.payload.find({
      collection: 'opportunities', overrideAccess: true, depth: 0, limit: 50, pagination: false, locale: lang,
      where: { state: { not_equals: 'finished' } }, sort: 'startsAt',
    })
    const open = docs.filter((o) => scanWindowOpen(o as never))
    const events = await Promise.all(open.map(async (o) => {
      const [accepted, present] = await Promise.all([
        req.payload.count({ collection: 'applications', overrideAccess: true, where: { and: [{ opportunity: { equals: o.id } }, { status: { equals: 'accepted' } }] } }),
        req.payload.count({ collection: 'applications', overrideAccess: true, where: { and: [{ opportunity: { equals: o.id } }, { attendedAt: { exists: true } }] } }),
      ])
      return { id: o.id, title: o.title, startsAt: o.startsAt, endsAt: o.endsAt, hours: o.hours, accepted: accepted.totalDocs, present: present.totalDocs }
    }))
    return Response.json({ events }, { headers: { 'Cache-Control': 'no-store' } })
  },
}

/** POST /api/attendance/scan { code, opportunity } — scanning = attendance approved. */
export const attendanceScanEndpoint: Endpoint = {
  path: '/attendance/scan',
  method: 'post',
  handler: async (req) => {
    if (!attendanceTeam(req)) throw err('غير مسموح.', 'Non autorisé.', 403)
    const { code, opportunity } = await json(req)
    const result = await scanAttendance(req, String(code ?? '').slice(0, 512), recordId(opportunity) ?? undefined)
    return Response.json(result, { status: result.ok ? 200 : 422 })
  },
}

/** POST /api/attendance/close { opportunity } — end the day now: credit hours, issue certificates, archive. */
export const attendanceCloseEndpoint: Endpoint = {
  path: '/attendance/close',
  method: 'post',
  handler: async (req) => {
    if (!attendanceTeam(req)) throw err('غير مسموح.', 'Non autorisé.', 403)
    const opportunity = recordId((await json(req)).opportunity)
    if (!opportunity) throw err('نشاط غير صالح.', 'Mission invalide.')
    const result = await closeOpportunity(req.payload, opportunity, req)
    return Response.json(result)
  },
}

/**
 * GET /api/cron/daily — called by Vercel Cron every evening (vercel.json) with
 * "Authorization: Bearer <CRON_SECRET>". Credits hours of ended events, archives them, applies retention.
 */
export const dailyJobEndpoint: Endpoint = {
  path: '/cron/daily',
  method: 'get',
  handler: async (req) => {
    const secret = process.env.CRON_SECRET?.trim()
    const ok = Boolean(secret) && sameSecret(req.headers.get('authorization'), `Bearer ${secret}`)
    if (!ok && !hasRole(req.user, 'admin')) return Response.json({ error: 'unauthorized' }, { status: 401 })
    const closed = await closeEndedOpportunities(req.payload)
    const retention = await runRetention(req.payload)
    return Response.json({ closed, retention }, { headers: { 'Cache-Control': 'no-store' } })
  },
}
