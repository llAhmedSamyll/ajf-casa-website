import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import type { AdminViewServerProps, Where } from 'payload'
import type { ReactNode } from 'react'

import { hasRole } from '../../lib/access.ts'
import { applicationCounts, membersWhere, membersWhoVolunteer, volunteersWhere } from '../../lib/people.ts'
import { Fa } from '../Fa.tsx'
import { FeedbackHost } from './DashboardUI.tsx'
import { Help } from './DashList.tsx'
import { EditRequests, MemberList, MembershipRequests, VolunteerList, type Person } from './PeopleLists.tsx'

type L = 'ar' | 'fr'
const PAGE = 25

const T = {
  ar: {
    only: 'هذه الصفحة للمدير ومسؤول التطوع.', search: 'ابحث بالاسم أو الهاتف أو البريد', go: 'بحث', clear: 'مسح البحث', prev: 'السابق', next: 'التالي', page: (a: number, b: number) => `صفحة ${a} من ${b}`, found: (n: number) => `${n} نتيجة`,
    v: {
      title: 'المتطوعون', help: 'المتطوع له حساب بسيط (الاسم، البريد، المستوى الدراسي، السن، الجنس) ويقدّم على فرص التطوع. لا يحتاج إلى انخراط ولا إلى أداء أي واجب.',
      more: 'إذا كان الشخص عضوًا منخرطًا ويتطوع أيضًا، يظهر هنا وفي صفحة «المنخرطون»، مع علامة «عضو منخرط ومتطوع». إيقاف الحساب يمنع التقديم فقط ولا يغيّر الانخراط.', moreLabel: 'ماذا لو كان متطوعًا ومنخرطًا في الوقت نفسه؟',
      tabs: { all: 'كل المتطوعين', waiting: 'لديهم طلب ينتظر', none: 'لم يقدّموا بعد', suspended: 'حسابات موقوفة' } as Record<string, string>, other: 'انتقل إلى المنخرطين',
    },
    m: {
      title: 'المنخرطون', help: 'العضو المنخرط أرسل استمارة الانخراط الرسمية وأدى 100 درهم ووافقت عليه الجمعية. له بطاقة عضوية (QR) وملف عضو.',
      more: 'قبول الانخراط لا يقبل طلبات التطوع، وقبول طلب تطوع لا يجعل الشخص عضوًا. من لم يرسل استمارة الانخراط لا يظهر هنا أبدًا: ستجده في صفحة «المتطوعون».', moreLabel: 'ما الفرق عن المتطوعين؟',
      tabs: { member: 'الأعضاء', pending: 'طلبات للموافقة', edits: 'طلبات تعديل', rejected: 'أُعيدت للتصحيح', former: 'أعضاء سابقون' } as Record<string, string>, other: 'انتقل إلى المتطوعين',
    },
  },
  fr: {
    only: 'Page réservée aux administrateurs et responsables bénévoles.', search: 'Nom, téléphone ou e-mail', go: 'Rechercher', clear: 'Effacer', prev: 'Précédent', next: 'Suivant', page: (a: number, b: number) => `Page ${a} sur ${b}`, found: (n: number) => `${n} résultat${n > 1 ? 's' : ''}`,
    v: {
      title: 'Bénévoles', help: 'Un bénévole a un compte simple (nom, e-mail, études, âge, genre) et postule aux missions. Ni adhésion ni cotisation ne sont nécessaires.',
      more: 'Une personne à la fois membre et bénévole apparaît ici et dans « Membres », avec la mention « Membre et bénévole ». Suspendre un compte empêche seulement de postuler, sans toucher à l’adhésion.', moreLabel: 'Et si la personne est bénévole et membre ?',
      tabs: { all: 'Tous les bénévoles', waiting: 'Candidature à décider', none: 'Jamais postulé', suspended: 'Comptes suspendus' } as Record<string, string>, other: 'Aller aux membres',
    },
    m: {
      title: 'Membres adhérents', help: 'Un membre adhérent a envoyé le formulaire officiel, réglé 100 MAD et a été validé par l’association. Il a une carte de membre (QR) et un dossier.',
      more: 'Valider une adhésion n’accepte aucune candidature, et accepter une candidature ne crée pas de membre. Qui n’a pas envoyé le formulaire n’apparaît jamais ici : voyez la page « Bénévoles ».', moreLabel: 'Quelle différence avec les bénévoles ?',
      tabs: { member: 'Membres', pending: 'Demandes à valider', edits: 'Modifications demandées', rejected: 'À corriger', former: 'Anciens membres' } as Record<string, string>, other: 'Aller aux bénévoles',
    },
  },
}

