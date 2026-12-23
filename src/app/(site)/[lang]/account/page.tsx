import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import QRCode from 'qrcode'

import { DeleteAccount, LogoutButton, WithdrawButton } from '@/site/components/account'
import { Icon } from '@/site/components/Icons'
import { ta } from '@/site/accountDictionary'
import { payloadClient } from '@/site/data'
import { formatDate, formatNumber, href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'
import { currentVolunteer } from '@/site/volunteer'
import { attendanceToken, qrVisible } from '@/lib/attendance'
import { missingProfileFields } from '@/lib/officialForm'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Account({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const me = await currentVolunteer()
  if (!me) redirect(`${href(lang, 'account', 'login')}?next=${encodeURIComponent(href(lang, 'account'))}`)
  const t = ta(lang)
  const payload = await payloadClient()
  const { docs: apps } = await payload.find({
    collection: 'applications', overrideAccess: true, depth: 1, limit: 100, sort: '-createdAt', locale: lang,
    where: { volunteer: { equals: me.id } },
  })
  const missing = missingProfileFields(me as never)
  const labels = t.profile as unknown as Record<string, string>
  const certificates = apps.filter((a) => a.certificateCode)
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
              <span className="chip">{t.dash.member[me.memberStatus ?? 'applicant']}</span>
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

          <div className={`notice ${me.profileComplete ? 'notice-info' : ''}`} style={{ marginBottom: 28 }}>
            <Icon name={me.profileComplete ? 'check' : 'users'} />
            <div>
              <p><strong>{me.profileComplete ? t.dash.completeDone : t.dash.completeTitle}</strong></p>
              {!me.profileComplete && <p>{t.dash.completeText} {missing.length > 0 && <>{t.dash.missing} {missing.map((m) => labels[m === 'formConsent' ? 'consent' : m === 'guardianConsent' ? 'guardian' : m === 'priorMembershipName' ? 'which' : m] ?? m).join('، ')}</>}</p>}
              <p style={{ marginTop: 10 }}><Link className="btn btn-primary btn-sm" href={href(lang, 'account', 'profile')}>{t.dash.profile}</Link></p>
            </div>
          </div>

          <h2>{t.dash.myApplications}</h2>
          {rows.length === 0 ? (
            <p className="empty">{t.dash.none} <Link href={href(lang, 'volunteer')}>{t.dash.browse}</Link></p>
          ) : (
            <ul className="app-list">
              {rows.map(({ a, opp, qr, canWithdraw }) => (
                <li key={a.id} className="app-card">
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
