# Phase 2: bilingual CMS

## Apply
Copy the files over the repository (nothing is deleted), then `npm install`, commit everything
including `package-lock.json`, and push. The Vercel build runs the new migration.
Take a Neon branch or backup first. No new environment variables.

## In the admin (/admin)
Pages, Projects, Volunteer opportunities, News, Partners, Image library, Site settings,
Donation settings (administrators only).

Publishing: save without "published", switch language (AR/FR), fill the other title, then publish.

Roles: **admin** everything; **editor** content (no delete); **volunteer manager** opportunities and images.
Existing accounts keep their role.

## Images
JPEG/PNG/WebP up to 15 MB; stored as WebP under 1.5 MB, camera data (GPS) removed, original deleted.
The original sits in the public bucket for the few seconds before processing, and stays there if an
upload is abandoned half-way.

## Donations
Bank values are typed in the admin only. Never put them in the repo or in environment variables.
The public API cannot read them; the website uses `src/lib/donation.ts`, which returns nothing
outside an authorised, dated campaign (Casablanca time).

## Not in this phase
Public pages (navbar, footer, dark/light), preview, volunteer accounts, applications, QR, PDF, e-mail,
gallery, team list. No content is seeded.

## Check after deploy
Upload one phone photo and confirm the public bucket holds only `.webp` files; publish one news item;
log in as an editor and confirm Donation settings is not visible.
