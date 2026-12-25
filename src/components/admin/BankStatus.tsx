import type { Payload } from 'payload'

import { Fa } from '../Fa.tsx'
import { HelpTip } from '../HelpTip.tsx'
import { emptyBankFields } from '../../lib/donation.ts'

type L = 'ar' | 'fr'
type Field = ReturnType<typeof emptyBankFields>[number]
const T = {
  ar: {
    title: 'بيانات الحساب البنكي على الموقع', on: 'مُدخلة وظاهرة', off: 'لم تكتمل',
    ok: 'يفتح زر البنك في الصفحة الرئيسية وصفحة التبرع هذه البيانات، ومعها أزرار النسخ.',
    todo: 'زر البنك ظاهر على الموقع. أدخل البيانات الناقصة واحفظ، وستظهر فورًا.', missing: 'ينقص:', what: 'شرح',
    edit: 'التعديل هنا للمدير فقط. اكتب في الحقول مباشرة: زر «حفظ» يبقى رماديًا حتى أول تغيير، ثم يصبح أخضر. إذا كانت الحقول نفسها مقفلة، فالسبب مكتوب بجانب زر «حفظ» (دور الحساب، أو شخص آخر يعدّل الآن).', open: 'فتح إعدادات التبرع', see: 'عرض صفحة التبرع',
    fields: { accountHolder: 'اسم صاحب الحساب', bankName: 'البنك', rib: 'RIB' } as Record<Field, string>,
  },
  fr: {
    title: 'Coordonnées bancaires sur le site', on: 'Saisies et visibles', off: 'Incomplètes',
    ok: 'Le bouton bancaire de l’accueil et de la page de don ouvre ces coordonnées, avec les boutons de copie.',
    todo: 'Le bouton bancaire est visible sur le site. Saisissez ce qui manque et enregistrez : l’affichage est immédiat.', missing: 'Il manque :', what: 'Explication',
    edit: 'Réservé à l’administrateur. Écrivez directement dans les champs : « Enregistrer » reste gris jusqu’à la première modification, puis devient vert. Si les champs eux-mêmes sont verrouillés, la raison est écrite près du bouton « Enregistrer » (rôle du compte, ou autre personne en cours de modification).', open: 'Ouvrir les réglages des dons', see: 'Voir la page de don',
    fields: { accountHolder: 'titulaire', bankName: 'banque', rib: 'RIB' } as Record<Field, string>,
  },
}

/** Tells the administrator whether the bank details have been typed in. Nothing else is needed for them to show. */
export function BankStatus({ empty, lang, link, edit }: { empty: Field[]; lang: L; link?: boolean; edit?: boolean }) {
  const t = T[lang]
  const ok = empty.length === 0
  return (
    <section className={`ajf-bank ${ok ? 'is-ok' : 'is-off'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="ajf-bank__head"><h3>{t.title} <HelpTip label={t.what}>{ok ? t.ok : t.todo}{edit && <><br />{t.edit}</>}</HelpTip></h3><span className={`ajf-badge ${ok ? 'is-ok' : 'is-wait'}`}><Fa name={ok ? 'check' : 'pen'} size={12} /> {ok ? t.on : t.off}</span></div>
      {!ok && <p>{t.missing} <strong>{empty.map((k) => t.fields[k]).join(lang === 'ar' ? '، ' : ', ')}</strong></p>}
      {link && !ok && <a className="ajf-btn" href="/admin/globals/donation-settings">{t.open}</a>}
      {ok && <a className="ajf-btn" href={`/${lang}/donate`}>{t.see}</a>}
    </section>
  )
}

/** The same note at the top of the donation settings page (as of the last save). */
export async function BankStatusField({ payload, i18n }: { payload: Payload; i18n?: { language?: string } }) {
  const lang: L = i18n?.language === 'fr' ? 'fr' : 'ar'
  const s = await payload.findGlobal({ slug: 'donation-settings', overrideAccess: true, depth: 0 }).catch(() => null)
  return s ? <BankStatus empty={emptyBankFields(s as never)} lang={lang} edit /> : null
}
