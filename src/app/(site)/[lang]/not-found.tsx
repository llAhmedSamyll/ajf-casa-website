'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { t } from '@/site/dictionary'
import { href, isLang } from '@/site/i18n'

export default function NotFound() {
  const first = (usePathname() || '').split('/')[1]
  const lang = isLang(first) ? first : 'ar'
  const d = t(lang)
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 680, textAlign: 'center' }}>
        <p className="eyebrow" style={{ justifyContent: 'center' }}>404</p>
        <h1>{d.notFound.title}</h1>
        <p className="muted">{d.notFound.text}</p>
        <Link href={href(lang)} className="btn btn-primary">{d.notFound.home}</Link>
      </div>
    </section>
  )
}
