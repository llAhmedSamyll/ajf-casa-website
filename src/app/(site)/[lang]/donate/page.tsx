import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'

import { PageHero, WhatsAppButton } from '@/site/components/Blocks'
import { BankDetails } from '@/site/components/BankDetails'
import { Icon } from '@/site/components/Icons'
import { getSettings, payloadClient } from '@/site/data'
import { t } from '@/site/dictionary'
import { formatNumber, href, isLang } from '@/site/i18n'
import { pageMeta, type PageProps } from '@/site/seo'
import { getBankDetails } from '@/lib/donation'

/** Always built from the current settings, so an account number is never out of date here. */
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
  const [s, bank] = await Promise.all([getSettings(lang), payloadClient().then((p) => getBankDetails(p, lang))])
  const qr = bank.rib?.trim()
    ? await QRCode.toString(bank.rib.replace(/\s+/g, ''), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14231A', light: '#FFFFFF' } })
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

      <section className="section-tight">
        <div className="container donate-grid">
          <div className="bank-card">
            <div className="bank-head"><h2>{dn.byTransfer}</h2></div>
            <p className="bank-lead">{dn.detailsLead}</p>
            <BankDetails lang={lang} settings={s} bank={bank} />
            {bank.entered && <p className="muted" style={{ margin: '12px 0 0', fontSize: '.95rem' }}>{dn.confirmNote}</p>}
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
        <div className="container" style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: '1.5rem' }}>{dn.other}</h2>
          {alternatives}
        </div>
      </section>
    </>
  )
}
