import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ResetForm } from '@/site/components/account'
import { ta } from '@/site/accountDictionary'
import { isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

export const metadata: Metadata = { robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Reset({ params, searchParams }: PageProps) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const token = (await searchParams)?.token
  const t = ta(lang)
  return (
    <section className="section-tight auth-page">
      <div className="container auth-card">
        <h1>{t.reset.title}</h1>
        {typeof token === 'string' && token ? <ResetForm lang={lang} token={token} /> : <p className="form-alert is-err">{t.reset.invalid}</p>}
      </div>
    </section>
  )
}
