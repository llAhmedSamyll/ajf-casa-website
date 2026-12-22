# AJF CASA — Deployment & execution plan

Phases with Claude Code (small steps, Ahmed approves design before full build):
1. Architecture: project skeleton, database, i18n AR RTL/FR LTR, design system, roles.
2. CMS: collections (see DATABASE.md), admin simplification, media.
3. Frontend: home + detail pages both languages, impact counters, transparency.
4. Forms: volunteer/membership, contact, sponsorship request, donation report.
5. SEO & security: metadata, hreflang, sitemap, schema, Turnstile, permissions.
6. Testing & deployment: RTL/LTR, mobile, performance targets, backups, launch.

Hosting: European VPS + Docker + Cloudflare, daily off-server backups.
Domain .ma preferred, owned by the association. Google Business Profile if a public
office exists; same name/address/phone everywhere; Search Console + privacy-respecting
analytics. Local SEO content mentioning Casablanca districts/activities in AR and FR.
Content/translation collection starts early — it is the usual delay.
Publishing cadence agreed with the association; stale news harms trust.
