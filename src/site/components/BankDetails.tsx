import Link from 'next/link'

import type { BankDetailsData } from '../../lib/donation.ts'
import type { SiteSetting } from '../../payload-types.ts'
import { t } from '../dictionary.ts'
import { href, type Lang } from '../i18n.ts'
import { WhatsAppButton } from './Blocks.tsx'
import { BankDialog, CopyButton } from './client.tsx'
import { Icon } from './Icons.tsx'

/**
 * The big bank details button and its popup, the same on the home and donate pages. Always shown.
 * Values come only from the donation settings; if no account number has been typed in, the popup says so.
 */
export function BankDetails({ lang, settings, bank }: { lang: Lang; settings: SiteSetting; bank: BankDetailsData }) {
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
    <BankDialog openLabel={dn.showDetails} hint={bank.entered ? dn.showDetailsHint : undefined} title={dn.detailsTitle} closeLabel={d.close}>
      {bank.entered ? (
        <>
          <dl className="bank-rows">
            {rows.map(([label, value, copyable]) => (
              <div className="bank-row" key={label}>
                <dt>{label}</dt>
                <dd className={copyable ? 'mono' : undefined}>{value}</dd>
                {copyable && <CopyButton text={String(value).replace(/\s+/g, '')} label={`${d.cta.copy} ${label}`} done={d.cta.copied} failed={dn.copyFailed} />}
              </div>
            ))}
          </dl>
          {bank.instructions && <p className="bank-instructions">{bank.instructions}</p>}
          <div className="bank-actions">
            <CopyButton text={rows.map(([k, v]) => `${k}: ${v}`).join('\n')} label={dn.copyAll} done={d.cta.copied} failed={dn.copyFailed} className="btn btn-primary" />
            <WhatsAppButton lang={lang} settings={settings} text={dn.confirmMsg} label={dn.confirm} className="btn btn-outline" />
          </div>
          <p className="notice bank-safety"><Icon name="shield" /><span>{dn.safety}</span></p>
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
