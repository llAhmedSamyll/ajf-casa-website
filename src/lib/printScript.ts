/**
 * Inline script for the printable member documents (member file, official form): the browser's own
 * "Print / Save as PDF" is the PDF engine, on computers and phones alike.
 *  - waits for web fonts and images first, so the PDF never falls back to another font or misses the photo;
 *  - runs an optional page-fit function (window.__fitPrint) just before printing;
 *  - ?print=1 opens the dialog by itself once the page is ready (links marked "PDF");
 *  - in an app's own browser (WhatsApp, Instagram, Facebook, Android web views), where printing does
 *    nothing, it reveals the [data-inapp] hint telling the user to open the page in Chrome or Safari.
 */
export const PRINT_SCRIPT = `(function(){
function ready(){var f=document.fonts&&document.fonts.ready?document.fonts.ready.catch(function(){}):Promise.resolve();
var imgs=[].slice.call(document.images).filter(function(i){return!i.complete}).map(function(i){return new Promise(function(r){i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true})})});
return Promise.all([f].concat(imgs))}
window.ajfPrint=function(){ready().then(function(){if(window.__fitPrint)window.__fitPrint();window.print()})};
var inApp=/\\b(FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\\/|Snapchat|TikTok|musical_ly|Messenger)\\b|; wv\\)/i.test(navigator.userAgent);
if(inApp)[].forEach.call(document.querySelectorAll('[data-inapp]'),function(el){el.hidden=false});
if(!inApp&&new URLSearchParams(location.search).get('print')){var go=function(){setTimeout(window.ajfPrint,150)};document.readyState==='complete'?go():addEventListener('load',go)}
})();`
