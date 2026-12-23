import type { ServerProps } from 'payload'

type L = 'ar' | 'fr'
const copy = {
  ar: {
    hello: 'مرحبًا', intro: 'نظرة سريعة على محتوى الموقع ونشاط الجمعية.',
    projects: 'المشاريع المنشورة', opportunities: 'فرص تطوع مفتوحة', applications: 'طلبات في انتظار المراجعة', volunteers: 'المتطوعون المسجلون', hours: 'ساعات التطوع المحتسبة',
    ofTotal: (n: number) => `من أصل ${n} طلب`, complete: (n: number) => `${n} بملف مكتمل`, scan: 'مسح الحضور', review: 'مراجعة الطلبات',
    queue: 'طلبات تنتظر المراجعة', queueEmpty: 'لا توجد طلبات جديدة.', upcoming: 'الأنشطة القادمة', upcomingEmpty: 'لا توجد أنشطة قادمة.',
    of: (n: number) => `من أصل ${n}`, pendingDrafts: (n: number) => `${n} غير منشور`, soon: 'تُفعَّل مع حسابات المتطوعين',
    quick: 'إجراءات سريعة', recent: 'آخر التعديلات', none: 'لا توجد تعديلات بعد.',
    newProject: 'مشروع جديد', newOpportunity: 'فرصة تطوع جديدة', newNews: 'خبر جديد', upload: 'رفع صورة', settings: 'إعدادات الموقع', viewSite: 'عرض الموقع',
    published: 'منشور', draft: 'غير منشور', types: { projects: 'مشروع', opportunities: 'فرصة تطوع', news: 'خبر', pages: 'صفحة' },
  },
  fr: {
    hello: 'Bonjour', intro: 'Vue d’ensemble du contenu du site et de l’activité de l’association.',
    projects: 'Projets publiés', opportunities: 'Missions ouvertes', applications: 'Candidatures à examiner', volunteers: 'Bénévoles inscrits', hours: 'Heures de bénévolat créditées',
    ofTotal: (n: number) => `sur ${n} au total`, complete: (n: number) => `${n} profils complets`, scan: 'Scanner la présence', review: 'Examiner les candidatures',
    queue: 'Candidatures à examiner', queueEmpty: 'Aucune nouvelle candidature.', upcoming: 'Prochaines missions', upcomingEmpty: 'Aucune mission à venir.',
    of: (n: number) => `sur ${n}`, pendingDrafts: (n: number) => `${n} non publié(s)`, soon: 'Activé avec les comptes bénévoles',
    quick: 'Actions rapides', recent: 'Dernières modifications', none: 'Aucune modification pour le moment.',
    newProject: 'Nouveau projet', newOpportunity: 'Nouvelle mission', newNews: 'Nouvelle actualité', upload: 'Ajouter une image', settings: 'Réglages du site', viewSite: 'Voir le site',
    published: 'Publié', draft: 'Non publié', types: { projects: 'Projet', opportunities: 'Mission', news: 'Actualité', pages: 'Page' },
  },
}

type Recent = { collection: keyof typeof copy.ar.types; id: string | number; title: string; published: boolean; updatedAt: string }

