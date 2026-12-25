import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { LoginForm } from '@/site/components/account'
import { Icon } from '@/site/components/Icons'
import { ta } from '@/site/accountDictionary'
import { href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

export const metadata: Metadata = { robots: { index: false } }

/**
 * One entry for everyone. The choice only picks which sign-in screen to show: each screen checks
 * its own account collection on the server, so choosing "admin" grants nothing.
 */
export default async function Login({ params, searchParams }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const q = (await searchParams) ?? {}
  const t = ta(lang)
  // Links that come from a volunteer action (apply, profile…) carry "next" and skip the question.
  const volunteer = q.as === 'volunteer' || typeof q.next === 'string'
  return (
    <section className="section-tight auth-page">
      <div className="container auth-card">
        {volunteer ? (
          <>
            <h1>{t.login.title}</h1>
            <p className="muted">{t.login.lead}</p>
            <LoginForm lang={lang} />
            <p className="form-links"><Link href={href(lang, 'account', 'login')}>{t.chooser.back}</Link></p>
          </>
        ) : (
          <>
            <h1>{t.chooser.title}</h1>
            <p className="muted">{t.chooser.lead}</p>
            <div className="role-grid">
              <Link className="role-card" href={`${href(lang, 'account', 'login')}?as=volunteer`}>
                <span className="icon-bubble"><Icon name="user" size={22} /></span>
                <span><strong>{t.chooser.volunteer.title}</strong><span className="muted">{t.chooser.volunteer.text}</span></span>
                <Icon name="arrow" size={16} />
              </Link>
              <a className="role-card" href="/admin" rel="nofollow">
                <span className="icon-bubble tone-social"><Icon name="shield" size={22} /></span>
                <span><strong>{t.chooser.admin.title}</strong><span className="muted">{t.chooser.admin.text}</span></span>
                <Icon name="arrow" size={16} />
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
