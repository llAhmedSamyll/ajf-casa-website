# Phase 3: upload fix, public bilingual site, admin dashboard

## Apply
1. Take a Neon branch or backup.
2. Copy the files over the repository (nothing is deleted), run `npm install`, commit everything
   **including `package-lock.json`**, push. The Vercel build runs migration `20261223_135701_phase3_site`.
3. Check the Vercel variables below, then redeploy if you changed any.

## Variables to check (no new variables)
| Variable | Supabase value |
|---|---|
| `S3_ENDPOINT` | `https://<project-ref>.storage.supabase.co/storage/v1/s3` (Storage > Settings > S3 connection) |
| `S3_REGION` | the region shown on that page, e.g. `eu-central-1`. **Not `auto`.** |
| `S3_PUBLIC_URL` | `https://<project-ref>.supabase.co/storage/v1/object/public/<public bucket>`, no trailing slash |
| `NEXT_PUBLIC_SERVER_URL` | the real public address, no trailing slash (used for links, sitemap, sharing) |

In Supabase: the S3 connection must be enabled, the public bucket marked **Public**, the private one not.
Bucket CORS is no longer needed.

## 1. Media upload 403: what changed
Before, the admin sent each photo from the browser straight to Supabase with a presigned URL.
That path depends on bucket CORS (Supabase has no setting for it), the region and the presign rules,
and any of them answers 403. It also left the raw photo, GPS data included, in the public bucket for a moment.

Now: the browser shrinks large photos (WebP, under 3 MB) and sends them to the site itself
(`POST /api/media-upload`, signed-in users only). The server converts to WebP under 1.5 MB, removes
camera/GPS data and writes to the public bucket with its own keys. The presigned-URL endpoint is removed.
Payload's normal admin form, image sizes and delete rules are unchanged.

Tested locally with a 10.8 MB phone photo through the real admin form: stored as one 1.38 MB WebP plus
its 720 px card, rotated correctly, no EXIF/GPS, no original left in the bucket.

**Self-test:** signed in as administrator, open `https://<site>/api/storage-check`. It writes, reads and
deletes a small test file in both buckets, checks visitors can open the public file and cannot open the
private one, and checks the Supabase variable formats. Every step must say `"ok": true`; a failing step
shows the provider's error (no secrets). Others get 403.

## 2. Public site
- `/` opens the language chosen last time, else Arabic. `/ar/...` RTL, `/fr/...` LTR with French
  addresses (`/fr/projets`, `/fr/benevolat`, `/fr/faire-un-don`, …). The language switch keeps the same page.
- Pages: home, about, domains, projects (+ filters + detail), volunteering (+ detail), news (+ detail),
  donate, partners, contact, and any other admin page at `/<lang>/p/<slug>`.
- Sticky header (shrinks on scroll, drawer on mobile/tablet), rich footer, WhatsApp button, light/dark
  (follows the device, remembered), all colour pairs WCAG AA in both themes, reduced-motion respected.
- Only published items appear; publishing, unpublishing or editing settings refreshes the site at once
  (otherwise pages refresh every 2 minutes).
- SEO: per-language titles, canonical + hreflang, Open Graph image, `sitemap.xml`, `robots.txt`, NGO schema.

### Donate page (law 18.18 rule kept)
Bank details, copy buttons, the RIB QR code and the WhatsApp confirmation appear **only** while
Donation settings has "campaign active" with an authorisation number, dedicated account and today
between start and end dates (Casablanca time). Outside that, the page shows in-kind donation,
volunteering and company partnership instead. The page is never cached, so details disappear on the end day.

### Content
- WhatsApp links use **Site settings > Contact > Association phone** (Moroccan 06/07 numbers are converted).
- New in Site settings (now in tabs): domains, timeline, FAQ, "what your donation provides" amounts.
  The migration filled domains, timeline and FAQ in AR and FR from `CONTENT-PACK-AR-FR.md`.
  Donation amounts are left empty: add only real costs.
- Pages have a new sidebar field "Place on the site". The migration marked the only existing page as
  **About**; check it in the admin.
- Photos: hero image (Site settings > General), project covers and gallery photos. Without photos the site
  shows coloured domain panels. Partner logos show only with the permission box ticked.
- Addresses of items come from the automatic slug (e.g. `11-abc123` when the title was Arabic). Editors can
  type a short French slug in the sidebar, e.g. `caravane-ouarzazate-11`.

## 3. Admin
- Dashboard: published projects, open opportunities, and cards for applications, volunteers and hours
  (shown as "—, activated with volunteer accounts" until that phase adds those collections; they then
  count automatically). Quick actions by role, last 7 edits with status.
- Lists show **منشور / غير منشور** (Publié / Non publié) instead of صحيح / كاذب.
- Sidebar grouped: Site content / Images and files / Administration. Arabic font in the admin.

## Check after deploy
1. `/health` → ok. `/api/storage-check` as admin → all ok.
2. Admin > Images > upload a phone photo → saves; bucket holds only `.webp`.
3. `/ar` and `/fr` on a phone and a laptop, both themes; open a project and the volunteering detail.
4. `/ar/donate`: bank block only if a campaign is active and dated today.
5. Unpublish a project → it disappears from the site immediately; republish.

## Not in this phase
Volunteer accounts, applications and their e-mails, official PDF, QR attendance, certificates.
