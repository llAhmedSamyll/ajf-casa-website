import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { LoginForm } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

export const metadata: Metadata = { robots: { index: false } }

export default async function Login({ params }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const t = ta(lang).login
  return (
    <section className="section-tight auth-page">
      <div className="container auth-card">
        <h1>{t.title}</h1>
        <p className="muted">{t.lead}</p>
        <LoginForm lang={lang} />
      </div>
    </section>
  )
}
