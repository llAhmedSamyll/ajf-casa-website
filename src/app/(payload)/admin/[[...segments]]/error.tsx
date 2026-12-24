'use client'
import { useEffect } from 'react'

/** Shown when one admin page fails, instead of a white page. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('[admin] page failed', error) }, [error])
  return (
    <div className="ajf-crash" role="alert">
      <h1>تعذّر فتح هذه الصفحة</h1>
      <p>بياناتك محفوظة. أعد المحاولة، أو ارجع إلى لوحة التحكم.</p>
      <div lang="fr" dir="ltr">
        <h2>Cette page n’a pas pu s’ouvrir</h2>
        <p>Vos données sont conservées. Réessayez ou revenez au tableau de bord.</p>
      </div>
      <p className="ajf-crash__actions">
        <button type="button" className="ajf-btn ajf-btn--primary" onClick={reset}>إعادة المحاولة / Réessayer</button>
        <a className="ajf-btn" href="/admin">لوحة التحكم / Tableau de bord</a>
      </p>
      {error.digest && <p className="ajf-crash__code">رمز الخطأ / Code : <bdi>{error.digest}</bdi></p>}
    </div>
  )
}
