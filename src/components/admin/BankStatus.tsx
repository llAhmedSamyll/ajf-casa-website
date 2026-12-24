import type { Payload } from 'payload'

import { donationStatus, type DonationField, type DonationStatus } from '../../lib/donation.ts'

type L = 'ar' | 'fr'
const T = {
  ar: {
    title: 'زر بيانات الحساب البنكي على الموقع', on: 'ظاهر الآن', off: 'غير ظاهر الآن',
    why: {
      visible: 'يظهر في الصفحة الرئيسية وصفحة التبرع، ويختفي وحده بعد آخر يوم في الحملة.',
      empty: 'لم تُدخل بيانات الحساب البنكي بعد.', incomplete: 'البيانات ناقصة.',
      inactive: 'البيانات كاملة. بقيت خطوة واحدة: فعّل خانة «حملة تبرع مرخصة مفعلة» ثم احفظ.',
      early: 'الحملة لم تبدأ بعد. سيظهر الزر وحده في يوم بدايتها.',
      ended: 'انتهت الحملة. لإظهار الزر من جديد أدخل تواريخ الحملة المرخصة الجديدة.',
    } as Record<DonationStatus['state'], string>,
    missing: 'ينقص:', then: 'ثم فعّل خانة «حملة تبرع مرخصة مفعلة» واحفظ.', open: 'فتح إعدادات التبرع', see: 'عرض صفحة التبرع',
    fields: { authorizationNumber: 'رقم الترخيص', dedicatedAccountConfirmed: 'تأكيد أن الحساب مخصص للحملة', startsAt: 'بداية الحملة', endsAt: 'نهاية الحملة', accountHolder: 'صاحب الحساب', bankName: 'البنك', rib: 'RIB' } as Record<DonationField, string>,
  },
  fr: {
    title: 'Bouton « Coordonnées bancaires » sur le site', on: 'Visible maintenant', off: 'Non visible maintenant',
    why: {
      visible: 'Il s’affiche sur l’accueil et la page de don, et disparaît seul après le dernier jour de la campagne.',
      empty: 'Les coordonnées bancaires n’ont pas encore été saisies.', incomplete: 'Les informations sont incomplètes.',
      inactive: 'Tout est rempli. Dernière étape : cochez « Campagne autorisée active », puis enregistrez.',
      early: 'La campagne n’a pas commencé. Le bouton apparaîtra seul le premier jour.',
      ended: 'La campagne est terminée. Pour réafficher le bouton, saisissez les dates de la nouvelle campagne autorisée.',
    } as Record<DonationStatus['state'], string>,
    missing: 'Il manque :', then: 'Cochez ensuite « Campagne autorisée active » et enregistrez.', open: 'Ouvrir les réglages des dons', see: 'Voir la page de don',
    fields: { authorizationNumber: 'N° d’autorisation', dedicatedAccountConfirmed: 'confirmation du compte dédié', startsAt: 'début de la campagne', endsAt: 'fin de la campagne', accountHolder: 'titulaire', bankName: 'banque', rib: 'RIB' } as Record<DonationField, string>,
  },
}

/** Says in plain words whether the bank button is on the site and, if not, exactly what is left to do. Shows no bank value. */
export function BankStatus({ status, lang, link }: { status: DonationStatus; lang: L; link?: boolean }) {
  const t = T[lang]
  const ok = status.state === 'visible'
  const listed = status.state === 'incomplete' || status.state === 'empty'
  return (
    <section className={`ajf-bank ${ok ? 'is-ok' : 'is-off'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="ajf-bank__head"><h3>{t.title}</h3><span className={`ajf-badge ${ok ? 'is-ok' : 'is-wait'}`}><span aria-hidden="true">{ok ? '✓' : '⏳'}</span> {ok ? t.on : t.off}</span></div>
      <p>{t.why[status.state]}</p>
      {listed && status.missing.length > 0 && <p><strong>{t.missing}</strong> {status.missing.map((k) => t.fields[k]).join(lang === 'ar' ? '، ' : ', ')}. {t.then}</p>}
      {link && !ok && <a className="ajf-btn" href="/admin/globals/donation-settings">{t.open}</a>}
      {ok && <a className="ajf-btn" href={`/${lang}/donate`}>{t.see}</a>}
    </section>
  )
}

/** The same message at the top of the donation settings page (as of the last save). */
export async function BankStatusField({ payload, i18n }: { payload: Payload; i18n?: { language?: string } }) {
  const lang: L = i18n?.language === 'fr' ? 'fr' : 'ar'
  const s = await payload.findGlobal({ slug: 'donation-settings', overrideAccess: true, depth: 0 }).catch(() => null)
  return s ? <BankStatus status={donationStatus(s as never)} lang={lang} /> : null
}
