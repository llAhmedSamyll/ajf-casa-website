import { faSvg } from '../components/faSvg.ts'
import {
  ANNUAL_FEE_MAD, committeeOptions, educationLevelOptions, idDocTypeOptions, languageOptions, maritalStatusOptions, skillOptions, yesNoOptions,
  type Option,
} from './officialForm.ts'
import { decrypt, isEncrypted } from './crypto.ts'
import { membershipNumber } from './volunteerProfile.ts'
import { PRINT_SCRIPT } from './printScript.ts'
import { VIEWER_CSS, viewerScript } from './inlineViewer.ts'

type Lang = 'ar' | 'fr'
type FileDoc = { id: number; url?: string | null; filename?: string | null; mimeType?: string | null } | number | null | undefined
export type MemberDoc = Record<string, unknown> & { id: number }

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const pick = (opts: Option[], v: unknown, lang: Lang) => opts.find((o) => o.value === v)?.label[lang] ?? (v ? String(v) : '—')
const many = (opts: Option[], v: unknown, lang: Lang) => (Array.isArray(v) && v.length ? v.map((x) => pick(opts, x, lang)).join(lang === 'ar' ? '، ' : ', ') : '—')
const file = (f: FileDoc) => (f && typeof f === 'object' && f.url ? f : null)
const day = (lang: Lang, v: unknown) =>
  v ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', { timeZone: 'Africa/Casablanca', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(String(v))) : '—'

