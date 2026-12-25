'use client'
import { useDocumentInfo, useFormFields, useTranslation } from '@payloadcms/ui'

import { Fa } from '../Fa.tsx'

type State = 'off' | 'paused' | 'noKey' | 'on'
const T = {
  ar: {
    title: 'البطاقة الوطنية', kept: 'ما حُفظ سابقًا يبقى كما هو.', next: 'بعد الحفظ:',
    off: ['متوقف', 'الموقع لا يطلب رقم البطاقة ولا نسختها من أحد.'], paused: ['متوقف، ينقص التأكيد', 'لا يجمع الموقع شيئًا حتى تؤكد تصريح CNDP أدناه وتحفظ.'],
    noKey: ['متوقف، ينقص مفتاح التشفير', 'أضف FIELD_ENCRYPTION_KEY في الاستضافة أولًا.'], on: ['مفعّل', 'استمارة الانخراط تطلب رقم البطاقة ونسختها، ويُحفظ الرقم مشفّرًا.'],
  },
  fr: {
    title: 'Carte nationale (CIN)', kept: 'Ce qui est déjà conservé ne change pas.', next: 'Après enregistrement :',
    off: ['arrêtée', 'Le site ne demande ni numéro ni copie de CIN.'], paused: ['arrêtée, confirmation manquante', 'Rien n’est collecté tant que la déclaration CNDP n’est pas confirmée ci-dessous et enregistrée.'],
    noKey: ['arrêtée, clé de chiffrement manquante', 'Ajoutez d’abord FIELD_ENCRYPTION_KEY chez l’hébergeur.'], on: ['active', 'Le formulaire d’adhésion demande le numéro (chiffré) et la copie de la CIN.'],
  },
}

/** What the site really does now (as saved), and what will change after saving. */
export function NationalIdBanner({ keyReady }: { keyReady: boolean }) {
  const { i18n } = useTranslation()
  const { savedDocumentData } = useDocumentInfo()
  const asked = useFormFields(([f]) => f?.collectNationalId?.value), confirmed = useFormFields(([f]) => f?.nationalIdDeclared?.value)
  const lang = i18n.language === 'fr' ? 'fr' : 'ar', t = T[lang]
  const of = (a: unknown, c: unknown): State => (!a ? 'off' : !keyReady ? 'noKey' : c ? 'on' : 'paused')
  const saved = savedDocumentData as { collectNationalId?: boolean; nationalIdDeclared?: boolean } | undefined
  const now = of(saved?.collectNationalId, saved?.nationalIdDeclared), next = of(asked, confirmed)
  return (
    <section className={`ajf-idstate is-${now}`} role="status" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Fa name={now === 'on' ? 'idCard' : now === 'off' ? 'lock' : 'warning'} size={18} />
      <p><strong>{t.title}: {t[now][0]}.</strong> {t[now][1]} {t.kept}{next !== now && <em> {t.next} {t[next][0]}.</em>}</p>
    </section>
  )
}
