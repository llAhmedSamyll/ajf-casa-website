import { Gutter } from '@payloadcms/ui'
import type { ServerProps, Where } from 'payload'

import { memberPath } from '../../lib/memberCard.ts'
import { QuickScan } from './QuickScan.tsx'

type L = 'ar' | 'fr'
type Role = 'admin' | 'editor' | 'volunteerManager' | undefined

const copy = {
  ar: {
    hello: 'مرحبًا', roles: { admin: 'مدير', editor: 'محرر المحتوى', volunteerManager: 'مسؤول التطوع' } as Record<string, string>,
    needs: 'يحتاج إلى إجراء', nothing: 'لا شيء الآن', allClear: 'لا توجد مهام معلقة. عمل رائع!',
    q: {
      memberships: 'طلبات انخراط للموافقة', edits: 'طلبات تعديل الاستمارة', applications: 'طلبات تطوع للمراجعة', today: 'أنشطة اليوم (مسح الحضور)', drafts: 'محتوى غير منشور',
    },
    figures: 'أرقام', s: {
      members: 'أعضاء منخرطون', volunteers: 'حسابات المتطوعين', hours: 'ساعات التطوع المحتسبة', missions: 'فرص تطوع مفتوحة', projects: 'مشاريع منشورة', news: 'أخبار منشورة',
    },
    ofN: (n: string) => `من أصل ${n}`,
    quick: 'إجراءات سريعة', a: {
      membership: 'مراجعة الانخراط', scan: 'مسح QR', review: 'مراجعة طلبات التطوع', newOpp: 'فرصة تطوع جديدة', newProject: 'مشروع جديد', newNews: 'خبر جديد', upload: 'رفع صور', site: 'عرض الموقع',
    },
    sections: 'أقسام الإدارة',
    g: {
      volunteers: ['التطوع والانخراط', 'الحسابات، استمارات الانخراط وملفات الهوية'],
      missions: ['الفرص والطلبات', 'فرص التطوع، الطلبات والحضور'],
      content: ['محتوى الموقع', 'الصفحات والمشاريع والأخبار والشركاء'],
      media: ['الصور والملفات', 'مكتبة الصور والملفات الخاصة'],
      settings: ['الإعدادات والإدارة', 'المستخدمون، السجل والإعدادات'],
    } as Record<string, [string, string]>,
    l: {
      membership: 'طلبات الانخراط', volunteers: 'المتطوعون', editRequests: 'طلبات التعديل', volunteerFiles: 'ملفات المتطوعين', volunteerSettings: 'إعدادات التطوع',
      opportunities: 'فرص التطوع', applications: 'طلبات التطوع', scan: 'مسح الحضور', pages: 'الصفحات', projects: 'المشاريع', news: 'الأخبار', partners: 'الشركاء',
      siteSettings: 'إعدادات الموقع', media: 'مكتبة الصور', privateFiles: 'الملفات الخاصة', users: 'المستخدمون', audit: 'سجل العمليات', donation: 'إعدادات التبرع',
    },
    form: 'الاستمارة', formView: 'عرض الاستمارة الرسمية', formPdf: 'تحميل الاستمارة الرسمية PDF',
    membershipQueue: 'آخر طلبات الانخراط', applicationsQueue: 'آخر طلبات التطوع', upcoming: 'الأنشطة القادمة', activity: 'آخر النشاط',
    empty: 'لا شيء هنا.', open: 'فتح', seeAll: 'عرض الكل', published: 'منشور', draft: 'غير منشور',
    types: { projects: 'مشروع', opportunities: 'فرصة', news: 'خبر', pages: 'صفحة' } as Record<string, string>,
    acts: {
      'volunteer.registered': 'تسجيل متطوع', 'volunteer.updated': 'تعديل ملف متطوع', 'volunteer.deleted': 'حذف حساب', 'volunteer.nationalIdViewed': 'اطلاع على رقم البطاقة',
      'membership.submitted': 'إرسال استمارة انخراط', 'membership.approved': 'قبول انخراط', 'membership.returned': 'إرجاع استمارة للتصحيح', 'membership.fileViewed': 'فتح ملف عضو',
      'volunteer.editRequested': 'طلب تعديل استمارة', 'volunteer.editApproved': 'موافقة على تعديل', 'volunteer.editUsed': 'تعديل استمارة', 'volunteer.editRefused': 'رفض طلب تعديل',
      'application.submitted': 'طلب تطوع جديد', 'application.statusChanged': 'تغيير حالة طلب', 'application.withdrawn': 'سحب طلب', 'attendance.scanned': 'تسجيل حضور',
      'attendance.credited': 'احتساب ساعات', 'event.closed': 'إغلاق نشاط', 'retention.cleanup': 'تنظيف البيانات القديمة', 'settings.changed': 'تغيير الإعدادات',
    } as Record<string, string>,
  },
  fr: {
    hello: 'Bonjour', roles: { admin: 'Administrateur', editor: 'Éditeur', volunteerManager: 'Responsable bénévoles' } as Record<string, string>,
    needs: 'À traiter', nothing: 'Rien pour l’instant', allClear: 'Aucune tâche en attente. Beau travail !',
    q: {
      memberships: 'Adhésions à valider', edits: 'Demandes de modification', applications: 'Candidatures à examiner', today: 'Missions du jour (présence)', drafts: 'Contenus non publiés',
    },
    figures: 'Chiffres', s: {
      members: 'Membres adhérents', volunteers: 'Comptes bénévoles', hours: 'Heures créditées', missions: 'Missions ouvertes', projects: 'Projets publiés', news: 'Actualités publiées',
    },
    ofN: (n: string) => `sur ${n}`,
    quick: 'Actions rapides', a: {
      membership: 'Valider les adhésions', scan: 'Scanner un QR', review: 'Examiner les candidatures', newOpp: 'Nouvelle mission', newProject: 'Nouveau projet', newNews: 'Nouvelle actualité', upload: 'Ajouter des images', site: 'Voir le site',
    },
    sections: 'Espaces d’administration',
    g: {
      volunteers: ['Bénévoles et adhésions', 'Comptes, formulaires d’adhésion et pièces'],
      missions: ['Missions et candidatures', 'Missions, candidatures et présence'],
      content: ['Contenu du site', 'Pages, projets, actualités et partenaires'],
      media: ['Images et fichiers', 'Médiathèque et fichiers privés'],
      settings: ['Réglages et administration', 'Utilisateurs, journal et réglages'],
    } as Record<string, [string, string]>,
    l: {
      membership: 'Demandes d’adhésion', volunteers: 'Bénévoles', editRequests: 'Demandes de modification', volunteerFiles: 'Fichiers bénévoles', volunteerSettings: 'Réglages bénévolat',
      opportunities: 'Missions', applications: 'Candidatures', scan: 'Scanner la présence', pages: 'Pages', projects: 'Projets', news: 'Actualités', partners: 'Partenaires',
      siteSettings: 'Réglages du site', media: 'Médiathèque', privateFiles: 'Fichiers privés', users: 'Utilisateurs', audit: 'Journal d’audit', donation: 'Réglages des dons',
    },
    form: 'Formulaire', formView: 'Voir le formulaire officiel', formPdf: 'Télécharger le formulaire officiel (PDF)',
    membershipQueue: 'Dernières demandes d’adhésion', applicationsQueue: 'Dernières candidatures', upcoming: 'Prochaines missions', activity: 'Activité récente',
    empty: 'Rien ici.', open: 'Ouvrir', seeAll: 'Tout voir', published: 'Publié', draft: 'Non publié',
    types: { projects: 'Projet', opportunities: 'Mission', news: 'Actualité', pages: 'Page' } as Record<string, string>,
    acts: {
      'volunteer.registered': 'Inscription bénévole', 'volunteer.updated': 'Profil modifié', 'volunteer.deleted': 'Compte supprimé', 'volunteer.nationalIdViewed': 'Consultation du n° CIN',
      'membership.submitted': 'Formulaire d’adhésion envoyé', 'membership.approved': 'Adhésion validée', 'membership.returned': 'Formulaire renvoyé', 'membership.fileViewed': 'Dossier membre ouvert',
      'volunteer.editRequested': 'Modification demandée', 'volunteer.editApproved': 'Modification autorisée', 'volunteer.editUsed': 'Formulaire modifié', 'volunteer.editRefused': 'Modification refusée',
      'application.submitted': 'Nouvelle candidature', 'application.statusChanged': 'Statut de candidature', 'application.withdrawn': 'Candidature retirée', 'attendance.scanned': 'Présence enregistrée',
      'attendance.credited': 'Heures créditées', 'event.closed': 'Mission clôturée', 'retention.cleanup': 'Nettoyage des données', 'settings.changed': 'Réglages modifiés',
    } as Record<string, string>,
  },
}

