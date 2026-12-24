# Update: PWA, phone sizing, menu, impact cards, one sign-in

Changed and new files only. No migration, no new packages, no new environment variables.

## Upload
1. Unzip over the repository root (same paths), commit, push. Vercel builds as usual.
2. Nothing is deleted.

## What changed
- **PWA:** manifest, three icons from the logo, service worker, bilingual offline page. Pages are never
  cached (accounts, forms, donation page and admin stay online only); only public static files are.
  Raise `VERSION` in `public/sw.js` when `offline.html` or the logo changes.
- **Phones:** 44px touch targets, text at least 14px, tighter section spacing.
- **Menu:** icons, swipe to close, "Domains" sub-menu built from Site settings > Domains. A domain needs a
  title in that language to be listed; with none, there is no sub-menu. Each opens its section on the domains page.
- **Impact cards:** two per row; an odd last card takes the whole row (home and About).
- **Sign in:** one "تسجيل الدخول / Se connecter" entry (header, drawer, footer) with a volunteer / staff choice.
  The choice only picks the screen; permissions are checked on the server as before.
- **WhatsApp:** safe-area spacing; hidden while scrolling down, over forms, hero buttons, closing band,
  footer and account pages.

## Test after deploy (Arabic and French, on a real phone)
1. Android Chrome: menu > Install app. iPhone Safari: Share > Add to Home Screen.
2. Airplane mode, open a page: the offline page appears. Back online: normal.
3. Menu: open Domains, pick one, check it lands on that section; close by swipe and by the X.
4. Home and About: impact cards in pairs.
5. Sign in > Volunteer, then Sign in > Staff with a team account.
6. Check the WhatsApp button (needs Site settings > contact phone) and every footer link, including social ones.
