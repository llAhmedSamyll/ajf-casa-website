import type { ReactNode } from 'react'

import { Fa } from '../Fa.tsx'
import { memberPath } from '../../lib/memberCard.ts'
import { personKind } from '../../lib/people.ts'
import { membershipNumber } from '../../lib/volunteerProfile.ts'
import { ViewFileLink } from '../FileViewer.tsx'
import { ActionButton, NoteAction } from './DashboardUI.tsx'
import { DataList, IconLink, Status } from './DashList.tsx'

type L = 'ar' | 'fr'
export type Person = {
  id: number; fullName?: string | null; email?: string | null; username?: string | null; memberStatus?: string | null; accountStatus?: string | null
  membershipSubmittedAt?: string | null; membershipDecidedAt?: string | null; membershipNote?: string | null; feePaidYear?: number | null
  idCopy?: unknown; photo?: unknown; totalHours?: number | null; createdAt: string; editRequestNote?: string | null; editRequestedAt?: string | null; emailVerifiedAt?: string | null
}
export type Counts = Record<number, { all: number; waiting: number }>

export const peopleCopy = {
  ar: {
    edit: 'تعديل', open: 'فتح السجل', none: '—', noMatch: (q: string) => `لا أحد يطابق «${q}» في هذه القائمة.`,
    kind: { volunteer: 'متطوع', member: 'عضو منخرط', both: 'عضو منخرط ومتطوع', volunteerApplyingForMembership: 'متطوع · طلب انخراط' } as Record<string, string>,
    v: {
      cols: { person: 'المتطوع', kind: 'الصفة', apps: 'طلبات التطوع', hours: 'ساعات التطوع', since: 'سجّل في', account: 'الحساب' },
      waiting: (n: number) => `${n} تنتظر قرارك`, active: 'نشط', suspended: 'موقوف', seeApps: 'طلباته',
      suspend: 'إيقاف الحساب', suspendQ: 'إيقاف حساب هذا المتطوع؟', suspendMsg: 'لن يستطيع التقديم على فرص جديدة. طلباته وساعاته تبقى، ولا يتغير انخراطه إن كان عضوًا.', suspendedDone: 'أُوقف الحساب.',
      activate: 'تفعيل الحساب', activated: 'فُعّل الحساب.',
      emailNo: 'البريد غير مؤكد', confirmEmail: 'تأكيد البريد يدويًا', confirmEmailQ: 'هل تحققت من أن هذا البريد لصاحب الحساب؟', confirmEmailMsg: 'استعمله فقط إن تحققت منه بنفسك (بالهاتف أو بالمقر). بعده يستطيع التقديم على الفرص. يُسجَّل في سجل العمليات.', emailDone: 'أُكّد البريد.',
      empty: 'لا يوجد متطوعون هنا.',
    },
    m: {
      cols: { person: 'العضو المنخرط', since: 'عضو منذ', fee: 'واجب السنة', id: 'وثيقة الهوية', also: 'يتطوع أيضًا؟' },
      req: { person: 'صاحب الطلب', sent: 'أرسل الاستمارة', fee: 'الواجب', id: 'وثيقة الهوية', asked: 'تاريخ الطلب', reason: 'السبب', note: 'ما طُلب تصحيحه' },
      paid: (y: number) => `مؤدى ${y}`, notPaid: (y: number) => `لم يُؤدَّ ${y}`, notYet: 'لم يُسجَّل', uploaded: 'مرفوعة', missing: 'ناقصة', yes: 'نعم', no: 'لا',
      approve: 'قبول الانخراط', approveQ: 'قبول هذا الشخص عضوًا منخرطًا؟', approveMsg: 'أكّد أنه أدى 100 درهم بالمقر وأنك راجعت الاستمارة والوثائق. لا علاقة لهذا بطلبات تطوعه.', approved: 'أصبح عضوًا منخرطًا، وظهرت بطاقة عضويته في حسابه.',
      ret: 'إرجاع للتصحيح', retNote: 'ما الذي يجب تصحيحه؟ (سيصله هذا النص)', retSend: 'إرسال الملاحظة', returned: 'أُرجعت الاستمارة مع ملاحظتك.',
      file: 'ملف العضو', formFile: 'ملف الطلب', form: 'الاستمارة PDF',
      pay: (y: number) => `تسجيل أداء ${y}`, payQ: (y: number) => `أدى هذا العضو واجب ${y} (100 درهم)؟`, payMsg: 'يُسجَّل الأداء في ملفه ويراه في حسابه.', payDone: 'سُجّل الأداء.',
      allow: 'السماح بتعديل واحد', allowQ: 'السماح له بتعديل استمارته مرة واحدة؟', allowMsg: 'تُفتح الاستمارة له، ثم تُقفل تلقائيًا بعد أن يحفظ.', allowed: 'سُمح بتعديل واحد.',
      keep: 'إبقاؤها مقفلة', keepQ: 'رفض طلب التعديل؟', keepMsg: 'تبقى الاستمارة مقفلة كما هي.', kept: 'بقيت الاستمارة مقفلة.',
      empty: 'لا أعضاء منخرطون بعد.', emptyReq: 'لا طلبات انخراط الآن.', emptyEdits: 'لا توجد طلبات تعديل.', emptyReturned: 'لا توجد استمارات أُعيدت للتصحيح.', emptyFormer: 'لا يوجد أعضاء سابقون.',
    },
  },
  fr: {
    edit: 'Modifier', open: 'Ouvrir la fiche', none: '—', noMatch: (q: string) => `Personne ne correspond à « ${q} » dans cette liste.`,
    kind: { volunteer: 'Bénévole', member: 'Membre adhérent', both: 'Membre et bénévole', volunteerApplyingForMembership: 'Bénévole · adhésion demandée' } as Record<string, string>,
    v: {
      cols: { person: 'Bénévole', kind: 'Statut', apps: 'Candidatures', hours: 'Heures de bénévolat', since: 'Inscrit le', account: 'Compte' },
      waiting: (n: number) => `${n} à décider`, active: 'Actif', suspended: 'Suspendu', seeApps: 'Ses candidatures',
      suspend: 'Suspendre', suspendQ: 'Suspendre le compte de ce bénévole ?', suspendMsg: 'Il ne pourra plus postuler. Ses candidatures et ses heures restent, et son adhésion ne change pas s’il est membre.', suspendedDone: 'Compte suspendu.',
      activate: 'Réactiver', activated: 'Compte réactivé.',
      emailNo: 'E-mail non confirmé', confirmEmail: 'Confirmer l’e-mail à la main', confirmEmailQ: 'Avez-vous vérifié que cet e-mail est bien le sien ?', confirmEmailMsg: 'À utiliser seulement si vous l’avez vérifié vous-même (téléphone ou siège). La personne pourra ensuite postuler. C’est noté dans le journal.', emailDone: 'E-mail confirmé.',
      empty: 'Aucun bénévole ici.',
    },
    m: {
      cols: { person: 'Membre adhérent', since: 'Membre depuis', fee: 'Cotisation', id: 'Pièce d’identité', also: 'Aussi bénévole ?' },
      req: { person: 'Demandeur', sent: 'Formulaire envoyé', fee: 'Cotisation', id: 'Pièce d’identité', asked: 'Demandé le', reason: 'Motif', note: 'À corriger' },
      paid: (y: number) => `Réglée ${y}`, notPaid: (y: number) => `Non réglée ${y}`, notYet: 'Non enregistrée', uploaded: 'Envoyée', missing: 'Manquante', yes: 'Oui', no: 'Non',
      approve: 'Valider l’adhésion', approveQ: 'Accepter cette personne comme membre adhérent ?', approveMsg: 'Confirmez les 100 MAD réglés au siège et la vérification du formulaire et des pièces. Sans rapport avec ses candidatures bénévoles.', approved: 'C’est un membre adhérent : sa carte est visible dans son espace.',
      ret: 'Renvoyer pour correction', retNote: 'Que faut-il corriger ? (ce texte lui sera envoyé)', retSend: 'Envoyer le message', returned: 'Formulaire renvoyé avec votre message.',
      file: 'Dossier du membre', formFile: 'Dossier de demande', form: 'Formulaire PDF',
      pay: (y: number) => `Cotisation ${y} réglée`, payQ: (y: number) => `Ce membre a réglé la cotisation ${y} (100 MAD) ?`, payMsg: 'Le règlement est noté dans son dossier et visible dans son espace.', payDone: 'Règlement enregistré.',
      allow: 'Autoriser une modification', allowQ: 'Autoriser une modification du formulaire ?', allowMsg: 'Le formulaire s’ouvre pour la personne, puis se verrouille dès l’enregistrement.', allowed: 'Une modification est autorisée.',
      keep: 'Garder verrouillé', keepQ: 'Refuser la demande de modification ?', keepMsg: 'Le formulaire reste verrouillé tel quel.', kept: 'Le formulaire reste verrouillé.',
      empty: 'Aucun membre adhérent ici pour l’instant.', emptyReq: 'Aucune demande d’adhésion pour l’instant.', emptyEdits: 'Aucune demande de modification.', emptyReturned: 'Aucun formulaire renvoyé pour correction.', emptyFormer: 'Aucun ancien membre.',
    },
  },
}

