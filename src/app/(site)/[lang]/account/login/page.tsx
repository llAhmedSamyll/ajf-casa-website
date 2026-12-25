import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { HelpTip } from '@/components/HelpTip'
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
            <h1>{t.login.title} <HelpTip label={t.chooser.what}>{t.login.lead}</HelpTip></h1>
            <LoginForm lang={lang} />
            <p className="form-links"><Link href={href(lang, 'account', 'login')}>{t.chooser.back}</Link></p>
          </>
        ) : (
          <>
            <h1>{t.chooser.title}</h1>
            <div className="role-pick">
              {([['volunteer', 'user', `${href(lang, 'account', 'login')}?as=volunteer`], ['admin', 'shield', '/admin']] as const).map(([k, icon, to]) => (
                <div key={k} className={`role-tile is-${k}`}>
                  <a href={to} rel={k === 'admin' ? 'nofollow' : undefined}><span className="role-icon"><Icon name={icon} size={30} /></span><strong>{t.chooser[k].title}</strong></a>
                  <HelpTip label={`${t.chooser.what}: ${t.chooser[k].title}`}>{t.chooser[k].text}</HelpTip>
                </div>
              ))}
            </div>
            <p className="form-links"><span>{t.login.noAccount} <Link href={href(lang, 'account', 'register')}>{t.login.register}</Link></span></p>
          </>
        )}
      </div>
    </section>
  )
}