const first = (v: unknown) => (Array.isArray(v) ? String(v[0] ?? '') : typeof v === 'string' ? v : '')

/** Search on the same fields everywhere; a Moroccan number typed 06… also finds the stored 2126… */
const searchWhere = (q: string): Where | null => {
  if (!q) return null
  const digits = q.replace(/\D/g, '')
  return { or: [{ fullName: { like: q } }, { email: { like: q } }, ...(digits.length >= 3 ? [{ username: { like: digits.replace(/^0/, '') } }] : [])] }
}

function Frame({ initPageResult, params, searchParams, children }: AdminViewServerProps & { children: ReactNode }) {
  const { req } = initPageResult
  const lang: L = req.i18n.language === 'fr' ? 'fr' : 'ar'
  return (
    <DefaultTemplate i18n={req.i18n} locale={initPageResult.locale} params={params} payload={req.payload} permissions={initPageResult.permissions}
      searchParams={searchParams} user={req.user || undefined} visibleEntities={initPageResult.visibleEntities} viewActions={req.payload.config.admin.components?.actions}>
      <Gutter><div className="ajf-dash ajf-page" dir={lang === 'ar' ? 'rtl' : 'ltr'}>{children}<FeedbackHost lang={lang} /></div></Gutter>
    </DefaultTemplate>
  )
}

function Shell({ lang, path, tab, tabs, counts, labels, q, total, page, pages, title, help, more, moreLabel, other, children }: {
  lang: L; path: string; tab: string; tabs: string[]; counts: Record<string, number>; labels: Record<string, string>; q: string; total: number; page: number; pages: number
  title: string; help: string; more: string; moreLabel: string; other: { href: string; label: string }; children: ReactNode
}) {
  const t = T[lang]
  const url = (o: { tab?: string; page?: number; q?: string }) => { const p = new URLSearchParams({ tab: o.tab ?? tab }); const s = o.q ?? q; if (s) p.set('q', s); if (o.page && o.page > 1) p.set('page', String(o.page)); return `${path}?${p}` }
  return (
    <>
      <header className="ajf-page__head"><h1>{title}</h1><a className="ajf-link" href={other.href}>{other.label} <Fa name="arrow" size={12} className="ajf-flip" /></a></header>
      <Help more={more} moreLabel={moreLabel}>{help}</Help>
      <nav className="ajf-tabs__bar ajf-filters" aria-label={title}>
        {tabs.map((k) => (
          <a key={k} className="ajf-tabs__tab" href={url({ tab: k, q: '' })} aria-current={k === tab ? 'page' : undefined}><span>{labels[k]}</span><span className="ajf-sec__count">{counts[k] ?? 0}</span></a>
        ))}
      </nav>
      <form className="ajf-search" action={path} role="search">
        <input type="hidden" name="tab" value={tab} />
        <input type="search" name="q" defaultValue={q} placeholder={t.search} aria-label={t.search} />
        <button type="submit" className="ajf-btn ajf-btn--primary">{t.go}</button>
        {q && <p><strong>{t.found(total)}</strong> · <a className="ajf-link" href={url({ q: '' })}>{t.clear}</a></p>}
      </form>
      {children}
      {pages > 1 && (
        <nav className="ajf-pager" aria-label={t.page(page, pages)}>
          {page > 1 ? <a className="ajf-btn" href={url({ page: page - 1 })}>{t.prev}</a> : <span />}
          <span>{t.page(page, pages)}</span>
          {page < pages ? <a className="ajf-btn" href={url({ page: page + 1 })}>{t.next}</a> : <span />}
        </nav>
      )}
    </>
  )
}