/** Admin home: key numbers, shortcuts by role, and the latest edited items. */
export async function Dashboard({ payload, i18n, user }: ServerProps) {
  const lang: L = i18n?.language === 'fr' ? 'fr' : 'ar'
  const t = copy[lang]
  const role = (user as { role?: string } | undefined)?.role
  const canContent = role === 'admin' || role === 'editor'
  const has = (slug: string) => Boolean((payload.collections as Record<string, unknown>)[slug])
  const count = async (collection: string, where?: Record<string, unknown>) =>
    has(collection) ? (await payload.count({ collection: collection as never, where: where as never, overrideAccess: true })).totalDocs : null

  const seesVolunteers = role === 'admin' || role === 'volunteerManager'
  const [projects, projectsPublished, openOpps, oppsDrafts, applications, pendingApplications, volunteers, completeVolunteers] = await Promise.all([
    count('projects'),
    count('projects', { published: { equals: true } }),
    count('opportunities', { and: [{ published: { equals: true } }, { state: { equals: 'open' } }] }),
    count('opportunities', { published: { not_equals: true } }),
    seesVolunteers ? count('applications') : null,
    seesVolunteers ? count('applications', { status: { in: ['submitted', 'reviewing'] } }) : null,
    seesVolunteers ? count('volunteers') : null,
    seesVolunteers ? count('volunteers', { profileComplete: { equals: true } }) : null,
  ])

  let hours: number | null = null
  if (seesVolunteers && has('applications')) {
    const { docs } = await payload.find({ collection: 'applications', where: { hoursCredited: { exists: true } }, limit: 10000, pagination: false, overrideAccess: true, depth: 0, select: { hoursCredited: true } })
    hours = docs.reduce((sum, d) => sum + ((d as { hoursCredited?: number }).hoursCredited ?? 0), 0)
  }

  const queue = seesVolunteers
    ? (await payload.find({ collection: 'applications', where: { status: { in: ['submitted', 'reviewing'] } }, sort: 'createdAt', limit: 6, depth: 0, overrideAccess: true })).docs
    : []
  const upcoming = (await payload.find({
    collection: 'opportunities', where: { and: [{ startsAt: { greater_than: new Date().toISOString() } }, { state: { not_equals: 'finished' } }] },
    sort: 'startsAt', limit: 4, depth: 0, locale: lang, fallbackLocale: 'ar', overrideAccess: true,
  })).docs

  const recentLists = await Promise.all(
    (['projects', 'opportunities', 'news', 'pages'] as const).map(async (collection) => {
      const { docs } = await payload.find({ collection, sort: '-updatedAt', limit: 5, depth: 0, locale: lang, fallbackLocale: 'ar', overrideAccess: true })
      return docs.map((d) => ({ collection, id: d.id, title: String((d as { title?: string }).title || '—'), published: Boolean((d as { published?: boolean }).published), updatedAt: d.updatedAt }) as Recent)
    }),
  )
  const recent = recentLists.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 7)
  const fmt = new Intl.NumberFormat(lang === 'ar' ? 'ar-MA' : 'fr-MA')
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : 'fr-MA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Casablanca' })

  const stats = [
    { label: t.projects, value: projectsPublished, note: projects !== null ? t.of(projects) : undefined, tone: 'green', href: '/admin/collections/projects' },
    { label: t.opportunities, value: openOpps, note: oppsDrafts ? t.pendingDrafts(oppsDrafts) : undefined, tone: 'orange', href: '/admin/collections/opportunities' },
    { label: t.applications, value: pendingApplications, note: applications !== null ? t.ofTotal(applications) : undefined, tone: 'blue', href: '/admin/collections/applications?where[status][in]=submitted,reviewing' },
    { label: t.volunteers, value: volunteers, note: completeVolunteers !== null ? t.complete(completeVolunteers) : undefined, tone: 'red', href: seesVolunteers ? '/admin/collections/volunteers' : undefined },
    { label: t.hours, value: hours, tone: 'purple' },
  ]

  const actions = [
    canContent && { label: t.newProject, href: '/admin/collections/projects/create', icon: '＋' },
    { label: t.newOpportunity, href: '/admin/collections/opportunities/create', icon: '＋' },
    seesVolunteers && { label: t.scan, href: '/admin/scan', icon: '▣' },
    seesVolunteers && { label: t.review, href: '/admin/collections/applications?where[status][in]=submitted,reviewing', icon: '✓' },
    canContent && { label: t.newNews, href: '/admin/collections/news/create', icon: '＋' },
    { label: t.upload, href: '/admin/collections/media/create', icon: '⬆' },
    canContent && { label: t.settings, href: '/admin/globals/site-settings', icon: '⚙' },
    { label: t.viewSite, href: `/${lang}`, icon: '↗', external: true },
  ].filter(Boolean) as { label: string; href: string; icon: string; external?: boolean }[]

  return (
    <section className="ajf-dash" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="ajf-dash__head">
        <h1>{t.hello}{user && 'email' in user ? `${lang === 'ar' ? '، ' : ', '}${String(user.email).split('@')[0]}` : ''}</h1>
        <p>{t.intro}</p>
      </header>

      <ul className="ajf-dash__stats">
        {stats.map((s) => {
          const body = (
            <>
              <span className="ajf-dash__value">{s.value === null ? '—' : fmt.format(s.value)}</span>
              <span className="ajf-dash__label">{s.label}</span>
              <span className="ajf-dash__note">{s.value === null ? t.soon : s.note ?? '\u00a0'}</span>
            </>
          )
          return (
            <li key={s.label} className={`ajf-dash__stat ajf-tone-${s.tone}${s.value === null ? ' is-soon' : ''}`}>
              {s.href ? <a href={s.href}>{body}</a> : <div>{body}</div>}
            </li>
          )
        })}
      </ul>

      <div className="ajf-dash__grid">
        <div className="ajf-dash__panel">
          <h2>{t.quick}</h2>
          <ul className="ajf-dash__actions">
            {actions.map((a) => (
              <li key={a.href}>
                <a href={a.href} {...(a.external ? { target: '_blank', rel: 'noopener' } : {})}>
                  <span aria-hidden="true">{a.icon}</span>{a.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="ajf-dash__panel">
          <h2>{t.recent}</h2>
          {recent.length ? (
            <ul className="ajf-dash__recent">
              {recent.map((r) => (
                <li key={`${r.collection}-${r.id}`}>
                  <a href={`/admin/collections/${r.collection}/${r.id}`}>
                    <span className="ajf-dash__type">{t.types[r.collection]}</span>
                    <span className="ajf-dash__title">{r.title}</span>
                    <span className={`ajf-status ${r.published ? 'is-on' : 'is-off'}`}>{r.published ? t.published : t.draft}</span>
                    <time dateTime={r.updatedAt}>{date.format(new Date(r.updatedAt))}</time>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t.none}</p>
          )}
        </div>
      </div>

      <div className="ajf-dash__grid" style={{ marginTop: 12 }}>
        <div className="ajf-dash__panel">
          <h2>{t.upcoming}</h2>
          {upcoming.length ? (
            <ul className="ajf-dash__recent">
              {upcoming.map((o) => (
                <li key={o.id}>
                  <a href={`/admin/collections/opportunities/${o.id}`}>
                    <span className="ajf-dash__type">{date.format(new Date(o.startsAt))}</span>
                    <span className="ajf-dash__title">{o.title}</span>
                    <span className={`ajf-status ${o.published ? 'is-on' : 'is-off'}`}>{o.published ? t.published : t.draft}</span>
                    <span />
                  </a>
                </li>
              ))}
            </ul>
          ) : <p>{t.upcomingEmpty}</p>}
        </div>
        {seesVolunteers && (
          <div className="ajf-dash__panel">
            <h2>{t.queue}</h2>
            {queue.length ? (
              <ul className="ajf-dash__recent">
                {queue.map((a) => (
                  <li key={a.id}>
                    <a href={`/admin/collections/applications/${a.id}`}>
                      <span className="ajf-dash__type" dir="ltr">{a.reference}</span>
                      <span className="ajf-dash__title">{a.volunteerName} — {(lang === 'fr' ? a.opportunityTitle?.fr : a.opportunityTitle?.ar) ?? ''}</span>
                      <span className="ajf-status is-new">{a.status === 'reviewing' ? (lang === 'fr' ? 'En examen' : 'قيد المراجعة') : (lang === 'fr' ? 'Nouvelle' : 'جديد')}</span>
                      <time dateTime={a.createdAt}>{date.format(new Date(a.createdAt))}</time>
                    </a>
                  </li>
                ))}
              </ul>
            ) : <p>{t.queueEmpty}</p>}
          </div>
        )}
      </div>
    </section>
  )
}