const L = {
  ar: {
    title: 'ملف الانخراط', memberNo: 'رقم العضوية', inApp: 'لحفظ PDF افتح هذه الصفحة في Chrome أو Safari (القائمة ⋮ ← فتح في المتصفح).', next: 'مسح التالي', form2: 'الاستمارة الرسمية', print: 'طباعة / حفظ PDF', admin: 'فتح في لوحة التحكم', download: 'تحميل', open: 'فتح',
    official: 'بيانات الاستمارة الرسمية', identity: 'إثبات الهوية', extra: 'بيانات إضافية', membership: 'الانخراط', paper: 'الملف الورقي',
    photo1: 'الصورة 1', photo2: 'الصورة 2', noPhoto: 'لا توجد صورة',
    familyName: 'الاسم العائلي', firstName: 'الاسم الشخصي', educationLevel: 'المستوى الدراسي', specialization: 'التخصص الدراسي', profession: 'المهنة',
    nationalId: 'رقم البطاقة الوطنية', address: 'العنوان', email: 'البريد الإلكتروني', maritalStatus: 'الحالة العائلية',
    priorMembership: 'سبق له الانخراط في جمعية', when: 'متى', which: 'اسم الجمعية', languages: 'اللغات', skills: 'المهارات', otherSkills: 'مهارات أخرى', committees: 'اللجان',
    docType: 'نوع الوثيقة', front: 'الوجه الأمامي / صفحة الجواز', back: 'الوجه الخلفي', none: 'غير مرفوعة', idOff: 'جمع وثائق الهوية غير مفعّل في إعدادات التطوع.',
    phone: 'الهاتف', birthDate: 'تاريخ الازدياد', consent: 'الموافقة على القانون الأساسي والداخلي', consentOn: 'وافق في',
    status: 'الحالة', submitted: 'أُرسلت في', decided: 'القرار في', fee: `واجب الانخراط (${ANNUAL_FEE_MAD} درهم)`, feeYear: 'مؤدى عن سنة', notPaid: 'غير مسجل',
    photos: 'صورتان شمسيتان', idCopy: 'نسخة البطاقة', form: 'الاستمارة موقعة', yes: 'تم التسليم', no: 'لم يُسلَّم',
    sigMember: 'توقيع المنخرط(ة)', sigOffice: 'توقيع وختم المكتب المسير', approve: 'قبول الانخراط', ret: 'إرجاع للتصحيح', retNote: 'ما الذي يجب تصحيحه؟',
    approveConfirm: `تأكيد: أدى ${ANNUAL_FEE_MAD} درهم وراجعتَ الاستمارة والوثائق؟`, done: 'تم. حدّث الصفحة.',
    statuses: { applicant: 'لم تُرسل الاستمارة بعد', pending: 'في انتظار الموافقة', member: 'عضو منخرط', rejected: 'أُعيدت للتصحيح', former: 'عضو سابق' } as Record<string, string>,
    watermark: 'وثيقة داخلية — بيانات شخصية محمية بالقانون 09-08',
  },
  fr: {
    title: 'Dossier d’adhésion', memberNo: 'N° de membre', inApp: 'Pour enregistrer en PDF, ouvrez cette page dans Chrome ou Safari (menu ⋮ → Ouvrir dans le navigateur).', next: 'Scanner le suivant', form2: 'Formulaire officiel', print: 'Imprimer / PDF', admin: 'Ouvrir dans l’administration', download: 'Télécharger', open: 'Ouvrir',
    official: 'Formulaire officiel', identity: 'Pièce d’identité', extra: 'Données supplémentaires', membership: 'Adhésion', paper: 'Dossier papier',
    photo1: 'Photo 1', photo2: 'Photo 2', noPhoto: 'Pas de photo',
    familyName: 'Nom', firstName: 'Prénom', educationLevel: 'Niveau d’études', specialization: 'Spécialité', profession: 'Profession',
    nationalId: 'N° CIN', address: 'Adresse', email: 'E-mail', maritalStatus: 'Situation familiale',
    priorMembership: 'Déjà membre d’une association', when: 'Quand', which: 'Association', languages: 'Langues', skills: 'Compétences', otherSkills: 'Autres compétences', committees: 'Commissions',
    docType: 'Type de pièce', front: 'Recto / page du passeport', back: 'Verso', none: 'Non envoyée', idOff: 'La collecte des pièces d’identité est désactivée dans les réglages bénévoles.',
    phone: 'Téléphone', birthDate: 'Date de naissance', consent: 'Acceptation des statuts et du règlement', consentOn: 'Acceptée le',
    status: 'État', submitted: 'Envoyé le', decided: 'Décision le', fee: `Cotisation (${ANNUAL_FEE_MAD} MAD)`, feeYear: 'Réglée pour', notPaid: 'Non enregistrée',
    photos: '2 photos d’identité', idCopy: 'Copie de la pièce', form: 'Formulaire signé', yes: 'Reçu', no: 'Non reçu',
    sigMember: 'Signature de l’adhérent(e)', sigOffice: 'Signature et cachet du bureau', approve: 'Valider l’adhésion', ret: 'Renvoyer pour correction', retNote: 'Que faut-il corriger ?',
    approveConfirm: `Confirmer : cotisation de ${ANNUAL_FEE_MAD} MAD réglée, formulaire et pièces vérifiés ?`, done: 'Fait. Actualisez la page.',
    statuses: { applicant: 'Formulaire non envoyé', pending: 'En attente de validation', member: 'Membre adhérent', rejected: 'Renvoyé pour correction', former: 'Ancien membre' } as Record<string, string>,
    watermark: 'Document interne — données personnelles protégées (loi 09-08)',
  },
}

function media(f: FileDoc, label: string, t: (typeof L)['ar'], big = false) {
  const x = file(f)
  if (!x) return `<figure class="doc empty"><div class="ph">${esc(t.none)}</div><figcaption>${esc(label)}</figcaption></figure>`
  const pdf = (x.mimeType ?? '').includes('pdf') || /\.pdf$/i.test(x.filename ?? '')
  const url = esc(x.url)
  return `<figure class="doc${big ? ' big' : ''}">
    ${pdf ? `<a class="ph pdf" href="${url}" data-view="pdf" data-name="${esc(label)}" data-file="${esc(x.filename ?? 'file.pdf')}">PDF</a>` : `<a href="${url}" data-view="image" data-name="${esc(label)}" data-file="${esc(x.filename ?? 'photo')}" aria-label="${esc(label)}"><img src="${url}" alt="${esc(label)}"></a>`}
    <figcaption>${esc(label)} · <a href="${url}" download="${esc(x.filename ?? 'file')}">${esc(t.download)}</a></figcaption>
  </figure>`
}

