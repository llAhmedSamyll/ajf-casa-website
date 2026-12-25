import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import QRCode from 'qrcode'

import { AccountTabs, ChangePassword, DeleteAccount, VerifyEmail, VolunteerProfileForm, WithdrawButton } from '@/site/components/account'
import { AccountHead } from '@/site/components/AccountHead'
import { HelpTip } from '@/components/HelpTip'
import { MembershipFile } from '@/site/components/MembershipFile'
import { Icon } from '@/site/components/Icons'
import { ViewFileLink } from '@/components/FileViewer'
import { ta } from '@/site/accountDictionary'
import { payloadClient } from '@/site/data'
import { formatDate, formatNumber, href, isLang } from '@/site/i18n'
import { currentVolunteer } from '@/site/volunteer'
import { attendanceToken, qrVisible } from '@/lib/attendance'
import { FORM_LOCKED_STATUSES, missingProfileFields } from '@/lib/officialForm'
import { memberUrl } from '@/lib/memberCard'
import { accountLayout, guardianConsentMissing, membershipNumber, volunteerProfileMissing } from '@/lib/volunteerProfile'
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
  const status = String(me.memberStatus ?? 'applicant')
  // Two separate roles on one account:
  //  - volunteer: everyone; needs only the simple volunteer profile to apply;
  //  - member (منخرط): optional, via the membership form + fee + approval. Only an approved member
  //    has the membership card QR and the member-file tabs.
  const profileMissing = volunteerProfileMissing(me as never)
  const guardianMissing = guardianConsentMissing(me as never)
  const layout = accountLayout({ memberStatus: status, profileMissing: profileMissing.length, applications: apps.length })
  const isMember = layout.memberCard
  const inMembership = layout.inMembership // form sent at least once (pending, member, rejected, former)
  const isVolunteer = layout.volunteer
  const missing = missingProfileFields(me as never, { requireId: rules.collectNationalId })
  const labels = t.profile as unknown as Record<string, string>
  const certificates = apps.filter((a) => a.certificateCode)
  const notice = one(q.notice)
  const ref = one(q.ref)
  const formLocked = FORM_LOCKED_STATUSES.includes(status) && me.editStatus !== 'approved'
  // Membership card: a signed link to the member file, opened only by the association team.
  // Generated for approved members only — never for a volunteer who is not a member.
  const memberQr = isMember
    ? await QRCode.toString(memberUrl(me.id), { type: 'svg', margin: 1, errorCorrectionLevel: 'Q', color: { dark: '#0F3D24', light: '#FFFFFF' } })
    : null
  const title = (a: (typeof apps)[number]) => (lang === 'fr' ? a.opportunityTitle?.fr : a.opportunityTitle?.ar) || a.reference

  // Event check-in codes (volunteering, per accepted application) — separate from the membership card.
  const rows = await Promise.all(apps.map(async (a) => {
    const opp = typeof a.opportunity === 'object' && a.opportunity ? a.opportunity : null
    const showQr = a.status === 'accepted' && !a.attendedAt && opp && qrVisible(opp)
    const qr = showQr ? await QRCode.toString(attendanceToken(a.id), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } }) : null
    const canWithdraw = ['submitted', 'reviewing', 'waitlisted', 'accepted'].includes(a.status) && !a.attendedAt && opp?.state !== 'finished'
    return { a, opp, qr, canWithdraw }
  }))

  /* ---------- Membership (only for people who sent the membership form) ---------- */
  const profileHref = href(lang, 'account', 'profile')
  const membershipSteps = [
    { label: t.flow.step1, done: ['pending', 'member', 'former'].includes(status) },
    { label: t.flow.step2, done: isMember || status === 'former' },
  ]
  const membershipState = (
    <section className={`membership-state is-${status}`} aria-labelledby="membership-state-title">
      <Icon name={status === 'pending' ? 'clock' : status === 'rejected' ? 'close' : status === 'member' ? 'check' : 'shield'} size={26} />
      <div>
        <h2 id="membership-state-title">{status === 'pending' ? t.flow.pendingTitle : status === 'rejected' ? t.flow.rejectedTitle : t.dash.member[status] ?? status}</h2>
        {status === 'pending' && <p>{t.flow.pendingText}</p>}
        {status === 'rejected' && <p>{t.flow.rejectedText}</p>}
        {status === 'rejected' && me.membershipNote && <p className="membership-note">{me.membershipNote}</p>}
        {isMember && me.membershipDecidedAt && <p className="muted">{t.flow.memberSince} {formatDate(lang, me.membershipDecidedAt)}{me.feePaidYear ? ` · ${me.feePaidYear}` : ''}</p>}
        {status === 'rejected' && missing.length > 0 && (
          <p className="muted next-missing">{t.dash.missing} {missing.map((m) => labels[m === 'formConsent' ? 'consent' : m === 'guardianConsent' ? 'guardian' : m === 'priorMembershipName' ? 'which' : m === 'idDocType' ? 'idDocTypeL' : m] ?? m).join(lang === 'ar' ? '، ' : ', ')}</p>
        )}
        <p style={{ marginTop: 12 }}><Link className={`btn ${status === 'rejected' ? 'btn-primary' : 'btn-ghost'}`} href={profileHref}>{status === 'rejected' ? t.flow.fix : t.dash.profile}</Link></p>
      </div>
    </section>
  )
  const membershipTab = (
    <>
      {membershipState}
      <section className="next-steps" aria-labelledby="membership-steps-title">
        <h2 id="membership-steps-title">{t.flow.nextTitle}</h2>
        <ol>
          {membershipSteps.map((s, i) => (
            <li key={s.label} className={s.done ? 'is-done' : i === membershipSteps.findIndex((x) => !x.done) ? 'is-current' : ''}>
              <span className="step-dot" aria-hidden="true">{s.done ? <Icon name="check" size={16} /> : formatNumber(lang, i + 1)}</span>
              <span>{s.label}{s.done && <span className="sr-only"> ({t.flow.done})</span>}</span>
            </li>
          ))}
        </ol>
      </section>
      <MembershipFile lang={lang} status={{ filePhotos: me.filePhotos, fileIdCopy: me.fileIdCopy, fileForm: me.fileForm, feePaidYear: me.feePaidYear }} compact pdf={isMember} />
    </>
  )
  const year = new Date().getFullYear()
  const feePaid = Number(me.feePaidYear) >= year
  const memberCardTab = memberQr && (
    <section className="member-card" aria-labelledby="member-card-title">
      <div className="member-card-qr" role="img" aria-label={t.flow.memberTitle} dangerouslySetInnerHTML={{ __html: memberQr }} />
      <div className="member-card-info">
        <span className="member-card-badge"><Icon name="check" size={16} />{t.dash.member.member}</span>
        <h2 id="member-card-title">{t.flow.memberTitle}</h2>
        <p className="member-card-name">{me.fullName}</p>
        <p className="member-card-no">{t.flow.memberNo} <bdi dir="ltr">{membershipNumber(me.id)}</bdi></p>
        {me.membershipDecidedAt && <p className="muted">{t.flow.memberSince} {formatDate(lang, me.membershipDecidedAt)}</p>}
        <p className="member-card-fee"><Icon name={feePaid ? 'check' : 'info'} size={16} /> {feePaid ? t.flow.feePaid(String(year)) : t.flow.feeDue(String(year))}</p>
        <p>{t.flow.memberText}</p>
      </div>
    </section>
  )

  /* ---------- Volunteer profile (every account) ---------- */
  const attendanceQr = (r: (typeof rows)[number]) => (
    <div className="qr-card attendance-qr">
      <strong>{t.dash.qrTitle}</strong>
      <div className="qr" role="img" aria-label={`${t.dash.qrTitle} — ${title(r.a)}`} dangerouslySetInnerHTML={{ __html: r.qr! }} />
      <p>{t.dash.qrText}</p>
    </div>
  )
  const activitiesTab = (
    <>
      <h2 id="applications">{t.dash.myApplications}</h2>
      {rows.length === 0 ? (
        <p className="empty">{t.dash.none} <Link href={href(lang, 'volunteer')}>{t.dash.browse}</Link></p>
      ) : (
        <ul className="app-list">
          {rows.map((r) => {
            const { a, opp, canWithdraw } = r
            return (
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
                    {a.certificateCode && <ViewFileLink className="btn btn-primary btn-sm" url={href(lang, 'certificate', a.certificateCode)} name={`${t.dash.certificate} — ${title(a)}`} kind="page" printable>{t.dash.certificate}</ViewFileLink>}
                    {canWithdraw && <WithdrawButton lang={lang} applicationId={a.id} />}
                  </div>
                </div>
                {r.qr && attendanceQr(r)}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
  const certificatesTab = (
    <>
      <h2 id="certificates">{t.tabs.certificates}</h2>
      {certificates.length === 0 ? (
        <p className="empty">{t.tabs.noCertificates}</p>
      ) : (
        <ul className="cert-list">
          {certificates.map((a) => (
            <li key={a.id} className="cert-item">
              <span className="icon-bubble tone-education"><Icon name="education" size={22} /></span>
              <div>
                <h3>{title(a)}</h3>
                <p className="muted">{formatDate(lang, a.opportunityTitle?.startsAt ?? a.creditedAt)}{a.hoursCredited ? ` · ${t.dash.credited(a.hoursCredited)}` : ''}</p>
              </div>
              <ViewFileLink className="btn btn-primary btn-sm" url={href(lang, 'certificate', a.certificateCode!)} name={`${t.dash.certificate} — ${title(a)}`} kind="page" printable>{t.tabs.certificateOpen}</ViewFileLink>
            </li>
          ))}
        </ul>
      )}
    </>
  )
  const meTab = <VolunteerProfileForm lang={lang} initial={me as never} locked={formLocked} />
  const settingsTab = (
    <>
      <ChangePassword lang={lang} />
      {layout.offerMembership && (
        <section className="join-card" aria-labelledby="join-title">
          <h2 id="join-title">{t.join.title} <HelpTip label={t.chooser.what}>{t.join.text}</HelpTip></h2>
          <Link className="btn btn-ghost btn-sm" href={profileHref}>{t.join.cta}</Link>
        </section>
      )}
      <details className="danger-zone">
        <summary>{t.dash.danger}</summary>
        <p className="muted">{t.dash.dangerText}</p>
        <DeleteAccount lang={lang} />
      </details>
    </>
  )

  // Which tabs, in which order, comes from accountLayout (lib/volunteerProfile.ts): the membership card
  // tab exists only for an approved member; a plain volunteer gets the volunteer profile only.
  const allTabs = {
    qr: { id: 'qr', label: t.tabs.qr, icon: 'idCard', content: memberCardTab },
    file: { id: 'file', label: t.tabs.file, icon: 'clipboard', content: membershipTab },
    membership: { id: 'membership', label: t.tabs.membership, icon: 'clipboard', content: membershipTab },
    activities: { id: 'activities', label: t.tabs.activities, icon: 'calendar', badge: apps.length, content: activitiesTab },
    certificates: { id: 'certificates', label: t.tabs.certificates, icon: 'award', badge: certificates.length, content: certificatesTab },
    me: { id: 'me', label: t.tabs.me, icon: 'user', content: meTab },
    settings: { id: 'settings', label: t.tabs.settings, icon: 'gear', content: settingsTab },
  }
  const tabs = layout.tabs.map((id) => allTabs[id])

  const chips = [
    ...(isVolunteer ? [t.roles.volunteer] : []),
    ...(isMember ? [t.roles.member] : inMembership ? [t.dash.member[status] ?? status] : []),
  ]

  return (
    <>
      <AccountHead
        lang={lang} name={me.firstName || me.fullName || ''} chips={chips}
        numbers={layout.showNumbers ? { hours: me.totalHours, applications: apps.length, certificates: certificates.length } : null}
      />

      <section className="section-tight">
        <div className="container">
          {notice && (
            <p className="flow-banner" role="status">
              <Icon name="check" size={20} />
              <span>{notice === 'welcome' ? t.flow.welcome : notice === 'saved' ? t.flow.saved : notice === 'submitted' ? t.flow.submitted : notice === 'applied' ? t.flow.applied(ref) : ''}</span>
            </p>
          )}
          {!me.emailVerifiedAt && <VerifyEmail lang={lang} email={me.email ?? ''} sentBefore={Boolean(me.emailVerificationSentAt)} />}
          {(profileMissing.length > 0 || guardianMissing) && (
            <p className="notice notice-info profile-missing"><Icon name="shield" /><span>{t.me.missing} {[...profileMissing.map((m) => ({ firstName: t.register.firstName, familyName: t.register.familyName, email: t.register.email, educationLevel: t.me.education, birthDate: t.me.birthDate, gender: t.me.gender })[m]), ...(guardianMissing ? [t.me.guardianShort] : [])].join(lang === 'ar' ? '، ' : ', ')} <a href="#tab-me">{t.apply.complete}</a></span></p>
          )}

          <AccountTabs label={t.tabs.label} tabs={tabs} />
        </div>
      </section>
    </>
  )
}
