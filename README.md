# AJF CASA — Association Jeunesse de Futur website

Bilingual Arabic/French website for جمعية شباب المستقبل (AJF CASA), Casablanca.
Next.js 16 + Payload CMS 3 + PostgreSQL + S3-compatible storage.

Built in phases: 1 foundation, 2 bilingual CMS, 3 public site + admin dashboard (`docs/PHASE-3.md`),
4 volunteer platform: accounts, official-form profile, applications, QR attendance, certificates (`docs/PHASE-4.md`),
then design + membership approval + member card update (`docs/UPDATE-DESIGN-MEMBERSHIP.md`).
Public site: `/ar` (default, RTL) and `/fr` (LTR). Volunteer area: `/ar/account`. Admin: `/admin`, membership queue `/admin/membership`, QR scanner `/admin/scan`.

## Project documents
`docs/BRIEF.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `CLAUDE.md`.
Where they differ from later owner decisions (hosting: Vercel, Neon, R2), the later decision applies.

## Local setup
Needs Node 22 and PostgreSQL.

    npm install
    cp .env.example .env      # fill DATABASE_URL and PAYLOAD_SECRET; leave S3_* empty to use local disk
    npm run migrate
    npm run dev               # http://localhost:3000/admin

## Deploy (Vercel)
1. Neon: create a database in an EU region; copy the **pooled** connection string.
2. Storage (Supabase or R2): two buckets, public and private. Only the public one is public.
   Fill the `S3_*` variables as `.env.example` explains. No bucket CORS is needed: admin uploads
   go through the site (`/api/media-upload`), never from the browser to the bucket.
3. After deploy, sign in as administrator and open `/api/storage-check`: every step must be `ok`.

4. Vercel: add every variable from `.env.example`, then deploy. `vercel.json` runs
   `npm run build:deploy`, which applies database migrations and then builds.
5. **Open `/admin` immediately and create the first account** (it becomes administrator).
   Until it exists, anyone who finds the address could create it.
6. Check `/health` returns `{"ok":true}`.

Use a separate database (a Neon branch) and separate buckets for Vercel *Preview* deployments,
otherwise a preview build migrates the production database.

## Moving to another host
Nothing in the code depends on Vercel; `vercel.json` only sets the build command and region.

1. **Code:** clone the repository on the new host. Build `npm run build:deploy`, start `npm start`.
2. **Variables:** copy every variable from the old host. Update `NEXT_PUBLIC_SERVER_URL`.
   Keep `PAYLOAD_SECRET` unchanged. Back up secrets somewhere safe outside the host.
3. **Database:**

       pg_dump --format=custom --no-owner --no-privileges "$OLD_DATABASE_URL" -f ajf.dump
       pg_restore --no-owner --no-privileges -d "$NEW_DATABASE_URL" ajf.dump

   (Use direct, not pooled, connection strings for dump and restore.)
4. **Files:** not needed if the buckets stay. Otherwise copy both, keeping object names
   (`rclone copy old:public new:public` and the same for private), then update `S3_*`
   and check the private bucket is still not public.
5. **Domain:** lower DNS TTL a day ahead, point records to the new host, confirm HTTPS,
   update the bucket CORS origin.
6. **E-mail** (from phase 5): keep the provider's DNS records (SPF, DKIM, DMARC) when changing
   DNS, move its variables, send a test message.
7. **Verify** `/health`, admin login, one image, one private download; keep the old host a few days.

## Rules
- Never commit secrets, bank details, or personal data from association documents.
- National ID (CIN), its copy and other identity data are collected only after the CNDP position
  (law 09-08) is confirmed; until then keep *Collect national ID* off in Volunteer settings.
- See `docs/PDF-TEMPLATE-REQUIREMENTS.md` for the official form PDF (phase 5).