export const localPhone = (p: Person) => String(p.username ?? '').replace(/^212(\d{9})$/, '0$1')
const day = (lang: L, v?: string | null) =>
  v ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Casablanca' }).format(new Date(v)) : '—'
const record = (id: number) => `/admin/collections/volunteers/${id}`
const thisYear = () => new Date().getFullYear()
const who = (p: Person) => p.fullName || p.email || '—'

function Kind({ lang, person, volunteers }: { lang: L; person: Person; volunteers: boolean }) {
  const k = personKind(person.memberStatus, volunteers)
  return <Status tone={k === 'member' || k === 'both' ? 'ok' : k === 'volunteer' ? 'info' : 'wait'}>{peopleCopy[lang].kind[k]}</Status>
}

/** Volunteers only: volunteering facts and actions. No fee, no card, no membership buttons. */
export function VolunteerList({ lang, people, counts, caption, q }: { lang: L; people: Person[]; counts: Counts; caption: string; q?: string }) {
  const c = peopleCopy[lang], t = c.v
  return (
    <DataList
      caption={caption}
      columns={[{ key: 'p', label: t.cols.person }, { key: 'kind', label: t.cols.kind }, { key: 'apps', label: t.cols.apps }, { key: 'hours', label: t.cols.hours }, { key: 'since', label: t.cols.since }]}
      empty={<p>{q ? c.noMatch(q) : t.empty}</p>}
      rows={people.map((v) => {
        const n = counts[v.id] ?? { all: 0, waiting: 0 }
        return {
          id: v.id, title: who(v), sub: <bdi dir="ltr">{localPhone(v)}</bdi>,
          cells: {
            kind: <>{<Kind lang={lang} person={v} volunteers />}{v.accountStatus === 'suspended' && <> <Status tone="no">{t.suspended}</Status></>}{!v.emailVerifiedAt && <> <Status tone="wait">{t.emailNo}</Status></>}</>,
            apps: n.waiting ? <>{n.all} · <Status tone="new">{t.waiting(n.waiting)}</Status></> : n.all,
            hours: v.totalHours ?? 0, since: day(lang, v.createdAt),
          },
          actions: (
            <>
              <IconLink href={record(v.id)} icon="pen" label={c.edit} />
              {!v.emailVerifiedAt && <ActionButton iconOnly lang={lang} icon="mailCheck" label={t.confirmEmail} request={{ url: `/api/volunteers/${v.id}/confirm-email`, method: 'POST', body: {} }} success={t.emailDone} confirm={{ title: t.confirmEmailQ, message: t.confirmEmailMsg, confirm: t.confirmEmail }} />}
              {n.all > 0 && <IconLink href={`/admin/collections/applications?where[or][0][and][0][volunteer][equals]=${v.id}`} icon="clipboard" label={t.seeApps} />}
              {v.accountStatus === 'suspended'
                ? <ActionButton iconOnly lang={lang} tone="primary" icon="unlock" label={t.activate} request={{ url: `/api/volunteers/${v.id}`, body: { accountStatus: 'active' } }} success={t.activated} />
                : <ActionButton iconOnly lang={lang} tone="quiet" icon="lock" label={t.suspend} request={{ url: `/api/volunteers/${v.id}`, body: { accountStatus: 'suspended' } }} success={t.suspendedDone} confirm={{ title: t.suspendQ, message: t.suspendMsg, confirm: t.suspend, danger: true }} />}
            </>
          ),
        }
      })}
    />
  )
}