/** /admin/volunteers — volunteers only (a member appears here only if they also volunteer). */
export async function VolunteersView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const lang: L = req.i18n.language === 'fr' ? 'fr' : 'ar'
  const t = T[lang]
  if (!hasRole(req.user, 'admin', 'volunteerManager')) return <Frame {...props}><h1>{t.v.title}</h1><p>{t.only}</p></Frame>
  const { payload } = req
  const base = volunteersWhere(await membersWhoVolunteer(payload))
  const ids = async (where?: Where) => [...new Set((await payload.find({ collection: 'applications', overrideAccess: true, depth: 0, limit: 0, pagination: false, where, select: { volunteer: true } })).docs.map((d) => { const v = (d as { volunteer?: unknown }).volunteer; return (v && typeof v === 'object' ? (v as { id: number }).id : v) as number }).filter(Boolean))]
  const [waiting, applied] = await Promise.all([ids({ status: { in: ['submitted', 'reviewing'] } }), ids()])
  const filters: Record<string, Where> = {
    all: base,
    waiting: { and: [base, { id: { in: waiting.length ? waiting : [0] } }] },
    none: { and: [base, { id: { not_in: applied.length ? applied : [0] } }] },
    suspended: { and: [base, { accountStatus: { equals: 'suspended' } }] },
  }
  const tabs = Object.keys(filters)
  const tab = tabs.includes(first(props.searchParams?.tab)) ? first(props.searchParams?.tab) : 'all'
  const q = first(props.searchParams?.q).trim().slice(0, 80)
  const s = searchWhere(q)
  const page = Math.max(1, Number(first(props.searchParams?.page)) || 1)
  const [counts, found] = await Promise.all([
    Promise.all(tabs.map(async (k) => [k, (await payload.count({ collection: 'volunteers', overrideAccess: true, where: filters[k] })).totalDocs] as const)).then(Object.fromEntries),
    payload.find({ collection: 'volunteers', overrideAccess: true, depth: 0, limit: PAGE, page, sort: '-createdAt', where: s ? { and: [filters[tab]!, s] } : filters[tab] }),
  ])
  const people = found.docs as unknown as Person[]
  return (
    <Frame {...props}>
      <Shell lang={lang} path="/admin/volunteers" tab={tab} tabs={tabs} counts={counts} labels={t.v.tabs} q={q} total={found.totalDocs} page={found.page ?? 1} pages={found.totalPages}
        title={t.v.title} help={t.v.help} more={t.v.more} moreLabel={t.v.moreLabel} other={{ href: '/admin/membership', label: t.v.other }}>
        <VolunteerList lang={lang} people={people} counts={await applicationCounts(payload, people.map((p) => p.id))} caption={t.v.tabs[tab]!} />
      </Shell>
    </Frame>
  )
}

/** /admin/membership — members and membership requests only (plain volunteers never appear here). */
export async function MembersView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const lang: L = req.i18n.language === 'fr' ? 'fr' : 'ar'
  const t = T[lang]
  if (!hasRole(req.user, 'admin', 'volunteerManager')) return <Frame {...props}><h1>{t.m.title}</h1><p>{t.only}</p></Frame>
  const { payload } = req
  const filters: Record<string, Where> = {
    pending: { memberStatus: { equals: 'pending' } }, member: membersWhere, edits: { editStatus: { equals: 'requested' } },
    rejected: { memberStatus: { equals: 'rejected' } }, former: { memberStatus: { equals: 'former' } },
  }
  const tabs = Object.keys(filters)
  const counts: Record<string, number> = Object.fromEntries(await Promise.all(tabs.map(async (k) => [k, (await payload.count({ collection: 'volunteers', overrideAccess: true, where: filters[k] })).totalDocs] as const)))
  // Opened from an e-mail or the menu: start with what is waiting, else with the members.
  const tab = tabs.includes(first(props.searchParams?.tab)) ? first(props.searchParams?.tab) : counts.pending ? 'pending' : 'member'
  const q = first(props.searchParams?.q).trim().slice(0, 80)
  const s = searchWhere(q)
  const page = Math.max(1, Number(first(props.searchParams?.page)) || 1)
  const found = await payload.find({
    collection: 'volunteers', overrideAccess: true, depth: 0, limit: PAGE, page, where: s ? { and: [filters[tab]!, s] } : filters[tab],
    sort: tab === 'pending' ? 'membershipSubmittedAt' : tab === 'edits' ? 'editRequestedAt' : tab === 'member' ? 'fullName' : '-updatedAt',
  })
  const people = found.docs as unknown as Person[]
  const caption = t.m.tabs[tab]!
  return (
    <Frame {...props}>
      <Shell lang={lang} path="/admin/membership" tab={tab} tabs={tabs} counts={counts} labels={t.m.tabs} q={q} total={found.totalDocs} page={found.page ?? 1} pages={found.totalPages}
        title={t.m.title} help={t.m.help} more={t.m.more} moreLabel={t.m.moreLabel} other={{ href: '/admin/volunteers', label: t.m.other }}>
        {tab === 'pending' || tab === 'rejected' ? <MembershipRequests lang={lang} people={people} caption={caption} returned={tab === 'rejected'} />
          : tab === 'edits' ? <EditRequests lang={lang} people={people} caption={caption} />
          : <MemberList lang={lang} people={people} both={new Set(await membersWhoVolunteer(payload))} caption={caption} former={tab === 'former'} />}
      </Shell>
    </Frame>
  )
}
