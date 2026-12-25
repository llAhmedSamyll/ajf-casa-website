'use client'
import { useDocumentInfo, useTranslation } from '@payloadcms/ui'
import { useState } from 'react'

import { publicPath } from '../../lib/publicLink.ts'
import { Fa } from '../Fa.tsx'
import { HelpTip } from '../HelpTip.tsx'

const T = {
  ar: { title: 'رابط الصفحة على الموقع', copy: 'نسخ', copied: 'نُسخ', open: 'فتح', names: { ar: 'العربية', fr: 'الفرنسية' }, later: 'يظهر الرابط بعد أول حفظ.', off: 'غير منشور', on: 'منشور', offTip: 'لا يفتح الرابط للزوار إلا بعد تفعيل «منشور على الموقع» والحفظ.' },
  fr: { title: 'Lien de la page sur le site', copy: 'Copier', copied: 'Copié', open: 'Ouvrir', names: { ar: 'Arabe', fr: 'Français' }, later: 'Le lien apparaît après le premier enregistrement.', off: 'Non publié', on: 'Publié', offTip: 'Le lien ne s’ouvre aux visiteurs qu’une fois « Publié sur le site » coché et enregistré.' },
}

/** The record's address on the website, in both languages, with copy and open buttons. */
export function PublicLink() {
  const { i18n } = useTranslation()
  const { collectionSlug, savedDocumentData: doc } = useDocumentInfo()
  const [copied, setCopied] = useState<string | null>(null)
  const lang = i18n.language === 'fr' ? 'fr' : 'ar', t = T[lang]
  const links = (['ar', 'fr'] as const).map((l) => ({ l, path: publicPath(String(collectionSlug), doc as never, l) })).filter((x): x is { l: 'ar' | 'fr'; path: string } => Boolean(x.path))
  const live = Boolean((doc as { published?: boolean } | undefined)?.published)
  const copy = async (path: string) => {
    const url = `${window.location.origin}${path}`
    try { await navigator.clipboard.writeText(url) } catch { window.prompt(t.copy, url); return }
    setCopied(path)
    setTimeout(() => setCopied(null), 1800)
  }
  return (
    <section className="ajf-plink" dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-label={t.title}>
      <p className="ajf-plink__head"><strong>{t.title}</strong>{links.length > 0 && <span className={`ajf-status ${live ? 'is-on' : 'is-off'}`}>{live ? t.on : t.off}</span>}{links.length > 0 && !live && <HelpTip label={t.off}>{t.offTip}</HelpTip>}</p>
      {links.length === 0 ? <p className="ajf-plink__later">{t.later}</p> : (
        <ul>
          {links.map(({ l, path }) => (
            <li key={l}>
              <span className="ajf-plink__lang">{t.names[l]}</span>
              <bdi dir="ltr" className="ajf-plink__url">{path}</bdi>
              <button type="button" className="ajf-icon" data-tip={copied === path ? t.copied : t.copy} aria-label={`${t.copy} — ${t.names[l]}`} onClick={() => copy(path)}><Fa name={copied === path ? 'check' : 'copy'} size={15} /></button>
              {live && <a className="ajf-icon" data-tip={t.open} aria-label={`${t.open} — ${t.names[l]}`} href={path} target="_blank" rel="noopener noreferrer"><Fa name="external" size={14} /></a>}
            </li>
          ))}
        </ul>
      )}
      <span className="ajf-sr" role="status">{copied ? t.copied : ''}</span>
    </section>
  )
}
