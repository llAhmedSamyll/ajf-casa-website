import { faSvg } from '../components/faSvg.ts'
import {
  ANNUAL_FEE_MAD, CONSENT_TEXT, CONSENT_VERSION, committeeOptions, educationLevelOptions, languageOptions, maritalStatusOptions, skillOptions, yesNoOptions,
  type Option,
} from './officialForm.ts'
import { decrypt, isEncrypted } from './crypto.ts'
import type { MemberDoc } from './memberFile.ts'
import { PRINT_SCRIPT } from './printScript.ts'
import { VIEWER_CSS, viewerScript } from './inlineViewer.ts'

/**
 * Digital replica of the association's official membership form (استمارة العضوية, 2025-2026):
 * same sections, fields, options, photo frame, check boxes, place/date and the two signatures, in
 * the same order as the paper form — laid out cleanly on one A4 page and filled with the
 * volunteer's answers. Printed or saved as PDF from the browser (A4, no margins added by the page).
 * The paper form is Arabic only, so the sheet is Arabic; only the toolbar follows the admin language.
 * The annual fee shows the current amount (100 MAD), not the 50 MAD printed on the old paper.
 */
type FileDoc = { url?: string | null } | number | null | undefined
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
export const label = (opts: Option[], v: unknown) => opts.find((o) => o.value === v)?.label.ar ?? (v ? String(v) : '')
export const numericDate = (v: unknown) =>
  v ? new Intl.DateTimeFormat('fr-MA', { timeZone: 'Africa/Casablanca', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(String(v))) : ''

const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.6l3 3L12.8 4.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const box = (on: boolean, text: string) => `<span class="opt${on ? ' on' : ''}"><i class="cb">${on ? TICK : ''}</i>${esc(text)}</span>`
const options = (opts: Option[], chosen: unknown) => {
  const set = new Set(Array.isArray(chosen) ? chosen.map(String) : chosen ? [String(chosen)] : [])
  return opts.map((o) => box(set.has(o.value), o.label.ar)).join('')
}
const field = (name: string, value: unknown, cls = '') => `<div class="f ${cls}"><span class="k">${esc(name)}</span><span class="v">${value ? `<bdi>${esc(value)}</bdi>` : '&nbsp;'}</span></div>`

const UI = {
  ar: { bar: 'الاستمارة الرسمية', print: 'طباعة / حفظ PDF', file: 'ملف الانخراط', admin: 'السجل في لوحة التحكم', hint: 'للحفظ: اختر «حفظ بصيغة PDF» والحجم A4. على آيفون: مشاركة ← حفظ في الملفات.', inApp: 'لحفظ PDF افتح هذه الصفحة في Chrome أو Safari (القائمة ⋮ ← فتح في المتصفح).' },
  fr: { bar: 'Formulaire officiel', print: 'Imprimer / PDF', file: 'Dossier d’adhésion', admin: 'Fiche dans l’administration', hint: 'Pour enregistrer : choisissez « Enregistrer au format PDF », format A4. Sur iPhone : Partager → Enregistrer dans Fichiers.', inApp: 'Pour enregistrer en PDF, ouvrez cette page dans Chrome ou Safari (menu ⋮ → Ouvrir dans le navigateur).' },
}

export function renderOfficialForm(v: MemberDoc, { memberUrl, lang = 'ar' }: { memberUrl: string; lang?: 'ar' | 'fr' }) {
  const ui = UI[lang]
  const raw = v.nationalId
  const nationalId = typeof raw === 'string' && isEncrypted(raw) ? decrypt(raw) ?? '' : (raw as string) || ''
  const photo = v.photo && typeof v.photo === 'object' ? (v.photo as Exclude<FileDoc, number | null | undefined>).url : null
  const name = [v.firstName, v.familyName].filter(Boolean).join(' ') || String(v.fullName ?? '')
  // No account: the blank form offered to visitors (public/forms/ajf-casa-adhesion.pdf is this page printed).
  // A member's own download is that same PDF with the answers added on top: lib/membershipPdf.ts.
  const ref = v.id ? `AJF-${String(v.id).padStart(5, '0')}` : ''
  const prior = v.priorMembership === 'yes' ? [v.priorMembershipWhen, v.priorMembershipName].filter(Boolean).join(' — ') : ''
  const signedOn = numericDate(v.membershipSubmittedAt ?? v.formConsentAt)

  return `<!doctype html><html lang="ar-MA" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(`استمارة العضوية ${ref} ${name}`)}</title>
<style>
@font-face{font-family:Plex;font-weight:400;font-display:swap;src:url(/fonts/form/plex-arabic-arabic-400.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:Plex;font-weight:700;font-display:swap;src:url(/fonts/form/plex-arabic-arabic-700.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:Plex;font-weight:400;font-display:swap;src:url(/fonts/form/plex-arabic-latin-400.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:Plex;font-weight:700;font-display:swap;src:url(/fonts/form/plex-arabic-latin-700.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
:root{--g:#1B6B3D;--gd:#0F3D23;--ink:#14231A;--m:#55655B;--line:#C9BFAE;--soft:#F4EFE5;--pen:#0B2C6F}
*{box-sizing:border-box}html,body{margin:0}
body{background:#EDF3EF;color:var(--ink);font:400 10.4pt/1.45 Plex,'IBM Plex Sans Arabic',Tahoma,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;background:#E4F3E9;color:#17301F;border-bottom:1px solid #C6DFCF;font-size:11pt}
.bar strong{margin-inline-end:auto}.bar small{opacity:.75;flex-basis:100%;font-size:9pt}
.bar a,.bar button{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 14px;border-radius:9px;border:1px solid #B9D3C4;background:#fff;color:#17301F;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
.bar .go{background:var(--g);border-color:var(--g);color:#fff}.bar .inapp{opacity:1;padding:8px 12px;border-radius:10px;background:#A04009;color:#fff;font-weight:700}.bar .inapp[hidden]{display:none}
.stage{padding:20px 8px 40px}
.sheet{position:relative;width:210mm;min-height:297mm;margin:0 auto;background:#fff;padding:11mm 13mm 9mm;box-shadow:0 10px 40px #0002;display:flex;flex-direction:column}
.sheet::before{content:'';position:absolute;inset:6mm;border:1.2pt solid var(--g);border-radius:3mm;pointer-events:none}
.sheet::after{content:'';position:absolute;inset:7.2mm;border:.4pt solid var(--line);border-radius:2.4mm;pointer-events:none}
.hd{display:grid;grid-template-columns:1fr auto 30mm;gap:5mm;align-items:center;padding:1mm 2mm 3mm;border-bottom:1.4pt solid var(--g)}
.org{display:flex;gap:3mm;align-items:center}.org img{width:16mm;height:16mm;object-fit:contain}
.org b{display:block;font-size:12.5pt;color:var(--gd)}.org span{display:block;font-size:8pt;letter-spacing:.06em;color:var(--m)}
.ttl{text-align:center}.ttl h1{margin:0;font-size:19pt;line-height:1.2;color:var(--gd)}
.ttl p{margin:1.2mm 0 0;display:inline-block;padding:.4mm 4mm;border-radius:99px;background:var(--soft);font-weight:700;font-size:9pt;color:var(--g)}
.photo{width:30mm;height:37mm;border:1pt dashed var(--m);border-radius:2mm;display:grid;place-items:center;overflow:hidden;background:#FBF9F4;color:var(--m);font-size:9pt;font-weight:700}
.photo img{width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.ref{display:flex;justify-content:space-between;gap:4mm;margin:2.5mm 2mm 0;font-size:8.4pt;color:var(--m)}.ref b{color:var(--ink);font-weight:700}
section{margin:2.2mm 2mm 0}
h2{display:flex;align-items:center;gap:2.5mm;margin:0 0 1.4mm;font-size:10.6pt;color:var(--gd)}
h2 em{font-style:normal;display:grid;place-items:center;width:5.4mm;height:5.4mm;border-radius:50%;background:var(--g);color:#fff;font-size:8.4pt}
h2::after{content:'';flex:1;border-bottom:.6pt solid var(--line)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:1.2mm 7mm}.span{grid-column:1/-1}
.f{display:flex;align-items:baseline;gap:2mm;min-height:6.5mm;border-bottom:.7pt dotted #9C9282;padding-bottom:.6mm}
.k{flex:none;color:var(--m);font-weight:700;font-size:9.4pt}.k::after{content:' :'}
.v{flex:1;min-width:0;font-weight:700;color:var(--pen);font-size:10.6pt;overflow-wrap:anywhere}
.q{display:flex;flex-wrap:wrap;align-items:center;gap:1.5mm 5mm;min-height:6.4mm}.q>.k{margin-inline-end:2mm}
.opts{display:grid;gap:1.2mm 3mm}.c3{grid-template-columns:repeat(3,1fr)}.c4{grid-template-columns:repeat(4,1fr)}.c5{grid-template-columns:repeat(5,1fr)}
.opt{display:inline-flex;align-items:center;gap:1.8mm;font-size:9.6pt;white-space:nowrap}.opt.on{font-weight:700;color:var(--pen)}
.cb{flex:none;display:grid;place-items:center;width:4.2mm;height:4.2mm;border:.9pt solid var(--ink);border-radius:.8mm;background:#fff;color:var(--pen)}
.cb svg{width:3.6mm;height:3.6mm}.opt.on .cb{border-color:var(--pen);background:#EEF2FB}
.docs{display:flex;flex-wrap:wrap;gap:1.6mm 7mm}
.consent{display:flex;gap:2.5mm;align-items:flex-start;margin:3mm 2mm 0;padding:2mm 3mm;border-radius:2mm;background:var(--soft);font-weight:700;font-size:9.8pt}
.consent small{display:block;font-weight:400;color:var(--m);font-size:7.8pt}
.when{display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin:2.5mm 2mm 0}
.sigs{display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin:2.5mm 2mm 0}
.sigs div{height:19mm;border:.7pt solid var(--line);border-radius:2mm;padding:1.6mm 3mm;font-weight:700;font-size:9.2pt;color:var(--m)}
.ft{margin:auto 2mm 0;padding-top:2.5mm;border-top:.6pt solid var(--line);display:flex;justify-content:space-between;gap:4mm;font-size:7.6pt;color:var(--m)}
.ft b{color:var(--gd);font-size:8.6pt}
@media screen and (max-width:830px){.stage{padding:8px 0 30px;overflow-x:auto}}
${VIEWER_CSS}
@media print{body{background:#fff}.bar{display:none!important}.stage{padding:0;display:flex;justify-content:center}.sheet{box-shadow:none;margin:0;min-height:296mm;break-inside:avoid}@page{size:A4;margin:0}}
</style></head><body>
<div class="bar"><strong>${esc(ui.bar)} · ${esc(name)}</strong>
<button type="button" class="go" onclick="ajfPrint()">${faSvg('print')} ${esc(ui.print)}</button><a href="${esc(memberUrl)}" data-nav>${esc(ui.file)}</a><a href="/admin/collections/volunteers/${esc(v.id)}" data-nav>${esc(ui.admin)}</a>
<small>${esc(ui.hint)}</small><small class="inapp" data-inapp hidden>${esc(ui.inApp)}</small></div>
<div class="stage"><main class="sheet">
<header class="hd">
  <div class="org"><img src="/brand/mark.png" alt=""><div><b>جمعية شباب المستقبل</b><span>ASSOCIATION JEUNESSE DE FUTUR</span></div></div>
  <div class="ttl"><h1>استمارة العضوية</h1><p>الموسم ${esc(CONSENT_VERSION)}</p></div>
  <div class="photo">${photo ? `<img src="${esc(photo)}" alt="الصورة">` : 'الصـورة'}</div>
</header>
<div class="ref"><span>رقم الملف: <b dir="ltr">${esc(ref) || '…………'}</b></span><span>تاريخ الإيداع: <b dir="ltr">${esc(signedOn) || (ref ? '—' : '…………')}</b></span></div>

<section><h2><em>1</em>المعلومات الشخصية</h2><div class="grid">
${field('الإسم العائلي', v.familyName)}${field('الإسم الشخصي', v.firstName)}
${field('المستوى الدراسي', label(educationLevelOptions, v.educationLevel))}${field('التخصص الدراسي', v.specialization)}
${field('المهنة', v.profession)}${field('رقم البطاقة الوطنية', nationalId)}
${field('العنوان', v.address, 'span')}${field('العنوان الإلكتروني', v.email, 'span')}
</div></section>

<section><h2><em>2</em>الحالة العائلية والانخراط السابق</h2>
<div class="q"><span class="k">الحالة العائلية</span>${options(maritalStatusOptions, v.maritalStatus)}</div>
<div class="q"><span class="k">هل سبق لك الإنخراط في جمعية ما؟</span>${options(yesNoOptions, v.priorMembership)}</div>
${field('إذا كان نعم، متى؟ ما إسم الجمعية؟', prior)}
</section>

<section><h2><em>3</em>اللغات التي تتحدث بها</h2><div class="opts c5">${options(languageOptions, v.languages)}</div></section>

<section><h2><em>4</em>المهارات التي تتقنها</h2><div class="opts c4">${options(skillOptions, v.skills)}</div>
<div style="margin-top:1.6mm">${field('مهارات أخرى', v.otherSkills)}</div></section>

<section><h2><em>5</em>اللجان التي ترى نفسك فيها داخل الجمعية</h2><div class="opts c3">${options(committeeOptions, v.committees)}</div></section>

<section><h2><em>6</em>الوثائق المرفقة</h2><div class="docs">
${box(Boolean(v.fileIdCopy), 'نسخة من بطاقة التعريف الوطنية')}${box(Boolean(v.filePhotos), 'صورتان شمسيتان حديثتان')}${box(Boolean(v.feePaidYear), `واجب الإنخراط السنوي (${ANNUAL_FEE_MAD} درهم)${v.feePaidYear ? ` — ${v.feePaidYear}` : ''}`)}
</div></section>

<div class="consent"><i class="cb">${v.formConsent ? TICK : ''}</i><div>${esc(CONSENT_TEXT.ar)}.${v.formConsent && v.formConsentAt ? `<small>وافق إلكترونياً بتاريخ <span dir="ltr">${esc(numericDate(v.formConsentAt))}</span></small>` : ''}</div></div>

<div class="when">${field('في', '')}${field('بتاريخ', signedOn)}</div>
<div class="sigs"><div>إمضاء العضو المنخرط :</div><div>إمضاء رئيس الجمعية :</div></div>

<footer class="ft"><span><b>جمعية شباب المستقبل</b> · ASSOCIATION JEUNESSE DE FUTUR · AJF CASA</span><span>وثيقة داخلية — معطيات شخصية محمية (القانون 09-08)${ref ? ` · <span dir="ltr">${esc(ref)}</span>` : ''}</span></footer>
</main></div>
<script>
(function(){var s=document.querySelector('.sheet');function fit(){var w=document.documentElement.clientWidth-16,full=794;s.style.zoom=w<full?String(w/full):''}
if(window.matchMedia('screen').matches){fit();addEventListener('resize',fit)}
// Print: always one A4 page. Very long answers shrink the whole sheet slightly instead of spilling onto a second page.
function page(){s.style.zoom='';var max=296*96/25.4,h=s.scrollHeight;if(h>max+1)s.style.zoom=String(max/h)}
window.__fitPrint=page;addEventListener('beforeprint',page);addEventListener('afterprint',fit);
})();
</script>
<script>${PRINT_SCRIPT}</script>
<script>${viewerScript(lang)}</script>
</body></html>`
}
