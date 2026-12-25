import type { Payload } from 'payload'

import { sign, verifySigned } from './crypto.ts'
import { bilingualHtml, sendMail, siteUrl } from './mail.ts'

/**
 * Confirming the e-mail address (compulsory before joining any event). The link is a signed token tied to
 * the account AND the exact address, valid 48 hours; nothing secret is stored. Changing the address asks
 * for a new confirmation. Without Resend configured no link can be sent: the team can then confirm the
 * address by hand (recorded in the audit log), but nobody joins an event with an unconfirmed address.
 */
export const VERIFY_LINK_HOURS = 48
export const RESEND_WAIT_MS = 60_000

const payloadOf = (id: number | string, email: string, exp: number) => `verify-email:${id}:${email.trim().toLowerCase()}:${exp}`

export function verificationToken(id: number | string, email: string, now = Date.now()) {
  const exp = now + VERIFY_LINK_HOURS * 3_600_000
  return `AJFV1.${id}.${exp.toString(36)}.${sign(payloadOf(id, email, exp))}`
}

export function readVerificationToken(raw: unknown): { id: number; exp: number; signature: string } | null {
  const m = /^AJFV1\.(\d{1,9})\.([a-z0-9]{6,12})\.([\w-]{16})$/.exec(String(raw ?? '').trim())
  return m ? { id: Number(m[1]), exp: parseInt(m[2]!, 36), signature: m[3]! } : null
}

export type TokenCheck = 'ok' | 'expired' | 'invalid'
export function checkVerificationToken(token: { id: number; exp: number; signature: string }, email: string | null | undefined, now = Date.now()): TokenCheck {
  if (!email || !verifySigned(payloadOf(token.id, email, token.exp), token.signature)) return 'invalid'
  return token.exp >= now ? 'ok' : 'expired'
}

/** Sends the confirmation link. `welcome` = just registered (the message also says the account exists). Throws when sending fails. */
export async function sendVerificationMail(v: { id: number | string; email: string; firstName?: unknown }, { welcome = false } = {}) {
  const token = encodeURIComponent(verificationToken(v.id, v.email))
  const name = typeof v.firstName === 'string' && v.firstName.trim() ? v.firstName.trim() : ''
  return sendMail({
    to: v.email,
    subject: welcome ? 'أكّد بريدك لتفعيل حسابك / Confirmez votre e-mail' : 'تأكيد البريد الإلكتروني / Confirmation de votre e-mail',
    html: bilingualHtml(
      { title: name ? `مرحبًا ${name}` : 'مرحبًا', lines: [welcome ? 'تم إنشاء حسابك في جمعية شباب المستقبل. بقيت خطوة واحدة: أكّد بريدك الإلكتروني.' : 'اضغط الزر لتأكيد بريدك الإلكتروني.', `التأكيد إلزامي قبل المشاركة في أي نشاط. الرابط صالح لمدة ${VERIFY_LINK_HOURS} ساعة.`, 'إن لم تنشئ هذا الحساب فتجاهل الرسالة.'] },
      { title: name ? `Bonjour ${name}` : 'Bonjour', lines: [welcome ? 'Votre compte à l’Association Jeunesse de Futur est créé. Dernière étape : confirmez votre adresse e-mail.' : 'Cliquez sur le bouton pour confirmer votre adresse e-mail.', `La confirmation est obligatoire avant de participer à une mission. Le lien est valable ${VERIFY_LINK_HOURS} heures.`, 'Si vous n’avez pas créé ce compte, ignorez ce message.'] },
      { url: `${siteUrl()}/ar/account/verify?token=${token}`, urlFr: `${siteUrl()}/fr/account/verify?token=${token}`, ar: 'تأكيد بريدي', fr: 'Confirmer mon e-mail' },
    ),
  })
}

/** Which of these people have confirmed their address (for lists in the dashboard). */
export async function verifiedIds(payload: Payload, ids: number[]): Promise<Set<number>> {
  if (!ids.length) return new Set()
  const { docs } = await payload.find({
    collection: 'volunteers', overrideAccess: true, depth: 0, limit: 0, pagination: false,
    where: { and: [{ id: { in: ids } }, { emailVerifiedAt: { exists: true } }] }, select: { emailVerifiedAt: true },
  })
  return new Set(docs.map((d) => d.id as number))
}
