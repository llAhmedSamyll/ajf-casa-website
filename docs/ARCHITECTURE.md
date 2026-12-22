# AJF CASA — Architecture

Decision (Claude + ChatGPT research, 2026-12-22): Next.js + Payload CMS 3 + PostgreSQL.
No custom admin from scratch. One project for site + admin, content localized per field (AR/FR).

## Stack
- Frontend: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui
- CMS: Payload CMS 3 (not 4 beta), PostgreSQL
- Images: VPS storage + backups first; Cloudinary/S3 only if volume proves it
- Forms: React Hook Form + Zod, server-side validation, Cloudflare Turnstile, honeypot, rate limiting
- Email: Resend (or association SMTP), notifications to association inbox
- SEO: Next.js Metadata API, hreflang ar-MA/fr-MA/x-default, sitemap both languages, Schema NGO/Article/Event/BreadcrumbList, Open Graph
- Hosting: European VPS with Docker + Cloudflare, daily off-server backups, HTTPS
- Repo: GitHub private llAhmedSamyll/ajf-casa-website

## Routes
/ar, /fr with localized slugs (/ar/about, /fr/a-propos, /ar/projects, /fr/projets).
Language switcher goes to the same page in the other language, never home.
Untranslated content is hidden in that language or clearly marked, never mixed.

## Design
Identity from the association logo (green/red/blue/orange on white), calmed for institutional use.
Arabic font IBM Plex Sans Arabic or Cairo, no letter-spacing; French Inter or Manrope.
Real activity photos only, with written consent, especially children/beneficiaries.
Mobile-first. Performance targets: LCP < 2.5s, INP < 200ms, CLS < 0.1, Lighthouse 90+.
ISR/static pages, AVIF/WebP, YouTube loads only on click, lazy gallery, pagination.

## Pages
Home (hero, impact counters with last-updated date, projects, volunteer CTA, news),
About (history, objectives, board names+roles only), Intervention areas, Projects/campaigns
(story: problem, action, result, photos, timeline, before/after when appropriate),
Gallery, Donate (authorized campaign only, see SECURITY.md), Volunteer/membership,
Sponsors (companies, tiers, benefits, request form, AR/FR sponsorship PDF),
Partners (only partner so far: Ministère délégué Chargé de la Jeunesse,
Casablanca-Settat / Ben M'sick Moulay Rachid — confirm logo permission),
Transparency (legal receipt, board, annual/financial reports), News, Contact.
Extras: WhatsApp CTA, social sharing, newsletter with consent, internal search both languages,
volunteer stories.

## Admin UX (non-technical editor)
Hide technical fields (slugs, JSON, SEO metadata) behind guidance/defaults.
Clear Add Project / Add News buttons, multi-image upload, AR+FR editor side by side,
preview before publish, scheduling, archiving, roles/permissions, audit log.
Editor training video + maintenance agreement at handover.
Domain/hosting/email owned by the association, not the developer.
