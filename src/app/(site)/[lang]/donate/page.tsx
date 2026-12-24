import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'

import { PageHero, WhatsAppButton } from '@/site/components/Blocks'
import { BankDialog, CopyButton } from '@/site/components/client'
import { Icon } from '@/site/components/Icons'
import { getSettings, payloadClient } from '@/site/data'
import { t } from '@/site/dictionary'
import { formatDate, formatNumber, href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'
import { getPublicDonation } from '@/lib/donation'

/** Bank details must disappear the day a campaign ends (law 18.18): never serve this page from cache. */
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params
  if (!isLang(lang)) return {}
  return pageMeta(lang, { key: 'donate', title: t(lang).nav.donate, description: t(lang).donate.lead })
}

export default async function Donate({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const d = t(lang)
  const dn = d.donate
  const [s, donation] = await Promise.all([getSettings(lang), payloadClient().then((p) => getPublicDonation(p, lang))])

  const rows = donation
    ? ([
        [dn.holder, donation.accountHolder, false],
        [dn.bank, donation.bankName, false],
        ['RIB', donation.rib, true],
        ['IBAN', donation.iban, true],
        ['SWIFT / BIC', donation.swift, true],
      ] as const).filter(([, v]) => v)
    : []
  const copyAll = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
  const qr = donation?.rib
    ? await QRCode.toString(donation.rib.replace(/\s+/g, ''), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } })
    : null
  const outcomes = (s.donationOutcomes ?? []).filter((o) => o.label)

  const alternatives = (
    <div className="grid grid-3">
      <div className="contact-card">
        <span className="icon-bubble tone-solidarity"><Icon name="box" size={26} /></span>
        <span>
          <h3>{dn.inKind.title}</h3>
          <p>{dn.inKind.text}</p>
          <div style={{ marginTop: 12 }}><WhatsAppButton lang={lang} settings={s} text={dn.inKind.msg} className="btn btn-ghost btn-sm" /></div>
        </span>
      </div>
      <Link className="contact-card" href={href(lang, 'volunteer')}>
        <span className="icon-bubble tone-environment"><Icon name="hand" size={26} /></span>
        <span><h3>{dn.time.title}</h3><p>{dn.time.text}</p></span>
      </Link>
      <Link className="contact-card" href={href(lang, 'contact')}>
        <span className="icon-bubble tone-social"><Icon name="building" size={26} /></span>
        <span><h3>{dn.companies.title}</h3><p>{dn.companies.text}</p></span>
      </Link>
    </div>
  )

  return (
    <>
      <PageHero title={dn.title} lead={dn.lead} crumbs={[{ href: href(lang), label: d.nav.home }]} />

      {donation ? (
        <section className="section-tight">
          <div className="container donate-grid">
            <div className="bank-card">
              <div className="bank-head">
                <h2>{dn.campaign}</h2>
                {donation.authorizationNumber && <span className="chip chip-open">{dn.authorization}: <span className="mono">{donation.authorizationNumber}</span></span>}
              </div>
              <p className="bank-lead">{dn.detailsLead}</p>
              {/* Bank details open in a popup; the values come only from the authorised campaign above. */}
              <BankDialog openLabel={dn.showDetails} hint={dn.showDetailsHint} title={dn.detailsTitle} closeLabel={d.close}>
                <dl className="bank-rows">
                  {rows.map(([label, value, copyable]) => (
                    <div className="bank-row" key={label}>
                      <dt>{label}</dt>
                      <dd className={copyable ? 'mono' : undefined}>{value}</dd>
                      {copyable && <CopyButton text={String(value).replace(/\s+/g, '')} label={`${d.cta.copy} ${label}`} done={d.cta.copied} failed={dn.copyFailed} />}
                    </div>
                  ))}
                </dl>
                {donation.instructions && <p className="bank-instructions">{donation.instructions}</p>}
                <div className="bank-actions">
                  <CopyButton text={copyAll} label={dn.copyAll} done={d.cta.copied} failed={dn.copyFailed} className="btn btn-primary" />
                  <WhatsAppButton lang={lang} settings={s} text={dn.confirmMsg} label={dn.confirm} className="btn btn-outline" />
                </div>
                <p className="notice bank-safety"><Icon name="shield" /><span>{dn.safety}</span></p>
              </BankDialog>
              <p className="muted" style={{ margin: '12px 0 0', fontSize: '.95rem' }}>
                {dn.confirmNote}{donation.endsAt ? ` · ${dn.until} ${formatDate(lang, donation.endsAt)}` : ''}
              </p>
            </div>
            <div style={{ display: 'grid', gap: 16 }}>
              {qr && (
                <div className="qr-card">
                  <div className="qr" role="img" aria-label="QR RIB" dangerouslySetInnerHTML={{ __html: qr }} />
                  <p>{dn.qr}</p>
                </div>
              )}
              <div className="notice"><Icon name="shield" /><p>{dn.safety}</p></div>
            </div>
          </div>
          {outcomes.length > 0 && (
            <div className="container" style={{ marginTop: 40 }}>
              <h2 style={{ fontSize: '1.5rem' }}>{dn.outcomes}</h2>
              <ul className="outcomes">
                {outcomes.map((o) => (
                  <li key={o.id}><strong>{formatNumber(lang, o.amount)} {dn.mad}</strong>{o.label}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="container" style={{ marginTop: 48 }}>{alternatives}</div>
        </section>
      ) : (
        <section className="section-tight">
          <div className="container">
            {/* No authorised campaign now: say plainly where the bank details went instead of hiding the button silently.
                The dashboard (Settings, and the donation settings page) tells the team exactly what is missing. */}
            <div className="bank-card bank-closed" id="bank">
              <div className="bank-head">
                <h2><Icon name="card" size={26} /> {dn.showDetails}</h2>
                <span className="chip chip-closed">{dn.noCampaign.badge}</span>
              </div>
              <p className="bank-lead"><strong>{dn.noCampaign.title}.</strong> {dn.noCampaign.text}</p>
              <WhatsAppButton lang={lang} settings={s} text={dn.noCampaign.msg} label={dn.noCampaign.ask} className="btn btn-primary btn-lg" />
            </div>
            <h2 className="bank-closed-other">{dn.noCampaign.other}</h2>
            {alternatives}
          </div>
        </section>
      )}
    </>
  )
}
