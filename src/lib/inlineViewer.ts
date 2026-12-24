/**
 * The in-page full-screen viewer for the server-rendered HTML pages (member file, official form):
 * links marked `data-view="image|pdf|page"` open on top of the page instead of a new tab, and the
 * phone/browser back button closes the viewer first. Same behaviour as components/FileViewer.tsx.
 * When one of these pages is itself shown inside a viewer, links marked `data-nav` (which would
 * navigate away inside the frame) are hidden.
 */
type Lang = 'ar' | 'fr'

const T = {
  ar: { close: 'إغلاق', download: 'تحميل', print: 'طباعة / PDF', loading: 'جارٍ الفتح…', zoom: 'تكبير', noPdf: 'هذا الجهاز لا يعرض ملفات PDF داخل الصفحة. حمّل الملف لفتحه؛ ستبقى في نفس الصفحة.', failed: 'تعذر فتح الملف.' },
  fr: { close: 'Fermer', download: 'Télécharger', print: 'Imprimer / PDF', loading: 'Ouverture…', zoom: 'Agrandir', noPdf: 'Cet appareil n’affiche pas les PDF dans la page. Téléchargez le fichier pour l’ouvrir ; vous restez sur la même page.', failed: 'Impossible d’ouvrir ce fichier.' },
}

export const VIEWER_CSS = `
.embedded [data-nav]{display:none!important}
.xv{position:fixed;inset:0;z-index:1000;display:grid;grid-template-rows:auto minmax(0,1fr);background:rgb(10 20 15/.94);color:#fff}
.xv[hidden]{display:none}
.xv-bar{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#0006}
.xv-bar p{flex:1;min-width:0;margin:0;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xv-bar button,.xv-bar a,.xv-msg a{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;padding:6px 12px;border-radius:12px;border:1px solid #fff5;background:#ffffff1a;color:#fff;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
.xv-bar .xv-x{background:#fff;color:#14231A}
.xv-stage{position:relative;display:grid;place-items:center;overflow:auto;min-height:0;padding:8px;touch-action:pinch-zoom}
.xv-stage img{max-width:100%;max-height:100%;object-fit:contain;cursor:zoom-in;transition:transform .15s}
.xv-stage img.z{max-width:none;max-height:none;width:200%;cursor:zoom-out}
.xv-stage iframe{width:100%;height:100%;border:0;background:#fff}
.xv-stage.page{padding:0}
.xv-msg{max-width:400px;padding:22px;border-radius:16px;background:#fff;color:#14231A;text-align:center;line-height:1.6}
.xv-msg a{margin-top:10px;background:#1B6B3D;border-color:#1B6B3D}
@media(max-width:560px){.xv-bar .xv-l{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}
@media print{.xv{display:none!important}}
`

export function viewerScript(lang: Lang) {
  const t = JSON.stringify(T[lang])
  return `(function(){var T=${t};
try{if(window.self!==window.top)document.documentElement.classList.add('embedded')}catch(e){}
var box,stage,title,dl,pr,frame,pushed=false,last=null;
function el(h){var d=document.createElement('div');d.innerHTML=h;return d.firstChild}
function build(){box=el('<div class="xv" role="dialog" aria-modal="true" hidden><div class="xv-bar"><button type="button" class="xv-x" aria-label="'+T.close+'">✕<span class="xv-l">'+T.close+'</span></button><p></p><button type="button" data-pr hidden>⎙<span class="xv-l">'+T.print+'</span></button><a data-dl download hidden>⤓<span class="xv-l">'+T.download+'</span></a></div><div class="xv-stage"></div></div>');
document.body.appendChild(box);stage=box.querySelector('.xv-stage');title=box.querySelector('p');dl=box.querySelector('[data-dl]');pr=box.querySelector('[data-pr]');
box.querySelector('.xv-x').onclick=close;pr.onclick=function(){try{var w=frame&&frame.contentWindow;if(w){w.ajfPrint?w.ajfPrint():w.print()}}catch(e){}};
stage.onclick=function(e){if(e.target===stage&&!frame)close()};
box.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();close()}});}
function open(url,kind,name,file){if(!box)build();last=document.activeElement;frame=null;stage.className='xv-stage'+(kind==='page'?' page':'');stage.innerHTML='';title.textContent=name||'';
dl.hidden=!file;if(file){dl.href=url;dl.setAttribute('download',file)}pr.hidden=kind!=='page';
if(kind==='image'){var img=new Image();img.alt=name||'';img.src=url;img.title=T.zoom;img.onclick=function(){img.classList.toggle('z')};img.onerror=function(){stage.innerHTML='<div class="xv-msg">'+T.failed+'</div>'};stage.appendChild(img)}
else if(kind==='pdf'&&navigator.pdfViewerEnabled!==true){var m=el('<div class="xv-msg"><p></p><a download>⤓ '+T.download+'</a></div>');m.querySelector('p').textContent=T.noPdf;var a=m.querySelector('a');a.href=url;a.setAttribute('download',file||'');stage.appendChild(m)}
else{frame=document.createElement('iframe');frame.src=url;frame.title=name||'';stage.appendChild(frame)}
box.hidden=false;document.documentElement.style.overflow='hidden';box.querySelector('.xv-x').focus();
if(!pushed){history.pushState(Object.assign({},history.state||{},{ajfViewer:Date.now()}),'');pushed=true}}
function finish(){pushed=false;if(!box)return;box.hidden=true;stage.innerHTML='';frame=null;document.documentElement.style.overflow='';if(last&&last.focus)last.focus()}
function close(){if(pushed&&history.state&&history.state.ajfViewer)history.back();else finish()}
addEventListener('popstate',function(){if(pushed)finish()});
document.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var a=e.target.closest&&e.target.closest('a[data-view]');if(!a)return;e.preventDefault();open(a.getAttribute('href'),a.getAttribute('data-view'),a.getAttribute('data-name')||a.textContent.trim(),a.getAttribute('data-file'))});
})()`
}