type Link = { label: string; href: string; count?: number | null; alert?: boolean }

/**
 * Admin home (replaces Payload's default list of collections): what needs action now, key figures,
 * quick actions and every admin area grouped by task. Each block appears only for the roles that
 * can use it: editor = content and images; volunteer manager = volunteers, memberships, missions;
 * administrator = everything, plus the audit log.
 */
export async function Dashboard({ payload, i18n, user }: ServerProps) {
  const lang: L = i18n?.language === 'fr' ? 'fr' : 'ar'
  const t = copy[lang]
  const role = (user as { role?: string } | undefined)?.role as Role
  const isAdmin = role === 'admin'
  const content = isAdmin || role === 'editor'
  const people = isAdmin || role === 'volunteerManager'
  const missions = isAdmin || role === 'editor' || role === 'volunteerManager'
  const count = async (collection: string, where?: Where) => (await payload.count({ collection: collection as never, where, overrideAccess: true })).totalDocs
  const startOfDay = new Date(); startOfDay.setUTCHours(0, 0, 0, 0)
  const endOfDay = new Date(startOfDay.getTime() + 86_400_000)

  const [pendingMembers, editRequests, pendingApps, todayEvents, drafts, members, volunteers, openMissions, projects, projectsAll, news] = await Promise.all([
    people ? count('volunteers', { memberStatus: { equals: 'pending' } }) : null,
    people ? count('volunteers', { editStatus: { equals: 'requested' } }) : null,
    people ? count('applications', { status: { in: ['submitted', 'reviewing'] } }) : null,
    people ? count('opportunities', { and: [{ startsAt: { less_than: endOfDay.toISOString() } }, { endsAt: { greater_than: startOfDay.toISOString() } }, { state: { not_equals: 'finished' } }] }) : null,
    content ? Promise.all(['pages', 'projects', 'news', 'opportunities'].map((c) => count(c, { published: { not_equals: true } }))).then((n) => n.reduce((a, b) => a + b, 0)) : null,
    people ? count('volunteers', { memberStatus: { equals: 'member' } }) : null,
    people ? count('volunteers') : null,
    missions ? count('opportunities', { and: [{ published: { equals: true } }, { state: { equals: 'open' } }] }) : null,
    content ? count('projects', { published: { equals: true } }) : null,
    content ? count('projects') : null,
    content ? count('news', { published: { equals: true } }) : null,
  ])
  let hours: number | null = null
  if (people) {
    const { docs } = await payload.find({ collection: 'applications', where: { hoursCredited: { exists: true } }, limit: 10000, pagination: false, overrideAccess: true, depth: 0, select: { hoursCredited: true } })
    hours = docs.reduce((sum, d) => sum + ((d as { hoursCredited?: number }).hoursCredited ?? 0), 0)
  }

  const fmt = new Intl.NumberFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA')
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Casablanca', hourCycle: 'h23' })
  const today = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { dateStyle: 'full', timeZone: 'Africa/Casablanca' }).format(new Date())

  const queues = [
    people && { key: 'memberships', label: t.q.memberships, value: pendingMembers, href: '/admin/membership', tone: 'orange' },
    people && { key: 'edits', label: t.q.edits, value: editRequests, href: '/admin/collections/volunteers?where[editStatus][equals]=requested', tone: 'purple' },
    people && { key: 'applications', label: t.q.applications, value: pendingApps, href: '/admin/collections/applications?where[status][in]=submitted,reviewing', tone: 'blue' },
    people && { key: 'today', label: t.q.today, value: todayEvents, href: '/admin/scan', tone: 'green' },
    content && { key: 'drafts', label: t.q.drafts, value: drafts, href: '/admin/collections/projects?where[published][not_equals]=true', tone: 'red' },
  ].filter(Boolean) as { key: string; label: string; value: number | null; href: string; tone: string }[]
  const pendingTotal = queues.reduce((sum, q) => sum + (q.value ?? 0), 0)

  const figures = [
    people && { label: t.s.members, value: members, note: volunteers !== null ? t.ofN(fmt.format(volunteers)) : undefined, tone: 'green', href: '/admin/collections/volunteers?where[memberStatus][equals]=member' },
    people && { label: t.s.hours, value: hours, tone: 'purple' },
    missions && { label: t.s.missions, value: openMissions, tone: 'orange', href: '/admin/collections/opportunities' },
    content && { label: t.s.projects, value: projects, note: projectsAll !== null ? t.ofN(fmt.format(projectsAll)) : undefined, tone: 'blue', href: '/admin/collections/projects' },
    content && { label: t.s.news, value: news, tone: 'red', href: '/admin/collections/news' },
  ].filter(Boolean) as { label: string; value: number | null; note?: string; tone: string; href?: string }[]

  const actions = [
    people && { label: t.a.membership, href: '/admin/membership', icon: '✎' },
    people && { label: t.a.scan, href: '/admin/scan', icon: '▣' },
    people && { label: t.a.review, href: '/admin/collections/applications?where[status][in]=submitted,reviewing', icon: '✓' },
    missions && { label: t.a.newOpp, href: '/admin/collections/opportunities/create', icon: '＋' },
    content && { label: t.a.newProject, href: '/admin/collections/projects/create', icon: '＋' },
    content && { label: t.a.newNews, href: '/admin/collections/news/create', icon: '＋' },
    { label: t.a.upload, href: '/admin/collections/media/create', icon: '⬆' },
    { label: t.a.site, href: `/${lang}`, icon: '↗', external: true },
  ].filter(Boolean) as { label: string; href: string; icon: string; external?: boolean }[]

  const groups = [
    people && { key: 'volunteers', icon: '👥', links: [
      { label: t.l.membership, href: '/admin/membership', count: pendingMembers, alert: Boolean(pendingMembers) },
      { label: t.l.volunteers, href: '/admin/collections/volunteers', count: volunteers },
      { label: t.l.editRequests, href: '/admin/collections/volunteers?where[editStatus][equals]=requested', count: editRequests, alert: Boolean(editRequests) },
      { label: t.l.volunteerFiles, href: '/admin/collections/volunteer-files' },
      isAdmin && { label: t.l.volunteerSettings, href: '/admin/globals/volunteer-settings' },
    ] },
    missions && { key: 'missions', icon: '🤝', links: [
      { label: t.l.opportunities, href: '/admin/collections/opportunities', count: openMissions },
      people && { label: t.l.applications, href: '/admin/collections/applications', count: pendingApps, alert: Boolean(pendingApps) },
      people && { label: t.l.scan, href: '/admin/scan', count: todayEvents },
    ] },
    content && { key: 'content', icon: '📰', links: [
      { label: t.l.pages, href: '/admin/collections/pages' },
      { label: t.l.projects, href: '/admin/collections/projects', count: projectsAll },
      { label: t.l.news, href: '/admin/collections/news' },
      { label: t.l.partners, href: '/admin/collections/partners' },
      { label: t.l.siteSettings, href: '/admin/globals/site-settings' },
    ] },
    { key: 'media', icon: '🖼', links: [
      { label: t.l.media, href: '/admin/collections/media' },
      isAdmin && { label: t.l.privateFiles, href: '/admin/collections/private-files' },
    ] },
    isAdmin && { key: 'settings', icon: '⚙', links: [
      { label: t.l.users, href: '/admin/collections/users' },
      { label: t.l.audit, href: '/admin/collections/audit-logs' },
      { label: t.l.donation, href: '/admin/globals/donation-settings' },
      { label: t.l.volunteerSettings, href: '/admin/globals/volunteer-settings' },
    ] },
  ].filter(Boolean).map((g) => ({ ...(g as { key: string; icon: string; links: (Link | false | null | undefined)[] }), links: (g as { links: (Link | false | null | undefined)[] }).links.filter(Boolean) as Link[] }))

  // Queues and activity panels.
  const memberQueue = people
    ? ((await payload.find({ collection: 'volunteers', where: { memberStatus: { equals: 'pending' } }, sort: 'membershipSubmittedAt', limit: 5, depth: 0, overrideAccess: true, select: { fullName: true, membershipSubmittedAt: true } })).docs as { id: number; fullName?: string; membershipSubmittedAt?: string }[])
    : []
  const appQueue = people
    ? (await payload.find({ collection: 'applications', where: { status: { in: ['submitted', 'reviewing'] } }, sort: 'createdAt', limit: 5, depth: 0, overrideAccess: true })).docs
    : []
  const upcoming = missions
    ? (await payload.find({
      collection: 'opportunities', where: { and: [{ startsAt: { greater_than: startOfDay.toISOString() } }, { state: { not_equals: 'finished' } }] },
      sort: 'startsAt', limit: 5, depth: 0, locale: lang, fallbackLocale: 'ar', overrideAccess: true,
    })).docs
    : []
  type Activity = { key: string; when: string; label: string; detail?: string; href?: string }
  let activity: Activity[] = []
  if (isAdmin) {
    const { docs } = await payload.find({ collection: 'audit-logs', sort: '-createdAt', limit: 8, depth: 0, overrideAccess: true })
    activity = (docs as { id: number; action: string; createdAt: string; actorEmail?: string; actorType?: string; targetCollection?: string; targetId?: string }[]).map((d) => ({
      key: `a${d.id}`, when: d.createdAt, label: t.acts[d.action] ?? d.action,
      detail: d.actorEmail ?? (d.actorType === 'system' ? 'system' : d.actorType === 'volunteer' ? (lang === 'ar' ? 'متطوع' : 'bénévole') : ''),
      href: d.targetCollection && d.targetId && d.targetCollection !== 'volunteer-settings' ? `/admin/collections/${d.targetCollection}/${d.targetId}` : undefined,
    }))
  } else if (content) {
    const lists = await Promise.all((['projects', 'opportunities', 'news', 'pages'] as const).map(async (collection) => {
      const { docs } = await payload.find({ collection, sort: '-updatedAt', limit: 4, depth: 0, locale: lang, fallbackLocale: 'ar', overrideAccess: true })
      return docs.map((d) => ({ key: `${collection}${d.id}`, when: d.updatedAt, label: String((d as { title?: string }).title || '—'), detail: t.types[collection], href: `/admin/collections/${collection}/${d.id}` }))
    }))
    activity = lists.flat().sort((a, b) => b.when.localeCompare(a.when)).slice(0, 8)
  }

  const u = user as { name?: string | null; email?: string | null } | undefined
  const userName = u?.name?.trim() || (u?.email ? String(u.email).split('@')[0] : '')
  const pendingQueues = queues.filter((q) => (q.value ?? 0) > 0)
  const arrow = lang === 'ar' ? '←' : '→'
  return (
    <Gutter>
      <div className="ajf-dash" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <header className="ajf-dash__head">
          <div>
            <p className="ajf-dash__date">{today}</p>
            <h1>{t.hello}{userName ? `${lang === 'ar' ? '، ' : ', '}${userName}` : ''}</h1>
            {role && <span className="ajf-dash__role">{t.roles[role]}</span>}
          </div>
          <div className="ajf-dash__headside">
            {queues.length > 0 && (
              <p className={`ajf-dash__summary ${pendingTotal ? 'is-busy' : 'is-clear'}`}>
                <strong>{fmt.format(pendingTotal)}</strong>
                <span>{pendingTotal ? t.needs : t.allClear}</span>
              </p>
            )}
            <a className="ajf-dash__site" href={`/${lang}`} target="_blank" rel="noopener">↗ {t.a.site}</a>
          </div>
        </header>

        {people && <QuickScan lang={lang} />}

        {queues.length > 0 && (
          <section className="ajf-card ajf-card--alert" aria-labelledby="dash-needs">
            <header className="ajf-card__head"><span aria-hidden="true">!</span><h2 id="dash-needs">{t.needs}</h2>
              {pendingTotal === 0 && <span className="ajf-dash__clear">✓ {t.allClear}</span>}
            </header>
            <ul className="ajf-dash__queues">
              {[...pendingQueues, ...queues.filter((q) => !(q.value ?? 0))].map((q) => (
                <li key={q.key} className={`ajf-tone-${q.tone} ${q.value ? 'has-items' : 'is-empty'}`}>
                  <a href={q.href}>
                    <span className="ajf-dash__qcount">{q.value === null ? '—' : fmt.format(q.value)}</span>
                    <span className="ajf-dash__qlabel">{q.label}</span>
                    <span className="ajf-dash__qnote">{q.value ? `${t.open} ${arrow}` : `✓ ${t.nothing}`}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(people || missions) && (
          <div className="ajf-dash__lists">
            {people && (
              <section className="ajf-card ajf-card--orange" aria-labelledby="dash-mq">
                <header className="ajf-card__head"><span aria-hidden="true">✎</span><h2 id="dash-mq">{t.membershipQueue}</h2>
                  {(pendingMembers ?? 0) > 0 && <span className="ajf-card__badge">{fmt.format(pendingMembers ?? 0)}</span>}
                  <a href="/admin/membership">{t.seeAll} {arrow}</a></header>
                {memberQueue.length ? (
                  <ul className="ajf-dash__recent">
                    {memberQueue.map((v) => (
                      <li key={v.id} className="ajf-dash__mrow"><a href={memberPath(v.id)}>
                        <span className="ajf-dash__title">{v.fullName}</span>
                        {v.membershipSubmittedAt ? <time dateTime={v.membershipSubmittedAt}>{date.format(new Date(v.membershipSubmittedAt))}</time> : <span />}
                      </a>
                        <a className="ajf-dash__chip" href={`/member/${v.id}/form`} target="_blank" rel="noopener" title={t.formView}>▤ {t.form}</a>
                        <a className="ajf-dash__chip" href={`/member/${v.id}/form?print=1`} target="_blank" rel="noopener" title={t.formPdf}>PDF ⤓</a></li>
                    ))}
                  </ul>
                ) : <p className="ajf-dash__empty">✓ {t.empty}</p>}
              </section>
            )}
            {people && (
              <section className="ajf-card ajf-card--blue" aria-labelledby="dash-aq">
                <header className="ajf-card__head"><span aria-hidden="true">✓</span><h2 id="dash-aq">{t.applicationsQueue}</h2>
                  {(pendingApps ?? 0) > 0 && <span className="ajf-card__badge">{fmt.format(pendingApps ?? 0)}</span>}
                  <a href="/admin/collections/applications?where[status][in]=submitted,reviewing">{t.seeAll} {arrow}</a></header>
                {appQueue.length ? (
                  <ul className="ajf-dash__recent">
                    {appQueue.map((a) => (
                      <li key={a.id}><a href={`/admin/collections/applications/${a.id}`}>
                        <span className="ajf-dash__title">{a.volunteerName}<small>{(lang === 'fr' ? a.opportunityTitle?.fr : a.opportunityTitle?.ar) ?? ''}</small></span>
                        <time dateTime={a.createdAt}>{date.format(new Date(a.createdAt))}</time>
                      </a></li>
                    ))}
                  </ul>
                ) : <p className="ajf-dash__empty">✓ {t.empty}</p>}
              </section>
            )}
            {missions && (
              <section className="ajf-card ajf-card--green" aria-labelledby="dash-up">
                <header className="ajf-card__head"><span aria-hidden="true">📅</span><h2 id="dash-up">{t.upcoming}</h2>
                  <a href="/admin/collections/opportunities">{t.seeAll} {arrow}</a></header>
                {upcoming.length ? (
                  <ul className="ajf-dash__recent">
                    {upcoming.map((o) => (
                      <li key={o.id}><a href={`/admin/collections/opportunities/${o.id}`}>
                        <span className="ajf-dash__title">{o.title}{!o.published && <small className="is-draft">{t.draft}</small>}</span>
                        <time dateTime={o.startsAt}>{date.format(new Date(o.startsAt))}</time>
                      </a></li>
                    ))}
                  </ul>
                ) : <p className="ajf-dash__empty">{t.empty}</p>}
              </section>
            )}
          </div>
        )}

        <div className="ajf-dash__two">
          <section className="ajf-card ajf-card--purple" aria-labelledby="dash-figures">
            <header className="ajf-card__head"><span aria-hidden="true">▤</span><h2 id="dash-figures">{t.figures}</h2></header>
            <ul className="ajf-dash__stats">
              {figures.map((f) => {
                const body = (
                  <>
                    <span className="ajf-dash__value">{f.value === null ? '—' : fmt.format(f.value)}</span>
                    <span className="ajf-dash__label">{f.label}</span>
                    {f.note && <span className="ajf-dash__note">{f.note}</span>}
                  </>
                )
                return <li key={f.label} className={`ajf-dash__stat ajf-tone-${f.tone}`}>{f.href ? <a href={f.href}>{body}</a> : <div>{body}</div>}</li>
              })}
            </ul>
          </section>
          <section className="ajf-card ajf-card--slate" aria-labelledby="dash-quick">
            <header className="ajf-card__head"><span aria-hidden="true">⚡</span><h2 id="dash-quick">{t.quick}</h2></header>
            <ul className="ajf-dash__actions">
              {actions.map((a) => (
                <li key={a.href}><a href={a.href} {...(a.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><span aria-hidden="true">{a.icon}</span>{a.label}</a></li>
              ))}
            </ul>
          </section>
        </div>

        <section className="ajf-card ajf-card--slate" aria-labelledby="dash-sections">
          <header className="ajf-card__head"><span aria-hidden="true">▦</span><h2 id="dash-sections">{t.sections}</h2></header>
          <div className="ajf-dash__groups">
            {groups.map((g) => (
              <article key={g.key} className={`ajf-dash__group ajf-group--${g.key}`}>
                <header><span aria-hidden="true">{g.icon}</span><div><h3>{t.g[g.key][0]}</h3><p>{t.g[g.key][1]}</p></div></header>
                <ul>
                  {g.links.map((l) => (
                    <li key={l.href}><a href={l.href} className={l.alert ? 'is-alert' : ''}>
                      <span>{l.label}</span>
                      {typeof l.count === 'number' && <span className={`ajf-dash__count ${l.alert ? 'is-alert' : ''}`}>{fmt.format(l.count)}</span>}
                    </a></li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {activity.length > 0 && (
          <section className="ajf-card ajf-card--slate" aria-labelledby="dash-activity">
            <header className="ajf-card__head"><span aria-hidden="true">↻</span><h2 id="dash-activity">{t.activity}</h2>
              {isAdmin && <a href="/admin/collections/audit-logs">{t.seeAll} {arrow}</a>}</header>
            <ul className="ajf-dash__recent">
              {activity.map((a) => {
                const inner = (
                  <>
                    <span className="ajf-dash__title">{a.label}<small>{a.detail}</small></span>
                    <time dateTime={a.when}>{date.format(new Date(a.when))}</time>
                  </>
                )
                return <li key={a.key}>{a.href ? <a href={a.href}>{inner}</a> : <div className="ajf-dash__row">{inner}</div>}</li>
              })}
            </ul>
          </section>
        )}
      </div>
    </Gutter>
  )
}