/**
 * The member's complete file as one printable page (A4): official form in its own order, photos,
 * identity documents and membership state. Shown only to admins / volunteer managers.
 */
export function renderMemberFile(v: MemberDoc, { lang, canDecide, adminUrl, idEnabled, formUrl }: { lang: Lang; canDecide: boolean; adminUrl: string; idEnabled: boolean; formUrl?: string }) {
  const t = L[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const nationalIdRaw = v.nationalId
  const nationalId = typeof nationalIdRaw === 'string' && isEncrypted(nationalIdRaw) ? decrypt(nationalIdRaw) ?? '—' : (nationalIdRaw as string) || '—'
  const status = String(v.memberStatus ?? 'applicant')
  const row = (k: string, val: string) => `<div class="row"><dt>${esc(k)}</dt><dd>${esc(val || '—')}</dd></div>`
  const phone = String(v.username ?? '').replace(/^212(\d{9})$/, '0$1')
  const check = (b: unknown) => `<span class="pill ${b ? 'ok' : 'no'}">${esc(b ? t.yes : t.no)}</span>`

  return `<!doctype html><html lang="${lang === 'ar' ? 'ar-MA' : 'fr-MA'}" dir="${dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(t.title)} — ${esc(v.fullName)}</title>
<style>
@font-face{font-family:Cairo;font-weight:200 1000;font-display:swap;src:url(/fonts/cairo/cairo-arabic-wght-normal.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:Cairo;font-weight:200 1000;font-display:swap;src:url(/fonts/cairo/cairo-latin-wght-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+200F,U+2012-206F,U+20AC,U+2122}
:root{--g:#1D7747;--t:#1A2B22;--m:#4B5D53;--b:#DBE7DF;--s:#EDF5F0;--a:#A04009}
*{box-sizing:border-box}body{margin:0;background:#F6FAF7;color:var(--t);font:14px/1.6 Cairo,system-ui,-apple-system,'Segoe UI',sans-serif}
.bar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;background:#E4F3E9;color:#17301F;border-bottom:1px solid #C6DFCF}
.bar strong{margin-inline-end:auto}.bar a,.bar button{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:4px 13px;border-radius:9px;border:1px solid #B9D3C4;background:#fff;color:#17301F;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
.bar .go{background:var(--g);border-color:var(--g);color:#fff}.bar .ret{background:var(--a);border-color:var(--a);color:#fff}.bar .inapp{flex-basis:100%;padding:8px 12px;border-radius:10px;background:#A04009;color:#fff;font-weight:700}.bar .inapp[hidden]{display:none}
.page{max-width:900px;margin:18px auto;background:#fff;border-radius:16px;padding:22px;border:1px solid var(--b)}
header{display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:center;border-bottom:2px solid var(--g);padding-bottom:12px;margin-bottom:14px}
header img.logo{width:52px}header h1{margin:0;font-size:1.2rem}header p{margin:2px 0 0;color:var(--m)}
.status{padding:6px 14px;border-radius:999px;font-weight:800;background:var(--s)}.status.member{background:#E3F1E7;color:var(--g)}.status.pending{background:#FCEBDD;color:#9A3C08}.status.rejected{background:#FBE4E6;color:#B5142B}
.photos{display:flex;gap:12px;flex-wrap:wrap}
h2{font-size:1.05rem;margin:22px 0 10px;padding:6px 12px;border-radius:8px;background:var(--s)}
dl{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px}.row{display:grid;grid-template-columns:42% 1fr;gap:10px;padding:7px 0;border-bottom:1px dashed var(--b)}
bdi{white-space:nowrap}dt{color:var(--m);font-weight:600}dd{margin:0;font-weight:700;overflow-wrap:anywhere}
.docs{display:flex;gap:14px;flex-wrap:wrap}.doc{margin:0;width:200px}.doc.big{width:260px}.doc img,.doc .ph{display:grid;place-items:center;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;border:1px solid var(--b);background:var(--s);color:var(--m);font-weight:800;text-decoration:none}
.photos .doc img,.photos .doc .ph{aspect-ratio:3/4;width:130px}.photos .doc{width:130px}
figcaption{font-size:.82rem;color:var(--m);margin-top:4px}figcaption a{color:var(--g);font-weight:700}
.pill{display:inline-block;padding:1px 10px;border-radius:999px;font-size:.82rem;font-weight:800}.pill.ok{background:#E3F1E7;color:var(--g)}.pill.no{background:#FCEBDD;color:#9A3C08}
.note{padding:10px 14px;border-radius:10px;background:#FCEBDD;color:#5c2605}
.sig{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:36px}.sig div{border-top:1.5px solid var(--t);padding-top:6px;color:var(--m);min-height:70px}
.wm{margin-top:20px;text-align:center;font-size:.78rem;color:var(--m)}
dialog{border:0;border-radius:14px;padding:20px;max-width:420px;width:92vw}dialog textarea{width:100%;min-height:90px;font:inherit;padding:8px;border-radius:8px;border:1px solid var(--b)}
dialog menu{display:flex;gap:8px;padding:0;margin:12px 0 0;justify-content:flex-end}dialog button{min-height:40px;padding:6px 14px;border-radius:999px;border:0;font:inherit;font-weight:700;cursor:pointer}
@media(max-width:640px){dl{grid-template-columns:1fr}header{grid-template-columns:auto 1fr}.status{grid-column:1/-1;justify-self:start}.page{padding:14px;margin:0;border-radius:0;border:0}}
${VIEWER_CSS}
@media print{body{background:#fff}.bar,.no-print{display:none!important}.page{box-shadow:none;margin:0;max-width:none;padding:0}@page{size:A4;margin:14mm}a{color:inherit;text-decoration:none}figcaption a{display:none}}
</style></head><body>
<div class="bar no-print"><strong>${esc(t.title)}</strong>
${canDecide && (status === 'pending' || status === 'rejected') ? `<button class="go" id="approve">${faSvg('check')} ${esc(t.approve)}</button><button class="ret" id="return">${faSvg('undo')} ${esc(t.ret)}</button>` : ''}
<a class="go" href="/admin?scan=1" data-nav>${faSvg('qrcode')} ${esc(t.next)}</a>${formUrl ? `<a href="${esc(formUrl)}" data-view="page" data-name="${esc(t.form2)}">${faSvg('file')} ${esc(t.form2)}</a>` : ''}<button type="button" onclick="ajfPrint()">${faSvg('print')} ${esc(t.print)}</button><a href="${esc(adminUrl)}" data-nav>${esc(t.admin)}</a><small class="inapp" data-inapp hidden>${esc(t.inApp)}</small></div>
<main class="page">
<header><img class="logo" src="/brand/mark.png" alt=""><div><h1>${esc(v.fullName)}</h1><p>${esc(t.title)} · AJF CASA · ${status === 'member' || status === 'former' ? `${esc(t.memberNo)} <bdi dir="ltr"><b>${esc(membershipNumber(v.id))}</b></bdi>` : `#${esc(v.id)}`}</p></div><span class="status ${esc(status)}">${esc(t.statuses[status] ?? status)}</span></header>
${status === 'rejected' && v.membershipNote ? `<p class="note">${esc(v.membershipNote)}</p>` : ''}
<div class="photos">${media(v.photo as FileDoc, t.photo1, t)}${media(v.photo2 as FileDoc, t.photo2, t)}</div>
<h2>${esc(t.official)}</h2><dl>
${row(t.familyName, String(v.familyName ?? ''))}${row(t.firstName, String(v.firstName ?? ''))}
${row(t.educationLevel, pick(educationLevelOptions, v.educationLevel, lang))}${row(t.specialization, String(v.specialization ?? ''))}
${row(t.profession, String(v.profession ?? ''))}${row(t.nationalId, nationalId)}
${row(t.address, String(v.address ?? ''))}${row(t.email, String(v.email ?? ''))}
${row(t.maritalStatus, pick(maritalStatusOptions, v.maritalStatus, lang))}${row(t.priorMembership, pick(yesNoOptions, v.priorMembership, lang))}
${v.priorMembership === 'yes' ? row(t.when, String(v.priorMembershipWhen ?? '')) + row(t.which, String(v.priorMembershipName ?? '')) : ''}
${row(t.languages, many(languageOptions, v.languages, lang))}${row(t.committees, many(committeeOptions, v.committees, lang))}
${row(t.skills, many(skillOptions, v.skills, lang))}${row(t.otherSkills, String(v.otherSkills ?? ''))}
${row(t.consent, v.formConsent ? `${t.consentOn} ${day(lang, v.formConsentAt)}` : '—')}
</dl>
<h2>${esc(t.identity)}</h2>
${idEnabled || file(v.idCopy as FileDoc) ? `<dl>${row(t.docType, pick(idDocTypeOptions, v.idDocType, lang))}</dl><div class="docs" style="margin-top:10px">${media(v.idCopy as FileDoc, t.front, t, true)}${v.idDocType === 'passport' ? '' : media(v.idCopyBack as FileDoc, t.back, t, true)}</div>` : `<p class="note">${esc(t.idOff)}</p>`}
<h2>${esc(t.extra)}</h2><dl>${row(t.phone, phone)}${row(t.birthDate, day(lang, v.birthDate))}</dl>
<h2>${esc(t.membership)}</h2><dl>
${row(t.status, t.statuses[status] ?? status)}${row(t.submitted, day(lang, v.membershipSubmittedAt))}
${row(t.decided, day(lang, v.membershipDecidedAt))}${row(t.fee, v.feePaidYear ? `${t.feeYear} ${v.feePaidYear}` : t.notPaid)}
</dl>
<h2>${esc(t.paper)}</h2><dl>
<div class="row"><dt>${esc(t.photos)}</dt><dd>${check(v.filePhotos)}</dd></div><div class="row"><dt>${esc(t.idCopy)}</dt><dd>${check(v.fileIdCopy)}</dd></div>
<div class="row"><dt>${esc(t.form)}</dt><dd>${check(v.fileForm)}</dd></div>
</dl>
<div class="sig"><div>${esc(t.sigMember)}</div><div>${esc(t.sigOffice)}</div></div>
<p class="wm">${esc(t.watermark)}</p>
</main>
${canDecide ? `<dialog id="dlg"><form method="dialog"><label>${esc(t.retNote)}<textarea id="note" required maxlength="600"></textarea></label><menu><button value="cancel">✕</button><button value="ok" style="background:#B4470A;color:#fff">${esc(t.ret)}</button></menu></form></dialog>
<script>
(function(){var id=${JSON.stringify(v.id)};function send(b){return fetch('/api/volunteers/'+id+'/membership',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j.errors&&j.errors[0]&&j.errors[0].message)||r.status);location.reload()})}).catch(function(e){alert(e.message)})}
var a=document.getElementById('approve');if(a)a.onclick=function(){if(confirm(${JSON.stringify(t.approveConfirm)}))send({decision:'approve'})};
var r=document.getElementById('return'),d=document.getElementById('dlg');if(r)r.onclick=function(){d.showModal()};
d.addEventListener('close',function(){if(d.returnValue==='ok'){var n=document.getElementById('note').value.trim();if(n)send({decision:'return',note:n})}});})();
</script>` : ''}
<script>${PRINT_SCRIPT}</script>
<script>${viewerScript(lang)}</script>
</body></html>`
}