/** Approved members only: member file, form, yearly fee. */
export function MemberList({ lang, people, both, caption, former = false, q }: { lang: L; people: Person[]; both: Set<number>; caption: string; former?: boolean; q?: string }) {
  const c = peopleCopy[lang], t = c.m, y = thisYear()
  return (
    <DataList
      caption={caption}
      columns={[{ key: 'p', label: t.cols.person }, { key: 'since', label: t.cols.since }, { key: 'fee', label: t.cols.fee }, { key: 'id', label: t.cols.id }, { key: 'also', label: t.cols.also }]}
      empty={<p>{q ? c.noMatch(q) : former ? t.emptyFormer : t.empty}</p>}
      rows={people.map((v) => ({
        id: v.id, title: who(v), sub: <><bdi dir="ltr">{membershipNumber(v.id)}</bdi> · <bdi dir="ltr">{localPhone(v)}</bdi></>,
        cells: {
          since: day(lang, v.membershipDecidedAt),
          fee: (v.feePaidYear ?? 0) >= y ? <Status tone="ok">{t.paid(v.feePaidYear!)}</Status> : <Status tone="wait">{t.notPaid(y)}</Status>,
          id: v.idCopy ? <Status tone="ok">{t.uploaded}</Status> : <Status tone="off">{t.missing}</Status>,
          also: both.has(v.id) ? <Status tone="info">{t.yes}</Status> : t.no,
        },
        actions: (
          <>
            <ViewFileLink className="ajf-icon" tip={t.file} url={memberPath(v.id)} name={`${t.file} — ${who(v)}`} kind="page" printable><Fa name="folder" size={16} /></ViewFileLink>
            {!former && (v.feePaidYear ?? 0) < y && <ActionButton iconOnly lang={lang} tone="primary" icon="check" label={t.pay(y)} request={{ url: `/api/volunteers/${v.id}`, body: { feePaidYear: y } }} success={t.payDone} confirm={{ title: t.payQ(y), message: t.payMsg, confirm: t.pay(y) }} />}
            <IconLink href={record(v.id)} icon="pen" label={c.edit} />
          </>
        ),
      }))}
    />
  )
}

