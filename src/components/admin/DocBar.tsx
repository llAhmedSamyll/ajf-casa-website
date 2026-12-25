'use client'
import { useConfig, useDocumentInfo, useFormInitializing, useFormModified, useFormProcessing, useLocale, useRouteTransition, useTranslation } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'

import { Fa } from '../Fa.tsx'
import { HelpTip } from '../HelpTip.tsx'

const T = {
  ar: {
    editing: 'لغة المحتوى', switch: (l: string) => `الانتقال إلى النسخة ${l}`, names: { ar: 'العربية', fr: 'الفرنسية' } as Record<string, string>,
    lang: 'أنت تكتب الآن في هذه اللغة فقط. احفظ، ثم انتقل إلى اللغة الأخرى واملأ الحقول التي بجانب اسمها اسم اللغة. باقي الحقول مشتركة. النشر يحتاج اللغتين.',
    leave: 'لديك تغييرات غير محفوظة. الانتقال إلى اللغة الأخرى دون حفظها؟',
    view: 'للقراءة فقط', viewTip: 'حسابك لا يملك صلاحية التعديل هنا. يعدّلها المدير، ويمكنه تغيير دورك من «المستخدمون والأدوار».',
    locked: 'مفتوحة عند شخص آخر', lockedTip: 'شخص آخر يعدّل هذه الصفحة الآن، لذلك الحقول مقفلة. انتظر حتى ينتهي، أو اختر «تولي التحرير» من الرسالة التي ظهرت.',
    clean: 'محفوظ', cleanTip: 'كل شيء محفوظ. يصبح زر «حفظ» أخضر بعد أول تغيير في أي حقل.', dirty: 'تغييرات غير محفوظة', loading: 'جارٍ فتح الحقول…', saving: 'جارٍ الحفظ…',
  },
  fr: {
    editing: 'Langue du contenu', switch: (l: string) => `Passer à la version ${l}`, names: { ar: 'arabe', fr: 'française' } as Record<string, string>,
    lang: 'Vous écrivez uniquement dans cette langue. Enregistrez, puis passez à l’autre langue pour remplir les champs marqués d’une langue. Les autres champs sont communs. La publication demande les deux langues.',
    leave: 'Des modifications ne sont pas enregistrées. Changer de langue sans les enregistrer ?',
    view: 'Lecture seule', viewTip: 'Votre compte ne peut pas modifier cette page. Un administrateur le peut, et peut changer votre rôle dans « Utilisateurs et rôles ».',
    locked: 'Ouvert par une autre personne', lockedTip: 'Une autre personne modifie cette page : les champs sont verrouillés. Attendez qu’elle termine, ou choisissez « Prendre le relais » dans le message affiché.',
    clean: 'Enregistré', cleanTip: 'Tout est enregistré. Le bouton « Enregistrer » devient vert dès la première modification.', dirty: 'Modifications non enregistrées', loading: 'Ouverture des champs…', saving: 'Enregistrement…',
  },
}
const LOCALES = [{ code: 'ar', name: 'العربية' }, { code: 'fr', name: 'Français' }]

/**
 * Always visible at the top of an edit screen: which language is being written (and a one-tap switch), and why
 * fields or the Save button are not active. `localized` is set in lib/adminUi.ts for records that have two versions.
 */
export function DocBar({ localized }: { localized?: boolean }) {
  const { i18n } = useTranslation()
  const { config } = useConfig()
  const locale = useLocale()
  const router = useRouter()
  const { startRouteTransition } = useRouteTransition()
  const { hasSavePermission, documentIsLocked, currentEditor, id, globalSlug } = useDocumentInfo()
  const modified = useFormModified()
  // Payload keeps every field disabled while the record loads or saves: say so instead of leaving it unexplained.
  const loading = useFormInitializing(), working = useFormProcessing()
  const lang = i18n.language === 'fr' ? 'fr' : 'ar', t = T[lang]
  const other = documentIsLocked && Boolean(currentEditor)
  const saved = Boolean(id || globalSlug)
  if (!config) return null
  const go = (code: string) => {
    if (code === locale?.code || (modified && !window.confirm(t.leave))) return
    const p = new URLSearchParams(window.location.search)
    p.set('locale', code)
    startRouteTransition(() => router.push(`?${p}`))
  }
  const state = working ? ['busy', null, t.saving, null] as const : loading ? ['busy', null, t.loading, null] as const : hasSavePermission === false ? ['view', 'lock', t.view, t.viewTip] as const : other ? ['view', 'lock', t.locked, t.lockedTip] as const : modified ? ['dirty', 'pen', t.dirty, null] as const : saved ? ['clean', 'check', t.clean, t.cleanTip] as const : null
  return (
    <div className="ajf-docbar" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {localized && (
        <div className={`ajf-docbar__lang is-${locale?.code}`} role="group" aria-label={t.editing}>
          {LOCALES.map((l) => (
            <button key={l.code} type="button" lang={l.code} aria-pressed={l.code === locale?.code} title={l.code === locale?.code ? undefined : t.switch(t.names[l.code]!)} onClick={() => go(l.code)}>
              {l.code === locale?.code && <Fa name="pen" size={12} />}{l.name}
            </button>
          ))}
          <HelpTip label={t.editing}>{t.lang}</HelpTip>
        </div>
      )}
      {state && <span className={`ajf-docbar__state is-${state[0]}`} role="status">{state[1] ? <Fa name={state[1]} size={12} /> : <span className="spin" aria-hidden="true" />}{state[2]}{state[3] && <HelpTip label={state[2]}>{state[3]}</HelpTip>}</span>}
    </div>
  )
}
