import type { EmailAdapter } from 'payload'

/**
 * E-mail through Resend's HTTP API (no extra package). Set the two variables below and redeploy: every
 * message starts working (address confirmation, registration, acceptance, membership, password reset).
 * Without them nothing is sent, and new volunteers cannot confirm their address by themselves.
 *   RESEND_API_KEY=re_…            (Resend > API keys; the sending domain must be verified there)
 *   MAIL_FROM="AJF CASA <no-reply@your-domain>"
 *                                  Not onboarding@resend.dev: Resend delivers from it to the account owner's own
 *                                  address only and answers 403 for everyone else, so no volunteer gets anything.
 *                                  While it is set, the team's messages go to one address: lib/adminRecipients.ts.
 *   RESEND_BASE_URL=…             (optional, same name as in Resend's own tools; only for tests)
 *   ADMIN_NOTIFY_EMAIL=…          (optional: one more address for the team's notices, added to the two in lib/adminRecipients.ts)
 */
export const mailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim() && process.env.MAIL_FROM?.trim())

/** The sender is Resend's shared test address: only the owner of the Resend account can receive anything. */
export const mailTestSender = () => {
  const from = process.env.MAIL_FROM ?? ''
  return /@([a-z0-9-]+\.)*resend\.dev["'\s]*$/i.test(from.match(/<([^<>]*)>/)?.[1] ?? from)
}

/** Messages can reach everyone: configured, with a real sender. */
export const mailReady = () => mailConfigured() && !mailTestSender()

/** Refused because of the settings (key, sender, domain): trying again later cannot help, the settings must change. */
export const isMailSetupError = (e: unknown) => /^Resend (401|403):/.test(String((e as Error | null)?.message ?? ''))

export async function sendMail(msg: { to: string | string[]; subject: string; html: string; text?: string; replyTo?: string; attachments?: { filename: string; content: string }[]; timeoutMs?: number }) {
  if (!mailConfigured()) return { skipped: true as const }
  const base = (process.env.RESEND_BASE_URL?.trim() || 'https://api.resend.com').replace(/\/+$/, '')
  const res = await fetch(`${base}/emails`, {
    method: 'POST',
    signal: AbortSignal.timeout(msg.timeoutMs ?? 8000), // a slow provider must not hold up the page
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM!.trim(), to: msg.to, subject: msg.subject, html: msg.html, text: msg.text, reply_to: msg.replyTo, attachments: msg.attachments }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return { skipped: false as const }
}

/** Never lets an e-mail problem break the action that triggered it. */
export async function sendMailSafe(logger: { error: (o: object) => void }, msg: Parameters<typeof sendMail>[0]) {
  try {
    return await sendMail(msg)
  } catch (err) {
    logger.error({ err, msg: `mail not sent: ${msg.subject}` })
    return { skipped: true as const }
  }
}

/** Payload's own e-mails (password reset) use the same provider when configured. */
export const resendAdapter = (): EmailAdapter | undefined => {
  if (!mailConfigured()) return undefined
  const from = process.env.MAIL_FROM!.trim()
  const m = from.match(/^(.*)<(.+)>$/)
  return () => ({
    name: 'resend-http',
    defaultFromAddress: (m?.[2] ?? from).trim(),
    defaultFromName: (m?.[1] ?? 'AJF CASA').trim().replace(/^"|"$/g, '') || 'AJF CASA',
    sendEmail: async (message) => {
      await sendMail({ to: message.to as string, subject: String(message.subject ?? ''), html: String(message.html ?? message.text ?? '') })
    },
  })
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Simple bilingual message: Arabic block (RTL) then French block. */
export function bilingualHtml(ar: { title: string; lines: string[] }, fr: { title: string; lines: string[] }, link?: { url: string; urlFr?: string; ar: string; fr: string }) {
  const block = (dir: 'rtl' | 'ltr', t: { title: string; lines: string[] }, label?: string, url?: string) => `
    <div dir="${dir}" style="font-family:Arial,sans-serif;text-align:${dir === 'rtl' ? 'right' : 'left'};margin:0 0 24px">
      <h2 style="color:#1B6B3D;margin:0 0 12px">${esc(t.title)}</h2>
      ${t.lines.map((l) => `<p style="margin:0 0 8px;color:#14231A">${esc(l)}</p>`).join('')}
      ${url && label ? `<p><a href="${esc(url)}" style="background:#1B6B3D;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;display:inline-block">${esc(label)}</a></p>` : ''}
    </div>`
  return `<div style="max-width:560px;margin:auto;padding:16px">${block('rtl', ar, link?.ar, link?.url)}<hr style="border:none;border-top:1px solid #ddd;margin:16px 0">${block('ltr', fr, link?.fr, link?.urlFr ?? link?.url)}
    <p style="font-family:Arial,sans-serif;color:#777;font-size:12px">جمعية شباب المستقبل · Association Jeunesse de Futur</p></div>`
}

/** The contact form as an e-mail for the team. Everything typed by the visitor is escaped. */
export function contactHtml(f: { name: string; subject: string; message: string }, attachment?: string) {
  const row = (label: string, value: string) => `<p style="margin:0 0 8px"><b>${label}:</b> <bdi>${esc(value)}</bdi></p>`
  return `<div dir="rtl" style="max-width:600px;margin:auto;padding:16px;font-family:Arial,sans-serif;color:#14231A;text-align:right">
    <h2 style="color:#1B6B3D;margin:0 0 12px">رسالة من الموقع / Message du site</h2>
    ${row('الاسم / Nom', f.name)}${row('الموضوع / Objet', f.subject)}${attachment ? row('المرفق / Pièce jointe', attachment) : ''}
    <div dir="auto" style="white-space:pre-wrap;margin:12px 0;padding:12px 14px;background:#F4EFE5;border-radius:10px;overflow-wrap:anywhere">${esc(f.message)}</div>
    <p style="color:#777;font-size:12px">كُتبت هذه الرسالة في نموذج عمومي ولم يُتحقق من هوية صاحبها. لا تفتح مرفقًا لا تتوقعه. / Formulaire public, expéditeur non vérifié : n’ouvrez pas une pièce jointe inattendue.</p></div>`
}

/** Sender name and address as configured, for the dashboard (never the key). */
export const mailSender = () => (mailConfigured() ? process.env.MAIL_FROM!.trim() : null)

export const siteUrl = () => (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/+$/, '')
