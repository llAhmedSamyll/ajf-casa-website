import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import QRCode from 'qrcode'

import { DeleteAccount, LogoutButton, WithdrawButton } from '@/site/components/account'
import { MembershipFile } from '@/site/components/MembershipFile'
import { Icon } from '@/site/components/Icons'
import { ta } from '@/site/accountDictionary'
import { payloadClient } from '@/site/data'
import { formatDate, formatNumber, href, isLang } from '@/site/i18n'
import { currentVolunteer } from '@/site/volunteer'
import { attendanceToken, qrVisible } from '@/lib/attendance'
import { missingProfileFields } from '@/lib/officialForm'
import { memberUrl } from '@/lib/memberCard'
import { optionalInternalPath } from '@/lib/safeRedirect'
import { getVolunteerRules } from '@/globals/VolunteerSettings'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export default async function Account({ params, searchParams }: Props) {
  const { lang } = await params
  const q = await searchParams
  if (!isLang(lang)) notFound()
  const me = await currentVolunteer()
  if (!me) redirect(`${href(lang, 'account', 'login')}?next=${encodeURIComponent(href(lang, 'account'))}`)
  const t = ta(lang)
  const payload = await payloadClient()
  const { docs: apps } = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 1, limit: 100, sort: '-createdAt', locale: lang,
    where: { volunteer: { equals: me.id } },
  })
  const rules = await getVolunteerRules(payload)
  const missing = missingProfileFields(me as never, { requireId: rules.collectNationalId })
  const status = String(me.memberStatus ?? 'applicant')
  const submittedOrMore = ['pending', 'member', 'former'].includes(status)
  const isMember = status === 'member'
  const labels = t.profile as unknown as Record<string, string>
  const certificates = apps.filter((a) => a.certificateCode)
  const notice = one(q.notice)
  const ref = one(q.ref)
  // Return address after the profile step: internal same-language path only, else no "back" link.
  const back = optionalInternalPath(one(q.next), { prefix: `/${lang}/` })
  const attendedAny = apps.some((a) => a.attendedAt)
  const steps = [
    { label: t.flow.step1, done: submittedOrMore },
    { label: t.flow.step2, done: isMember || status === 'former' },
    { label: t.flow.step3, done: apps.length > 0 },
    { label: t.flow.step4, done: attendedAny },
  ]
  const current = steps.findIndex((s) => !s.done)
  const profileHref = `${href(lang, 'account', 'profile')}${back ? `?next=${encodeURIComponent(back)}` : ''}`
  const cta = status === 'applicant' ? { href: profileHref, label: t.flow.fill }
    : status === 'rejected' ? { href: profileHref, label: t.flow.fix }
    : isMember ? (back ? { href: back, label: t.flow.back } : { href: href(lang, 'volunteer'), label: t.flow.browse })
    : null
  // Member card: a signed link to the member file, opened only by the association team.
  const memberQr = isMember
    ? await QRCode.toString(memberUrl(me.id), { type: 'svg', margin: 1, errorCorrectionLevel: 'Q', color: { dark: '#0F3D24', light: '#FFFFFF' } })
    : null
  const title = (a: (typeof apps)[number]) => (lang === 'fr' ? a.opportunityTitle?.fr : a.opportunityTitle?.ar) || a.reference

  const rows = await Promise.all(apps.map(async (a) => {
    const opp = typeof a.opportunity === 'object' && a.opportunity ? a.opportunity : null
    const showQr = a.status === 'accepted' && !a.attendedAt && opp && qrVisible(opp)
    const qr = showQr ? await QRCode.toString(attendanceToken(a.id), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } }) : null
    const canWithdraw = ['submitted', 'reviewing', 'waitlisted', 'accepted'].includes(a.status) && !a.attendedAt && opp?.state !== 'finished'
    return { a, opp, qr, canWithdraw }
  }))

  return (
    <>
      <section className="page-hero">
        <div className="container account-head">
          <div>
            <h1>{t.dash.hello(me.firstName || me.fullName || '')}</h1>
            <p className="muted">
              <span className="chip">{t.dash.member[status] ?? status}</span>
            </p>
          </div>
          <LogoutButton lang={lang} />
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <ul className="stats" style={{ listStyle: 'none', margin: '0 0 28px', padding: 0 }}>
            <li className="stat"><span className="stat-value">{formatNumber(lang, me.totalHours ?? 0)}</span><span className="stat-label">{t.dash.hours}</span></li>
            <li className="stat"><span className="stat-value">{formatNumber(lang, apps.length)}</span><span className="stat-label">{t.dash.applications}</span></li>
            <li className="stat"><span className="stat-value">{formatNumber(lang, certificates.length)}</span><span className="stat-label">{t.dash.certificates}</span></li>
          </ul>

          {notice && (
            <p className="flow-banner" role="status">
              <Icon name="check" size={20} />
              <span>{notice === 'welcome' ? t.flow.welcome : notice === 'saved' ? t.flow.saved : notice === 'submitted' ? t.flow.submitted : notice === 'applied' ? t.flow.applied(ref) : ''}</span>
            </p>
          )}

          {isMember && memberQr ? (
            <section className="member-card" aria-labelledby="member-card-title">
              <div className="member-card-qr" role="img" aria-label={t.flow.memberTitle} dangerouslySetInnerHTML={{ __html: memberQr }} />
              <div className="member-card-info">
                <span className="member-card-badge"><Icon name="check" size={16} />{t.dash.member.member}</span>
                <h2 id="member-card-title">{t.flow.memberTitle}</h2>
                <p className="member-card-name">{me.fullName}</p>
                {me.membershipDecidedAt && <p className="muted">{t.flow.memberSince} {formatDate(lang, me.membershipDecidedAt)}{me.feePaidYear ? ` · ${me.feePaidYear}` : ''}</p>}
                <p>{t.flow.memberText}</p>
              </div>
            </section>
          ) : (
            <section className={`membership-state is-${status}`} aria-labelledby="membership-state-title">
              <Icon name={status === 'pending' ? 'clock' : status === 'rejected' ? 'close' : 'shield'} size={26} />
              <div>
                <h2 id="membership-state-title">{status === 'pending' ? t.flow.pendingTitle : status === 'rejected' ? t.flow.rejectedTitle : t.flow.applicantTitle}</h2>
                <p>{status === 'pending' ? t.flow.pendingText : status === 'rejected' ? t.flow.rejectedText : t.flow.applicantText}</p>
                {status === 'rejected' && me.membershipNote && <p className="membership-note">{me.membershipNote}</p>}
                {status === 'applicant' && missing.length > 0 && (
                  <p className="muted next-missing">{t.dash.missing} {missing.map((m) => labels[m === 'formConsent' ? 'consent' : m === 'guardianConsent' ? 'guardian' : m === 'priorMembershipName' ? 'which' : m === 'idDocType' ? 'idDocTypeL' : m] ?? m).join(lang === 'ar' ? '، ' : ', ')}</p>
                )}
                {cta && <p style={{ marginTop: 12 }}><Link className="btn btn-primary" href={cta.href}>{cta.label}</Link></p>}
              </div>
            </section>
          )}

          <section className="next-steps" aria-labelledby="next-steps-title">
            <h2 id="next-steps-title">{t.flow.nextTitle}</h2>
            <ol>
              {steps.map((s, i) => (
                <li key={s.label} className={s.done ? 'is-done' : i === current ? 'is-current' : ''} aria-current={i === current ? 'step' : undefined}>
                  <span className="step-dot" aria-hidden="true">{s.done ? <Icon name="check" size={16} /> : formatNumber(lang, i + 1)}</span>
                  <span>{s.label}{s.done && <span className="sr-only"> ({t.flow.done})</span>}</span>
                </li>
              ))}
            </ol>
            <div className="next-actions">
              {isMember && cta && <Link className="btn btn-primary" href={cta.href}>{cta.label}</Link>}
              <Link className="btn btn-ghost" href={href(lang, 'account', 'profile')}>{t.dash.profile}</Link>
            </div>
          </section>

          <MembershipFile lang={lang} status={{ filePhotos: me.filePhotos, fileIdCopy: me.fileIdCopy, fileForm: me.fileForm, feePaidYear: me.feePaidYear }} compact />

          <h2 id="applications" style={{ marginTop: 40 }}>{t.dash.myApplications}</h2>
          {rows.length === 0 ? (
            <p className="empty">{t.dash.none} <Link href={href(lang, 'volunteer')}>{t.dash.browse}</Link></p>
          ) : (
            <ul className="app-list">
              {rows.map(({ a, opp, qr, canWithdraw }) => (
                <li key={a.id} className={`app-card ${ref && a.reference === ref ? 'is-new' : ''}`}>
                  <div className="app-main">
                    <h3>{opp?.slug ? <Link href={href(lang, 'volunteer', opp.slug)}>{title(a)}</Link> : title(a)}</h3>
                    <ul className="meta">
                      <li><Icon name="calendar" />{formatDate(lang, a.opportunityTitle?.startsAt ?? opp?.startsAt)}</li>
                      <li>{t.dash.reference}: <bdi dir="ltr">{a.reference}</bdi></li>
                    </ul>
                    <p style={{ margin: '10px 0 0' }}>
                      <span className={`chip ${a.status === 'accepted' ? 'chip-open' : a.status === 'rejected' || a.status === 'withdrawn' ? 'chip-closed' : 'chip-ongoing'}`}>{t.dash.status[a.status]}</span>
                      {a.hoursCredited ? <span className="chip chip-open" style={{ marginInlineStart: 8 }}>{t.dash.credited(a.hoursCredited)}</span> : null}
                    </p>
                    {a.attendedAt && !a.creditedAt && <p className="muted" style={{ marginTop: 8 }}>{t.dash.attended}</p>}
                    <div className="app-actions">
                      {a.certificateCode && <Link className="btn btn-primary btn-sm" href={href(lang, 'certificate', a.certificateCode)}>{t.dash.certificate}</Link>}
                      {canWithdraw && <WithdrawButton lang={lang} applicationId={a.id} />}
                    </div>
                  </div>
                  {qr && (
                    <div className="qr-card attendance-qr">
                      <strong>{t.dash.qrTitle}</strong>
                      <div className="qr" role="img" aria-label={t.dash.qrTitle} dangerouslySetInnerHTML={{ __html: qr }} />
                      <p>{t.dash.qrText}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          <details className="danger-zone">
            <summary>{t.dash.danger}</summary>
            <p className="muted">{t.dash.dangerText}</p>
            <DeleteAccount lang={lang} />
          </details>
        </div>
      </section>
    </>
  )
}
