'use client'
import { useEffect } from 'react'

/** Last resort for the whole app (a layout failed, so no style sheet is available): a clear page, never a white one. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('[app] layout failed', error) }, [error])
  const btn = { display: 'inline-block', padding: '12px 20px', margin: 6, borderRadius: 12, border: '1px solid #1B6B3D', font: 'inherit', fontWeight: 700, cursor: 'pointer', textDecoration: 'none' }
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#FBF8F2', color: '#14231A', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
        <title>خطأ مؤقت | AJF CASA</title>
        <main role="alert" style={{ maxWidth: 520, padding: 24, lineHeight: 1.7 }}>
          <h1 style={{ fontSize: 24 }}>حدث خطأ مؤقت</h1>
          <p>لم نتمكن من فتح الصفحة. أعد المحاولة بعد لحظات.</p>
          <p lang="fr" dir="ltr">Une erreur temporaire est survenue. Réessayez dans un instant.</p>
          <button type="button" onClick={reset} style={{ ...btn, background: '#1B6B3D', color: '#FFFFFF' }}>إعادة المحاولة / Réessayer</button>
          <a href="/" style={{ ...btn, background: '#FFFFFF', color: '#1B6B3D' }}>الرئيسية / Accueil</a>
          {error.digest && <p style={{ fontSize: 13, color: '#5B6B60' }}>رمز الخطأ / Code : <bdi>{error.digest}</bdi></p>}
        </main>
      </body>
    </html>
  )
}
