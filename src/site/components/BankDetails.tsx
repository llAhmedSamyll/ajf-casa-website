import Link from 'next/link'

import type { BankDetailsData } from '../../lib/donation.ts'
import type { SiteSetting } from '../../payload-types.ts'
import { HelpTip } from '../../components/HelpTip.tsx'
import { t } from '../dictionary.ts'
import { href, type Lang } from '../i18n.ts'
import { WhatsAppButton } from './Blocks.tsx'
import { BankDialog, CopyButton } from './client.tsx'
import { Icon } from './Icons.tsx'

/**
 * The bank details button and its small popup, the same on the home and donate pages. Always shown.
 * Values come only from the donation settings; if no account number has been typed in, the popup says so.
 */
export function BankDetails({ lang, settings, bank, qr }: { lang: Lang; settings: SiteSetting; bank: BankDetailsData; qr?: string | null }) {
  const d = t(lang)
  const dn = d.donate
  const rows = ([
    [dn.holder, bank.accountHolder, false],
    [dn.bank, bank.bankName, false],
    ['RIB', bank.rib, true],
    ['IBAN', bank.iban, true],
    ['SWIFT / BIC', bank.swift, true],
  ] as const).filter(([, v]) => v?.trim())

  return (
    <BankDialog openLabel={dn.showDetails} title={dn.detailsTitle} closeLabel={d.close}>
      {bank.entered ? (
        <>
          <dl className="bank-rows">
            {rows.map(([label, value, copyable]) => (
              <div className="bank-row" key={label}>
                <dt>{label}</dt>
                <dd className={copyable ? 'mono' : undefined}>{value}</dd>
                {copyable && <CopyButton iconOnly text={String(value).replace(/\s+/g, '')} label={`${d.cta.copy} ${label}`} done={d.cta.copied} failed={dn.copyFailed} />}
              </div>
            ))}
          </dl>
          {bank.instructions && <p className="bank-instructions">{bank.instructions}</p>}
          <div className="bank-actions">
            <CopyButton text={rows.map(([k, v]) => `${k}: ${v}`).join('\n')} label={dn.copyAll} done={d.cta.copied} failed={dn.copyFailed} className="btn btn-primary btn-sm" />
            <WhatsAppButton lang={lang} settings={settings} text={dn.confirmMsg} label={dn.confirm} className="btn btn-ghost btn-sm" />
          </div>
          {qr && <details className="bank-qr"><summary>{dn.qr}</summary><div className="qr" role="img" aria-label="QR RIB" dangerouslySetInnerHTML={{ __html: qr }} /></details>}
          <p className="bank-safety"><Icon name="shield" size={15} /><span>{dn.safety}</span></p>
        </>
      ) : (
        <div className="bank-empty">
          <p><strong>{dn.notEntered.title}</strong></p>
          <p>{dn.notEntered.text}</p>
          <div className="bank-actions">
            <WhatsAppButton lang={lang} settings={settings} className="btn btn-primary" />
            <Link href={href(lang, 'contact')} className="btn btn-outline">{d.cta.contact}</Link>
          </div>
        </div>
      )}
    </BankDialog>
  )
}

/** One slim row: what it is, a "?" that explains it, and the button. The same on the home and donate pages. */
export function BankRow({ lang, more = false, ...props }: { lang: Lang; settings: SiteSetting; bank: BankDetailsData; qr?: string | null; more?: boolean }) {
  const d = t(lang)
  return (
    <div className="bank-strip">
      <h2 id="bank-strip-title"><Icon name="bank" size={18} />{d.donate.homeTitle} <HelpTip label={d.donate.what}>{d.donate.homeText}</HelpTip></h2>
      <div className="bank-strip-do">
        <BankDetails lang={lang} {...props} />
        {more && <Link href={href(lang, 'donate')} className="link-arrow">{d.donate.moreWays} <Icon name="arrow" size={14} /></Link>}
      </div>
    </div>
  )
}