/** Membership requests waiting for a decision, or returned for correction. */
export function MembershipRequests({ lang, people, caption, returned = false, q }: { lang: L; people: Person[]; caption: string; returned?: boolean; q?: string }) {
  const c = peopleCopy[lang], t = c.m
  return (
    <DataList
      caption={caption}
      columns={[{ key: 'p', label: t.req.person }, { key: 'sent', label: t.req.sent }, ...(returned ? [{ key: 'note', label: t.req.note }] : [{ key: 'fee', label: t.req.fee }, { key: 'id', label: t.req.id }])]}
      empty={<p>{q ? c.noMatch(q) : returned ? t.emptyReturned : t.emptyReq}</p>}
      rows={people.map((v) => ({
        id: v.id, title: who(v), sub: <bdi dir="ltr">{localPhone(v)}</bdi>,
        cells: {
          sent: day(lang, v.membershipSubmittedAt), note: v.membershipNote || '—',
          fee: v.feePaidYear ? <Status tone="ok">{t.paid(v.feePaidYear)}</Status> : <Status tone="wait">{t.notYet}</Status>,
          id: v.idCopy ? <Status tone="ok">{t.uploaded}</Status> : <Status tone="off">{t.missing}</Status>,
        },
        actions: (
          <>
            <ActionButton iconOnly lang={lang} tone="primary" icon="check" label={t.approve} request={{ url: `/api/volunteers/${v.id}/membership`, method: 'POST', body: { decision: 'approve' } }} success={t.approved} confirm={{ title: t.approveQ, message: t.approveMsg, confirm: t.approve }} />
            {!returned && <NoteAction iconOnly lang={lang} icon="undo" label={t.ret} placeholder={t.retNote} submit={t.retSend} success={t.returned} request={{ url: `/api/volunteers/${v.id}/membership`, method: 'POST', body: { decision: 'return' } }} />}
            <ViewFileLink className="ajf-icon" tip={t.formFile} url={memberPath(v.id)} name={`${t.formFile} — ${who(v)}`} kind="page" printable><Fa name="folder" size={16} /></ViewFileLink>
            <ViewFileLink className="ajf-icon" tip={t.form} url={`${memberPath(v.id)}/form`} name={`${t.form} — ${who(v)}`} kind="page" printable><Fa name="print" size={16} /></ViewFileLink>
            <IconLink href={record(v.id)} icon="pen" label={c.edit} />
          </>
        ),
      }))}
    />
  )
}

/** People asking to change their locked membership form. */
export function EditRequests({ lang, people, caption, q }: { lang: L; people: Person[]; caption: string; q?: string }) {
  const c = peopleCopy[lang], t = c.m
  return (
    <DataList
      caption={caption}
      columns={[{ key: 'p', label: t.req.person }, { key: 'asked', label: t.req.asked }, { key: 'reason', label: t.req.reason }]}
      empty={<p>{q ? c.noMatch(q) : t.emptyEdits}</p>}
      rows={people.map((v) => ({
        id: v.id, title: who(v), sub: <Kind lang={lang} person={v} volunteers={false} />,
        cells: { asked: day(lang, v.editRequestedAt), reason: v.editRequestNote || '—' },
        actions: (
          <>
            <ActionButton iconOnly lang={lang} tone="primary" icon="unlock" label={t.allow} request={{ url: `/api/volunteers/${v.id}`, body: { editStatus: 'approved' } }} success={t.allowed} confirm={{ title: t.allowQ, message: t.allowMsg, confirm: t.allow }} />
            <ActionButton iconOnly lang={lang} icon="lock" label={t.keep} request={{ url: `/api/volunteers/${v.id}`, body: { editStatus: 'locked' } }} success={t.kept} confirm={{ title: t.keepQ, message: t.keepMsg, confirm: t.keep }} />
            <IconLink href={record(v.id)} icon="pen" label={c.edit} />
          </>
        ),
      }))}
    />
  )
}

/** Small "what this counts" figures at the top of a people section. */
export function PeopleFigures({ items }: { items: { n: ReactNode; label: string }[] }) {
  return <ul className="ajf-figures">{items.map((f) => <li key={f.label}><span className="ajf-figures__n">{f.n}</span><span>{f.label}</span></li>)}</ul>
}
