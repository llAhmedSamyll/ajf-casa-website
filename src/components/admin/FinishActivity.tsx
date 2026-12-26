'use client'
import { useDocumentInfo, useFormModified, useTranslation } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { finishText } from '../../lib/finishText.ts'
import { Fa } from '../Fa.tsx'
import { ActionButton, FeedbackHost } from './DashboardUI.tsx'

type Summary = { accepted: number; present: number; waiting: number; hours: number; state: string; started: boolean; ended: boolean }

/** On a mission's own page: who came, and the button that ends the activity, credits the hours and issues the certificates. */
export function FinishActivity() {
  const { i18n } = useTranslation()
  const { id } = useDocumentInfo()
  const modified = useFormModified()
  const lang = i18n.language === 'fr' ? 'fr' : 'ar', t = finishText[lang]
  const [s, setS] = useState<Summary | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!id) return
    let on = true
    fetch(`/api/attendance/summary?opportunity=${id}`, { credentials: 'include', cache: 'no-store' })
      .then(async (r) => { if (!r.ok) throw new Error(String(r.status)); const j = (await r.json()) as Summary; if (on) setS(j) })
      .catch(() => { if (on) setFailed(true) })
    return () => { on = false }
  }, [id])
  const over = s?.state === 'finished' && !s.waiting
  return (
    <section className="ajf-plink ajf-finish" dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-label={t.title}>
      <p className="ajf-plink__head"><strong>{t.title}</strong></p>
      {!id ? <p className="ajf-plink__later">{t.later}</p> : failed ? <p className="ajf-plink__later">{t.error}</p> : !s ? <p className="ajf-plink__later">{t.loading}</p> : (
        <>
          <p className="ajf-finish__n"><span><strong>{s.present}</strong> {t.present}</span><span><strong>{s.accepted}</strong> {t.accepted}</span></p>
          {over ? <p className="ajf-finish__ok"><Fa name="ok" size={15} /> {t.finished}</p>
            : !s.started ? <p className="ajf-plink__later">{t.notYet}</p>
              : modified ? <p className="ajf-plink__later">{t.dirty}</p>
                : (
                  <ActionButton
                    lang={lang} tone="primary" icon="award" label={t.finish} success={s.waiting ? t.done : t.nobody}
                    request={{ url: '/api/attendance/close', method: 'POST', body: { opportunity: id } }}
                    confirm={{ title: t.ask, message: [t.message(s), s.ended ? '' : t.early].filter(Boolean).join(' '), confirm: t.finish }}
                    // The open form still holds the old status; reload it so that a later "Save" cannot put it back.
                    onDone={() => setTimeout(() => window.location.reload(), 1200)}
                  />
                )}
        </>
      )}
      <FeedbackHost lang={lang} />
    </section>
  )
}
