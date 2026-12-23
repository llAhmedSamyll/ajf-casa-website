'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const T = {
  ar: { approve: 'قبول', ret: 'إرجاع للتصحيح', confirm: 'تأكيد: أدى 100 درهم وراجعتَ الاستمارة والوثائق؟', note: 'ما الذي يجب تصحيحه؟', send: 'إرسال', cancel: 'إلغاء' },
  fr: { approve: 'Valider', ret: 'Renvoyer', confirm: 'Confirmer : 100 MAD réglés, formulaire et pièces vérifiés ?', note: 'Que faut-il corriger ?', send: 'Envoyer', cancel: 'Annuler' },
}

/** Approve / return buttons for one membership request. */
export function MembershipActions({ id, lang }: { id: number; lang: 'ar' | 'fr' }) {
  const t = T[lang]
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const send = async (body: Record<string, unknown>) => {
    setBusy(true); setError('')
    const res = await fetch(`/api/volunteers/${id}/membership`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    setBusy(false)
    if (!res.ok) { const j = await res.json().catch(() => null); return setError(j?.errors?.[0]?.message ?? String(res.status)) }
    router.refresh()
  }
  return (
    <>
      <button type="button" className="ajf-btn ajf-btn--primary" disabled={busy} onClick={() => { if (window.confirm(t.confirm)) void send({ decision: 'approve' }) }}>✓ {t.approve}</button>
      {!asking ? (
        <button type="button" className="ajf-btn" disabled={busy} onClick={() => setAsking(true)}>↺ {t.ret}</button>
      ) : (
        <span className="ajf-member__return">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.note} rows={2} maxLength={600} />
          <button type="button" className="ajf-btn" disabled={busy || !note.trim()} onClick={() => void send({ decision: 'return', note })}>{t.send}</button>
          <button type="button" className="ajf-btn" onClick={() => setAsking(false)}>{t.cancel}</button>
        </span>
      )}
      {error && <span className="ajf-member__error" role="alert">{error}</span>}
    </>
  )
}
