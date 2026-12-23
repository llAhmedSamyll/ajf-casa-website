import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import type { AdminViewServerProps, Where } from 'payload'

import { hasRole } from '../../lib/access.ts'
import { memberPath } from '../../lib/memberCard.ts'
import { MembershipActions } from './MembershipActions.tsx'

type V = {
  id: number; fullName?: string | null; email?: string | null; username?: string | null; memberStatus?: string | null; membershipSubmittedAt?: string | null
  membershipDecidedAt?: string | null; feePaidYear?: number | null; profileComplete?: boolean | null; membershipNote?: string | null
  photo?: { url?: string | null } | number | null; idCopy?: unknown; filePhotos?: boolean | null; fileIdCopy?: boolean | null; fileForm?: boolean | null
}

const TABS = ['pending', 'rejected', 'member', 'applicant'] as const
const T = {
  ar: {
    title: 'طلبات الانخراط', lead: 'منفصلة عن طلبات التطوع. اقبل الانخراط بعد مراجعة الاستمارة والوثائق وأداء 100 درهم بالمقر. يمكن للمتطوع بعدها التقديم على الفرص.',
    tabs: { pending: 'في انتظار الموافقة', rejected: 'أُعيدت للتصحيح', member: 'أعضاء منخرطون', applicant: 'لم تُرسل بعد' } as Record<string, string>,
    none: 'لا توجد طلبات هنا.', submitted: 'أُرسلت', decided: 'القرار', fee: 'الواجب', notPaid: 'غير مسجل', file: 'الملف الكامل', form: 'الاستمارة الرسمية', photo: 'الصورة', paper: 'الملف الورقي',
    id: 'الهوية', ok: 'مرفوعة', missing: 'ناقصة', only: 'مخصص للمدير ومسؤول التطوع.',
  },
  fr: {
    title: 'Demandes d’adhésion', lead: 'Distinctes des candidatures aux missions. Validez l’adhésion après vérification du formulaire, des pièces et du paiement de 100 MAD au siège. Le bénévole peut ensuite postuler.',
    tabs: { pending: 'En attente', rejected: 'Renvoyées pour correction', member: 'Membres', applicant: 'Non envoyées' } as Record<string, string>,
    none: 'Aucune demande ici.', submitted: 'Envoyée', decided: 'Décision', fee: 'Cotisation', notPaid: 'Non enregistrée', file: 'Dossier complet', form: 'Formulaire officiel', photo: 'Photo', paper: 'Dossier papier',
    id: 'Identité', ok: 'Envoyée', missing: 'Manquante', only: 'Réservé aux administrateurs et responsables bénévoles.',
  },
}

/** /admin/membership — review queue for membership forms (not mission applications). */
export async function MembershipView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const lang = req.i18n.language === 'fr' ? 'fr' : 'ar'
  const t = T[lang]
  const allowed = hasRole(req.user, 'admin', 'volunteerManager')
  const tab = (TABS as readonly string[]).includes(String(searchParams?.tab)) ? String(searchParams?.tab) : 'pending'
  const counts = allowed
    ? Object.fromEntries(await Promise.all(TABS.map(async (s) => [s, (await req.payload.count({ collection: 'volunteers', where: { memberStatus: { equals: s } }, overrideAccess: true })).totalDocs] as const)))
    : {}
  const where: Where = { memberStatus: { equals: tab } }
  const docs = allowed
    ? ((await req.payload.find({ collection: 'volunteers', where, depth: 1, limit: 100, overrideAccess: true, sort: tab === 'pending' ? 'membershipSubmittedAt' : '-updatedAt' })).docs as unknown as V[])
    : []
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { dateStyle: 'medium', timeZone: 'Africa/Casablanca' })
  const photoUrl = (v: V) => (typeof v.photo === 'object' && v.photo?.url ? v.photo.url : null)

  return (
    <DefaultTemplate i18n={req.i18n} locale={initPageResult.locale} params={params} payload={req.payload} permissions={initPageResult.permissions}
      searchParams={searchParams} user={req.user || undefined} visibleEntities={initPageResult.visibleEntities}>
      <Gutter>
        <div className="ajf-members" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <h1>{t.title}</h1>
          {!allowed ? <p>{t.only}</p> : (
            <>
              <p className="ajf-members__lead">{t.lead}</p>
              <nav className="ajf-members__tabs">
                {TABS.map((s) => (
                  <a key={s} href={`/admin/membership?tab=${s}`} aria-current={s === tab ? 'page' : undefined}>
                    {t.tabs[s]} <span>{counts[s] ?? 0}</span>
                  </a>
                ))}
              </nav>
              {docs.length === 0 ? <p className="ajf-members__empty">{t.none}</p> : (
                <ul className="ajf-members__list">
                  {docs.map((v) => (
                    <li key={v.id} className="ajf-member">
                      <a className="ajf-member__photo" href={memberPath(v.id)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {photoUrl(v) ? <img src={photoUrl(v)!} alt="" /> : <span>👤</span>}
                      </a>
                      <div className="ajf-member__main">
                        <a className="ajf-member__name" href={memberPath(v.id)}>{v.fullName || v.email}</a>
                        <p className="ajf-member__meta">
                          <span dir="ltr">{String(v.username ?? '').replace(/^212(\d{9})$/, '0$1')}</span> · <span dir="ltr">{v.email}</span>
                        </p>
                        <p className="ajf-member__meta">
                          {v.membershipSubmittedAt && <>{t.submitted}: {date.format(new Date(v.membershipSubmittedAt))} · </>}
                          {v.membershipDecidedAt && tab !== 'pending' && <>{t.decided}: {date.format(new Date(v.membershipDecidedAt))} · </>}
                          {t.fee}: {v.feePaidYear ?? t.notPaid} · {t.id}: {v.idCopy ? t.ok : t.missing}
                        </p>
                        {v.membershipNote && tab === 'rejected' && <p className="ajf-member__note">{v.membershipNote}</p>}
                      </div>
                      <div className="ajf-member__actions">
                        <a className="ajf-btn" href={memberPath(v.id)}>{t.file}</a>
                        <a className="ajf-btn" href={`${memberPath(v.id)}/form`} target="_blank" rel="noopener">{t.form}</a>
                        <a className="ajf-btn" href={`${memberPath(v.id)}/form?print=1`} target="_blank" rel="noopener">PDF ⤓</a>
                        {photoUrl(v) && <a className="ajf-btn" href={photoUrl(v)!} download>{t.photo} ⤓</a>}
                        {(tab === 'pending' || tab === 'rejected') && <MembershipActions id={v.id} lang={lang} />}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </Gutter>
    </DefaultTemplate>
  )
}
