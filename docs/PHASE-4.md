# Phase 4 — Volunteer platform

Built on Phase 3 (commit `1224f39`). This zip also contains the media upload hotfix
(`docs/HOTFIX-UPLOAD.md`); if the hotfix zip was already applied, the same files are simply overwritten.

## 1. Apply

1. Unzip over the repository root (paths are relative to it). No file is deleted.
2. `npm install` (new package: `jsqr`, the in-browser QR reader).
3. Add the new Vercel variables (all environments that use the production database):

   | Variable | Value | Required |
   |---|---|---|
   | `FIELD_ENCRYPTION_KEY` | `openssl rand -base64 32` — **save a copy outside Vercel**; never change it once CIN numbers are stored | yes, before CIN collection is switched on |
   | `CRON_SECRET` | `openssl rand -hex 32` | yes |
   | `RESEND_API_KEY`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | Resend key; sender on a verified domain | needed for new volunteers to confirm their address (mandatory before joining an event); without them nothing is e-mailed and the team confirms addresses by hand |

4. Push. `build:deploy` runs the migration `20261223_152120_phase4_volunteers`
   (new tables: volunteers, applications, volunteer_files, audit_logs, volunteer_settings;
   two new columns on opportunities: `apply_until`, `archived_at`). Nothing existing is changed or dropped.
5. `vercel.json` now declares one Cron: `/api/cron/daily` at 22:30 UTC (23:30 Casablanca).
   Vercel signs it with `CRON_SECRET` automatically.

## 2. Verify on Vercel (in this order)

1. **Media upload first.** Sign in, open `/api/storage-check` — every line `ok`. If it says
   *"Supabase accepted a different signing setup"*, copy the `S3_ENDPOINT` / `S3_REGION` it prints into
   Vercel and redeploy (uploads already work meanwhile through the automatic fallback).
   Then upload one image in Media → 201, and `/api/media?limit=1` shows `totalDocs ≥ 1`.
2. `/ar/account/register` → create a test volunteer with e-mail + phone (`06…` is accepted).
3. Log out, log in **with the phone**, then again **with the e-mail**.
4. `/ar/account/profile` → fill the official-form fields + photo → the account page says *profile complete*.
5. Open a published opportunity → **Apply** → reference `AJF-26-XXXXXX` appears.
6. Admin → *Volunteer applications* → set the status to **Accepted** → the volunteer's account page shows a QR
   (from 12 h before the activity).
7. On a phone, `/admin/scan` (staff sign-in) → choose the activity → scan the volunteer's QR → ✓ present.
   Manual fallback: type the reference.
8. **Close activity & credit hours** on the same screen → certificate link on the volunteer's account
   → `/ar/certificate/<code>` prints on one A4 landscape page.
9. Admin → *Audit log* shows each step. Delete the test volunteer afterwards.

## 3. What was built

**Accounts** — separate `volunteers` auth collection (staff `users` untouched; volunteers can never open `/admin`).
Register with first/family name, e-mail, phone, password ≥ 8, consent (law 09-08) and a hidden honeypot.
Login with phone **or** e-mail; phone numbers are normalised (`0612345678` → `212612345678`).
5 wrong passwords lock the account for 15 min; password reset by e-mail (`/ar/account/forgot`).

**Profile = the official 2025-2026 form**, in the form's order: photo, family name, first name, education level,
specialisation, profession, national ID, address, e-mail, marital status (single/married/divorced/widowed),
prior association membership (yes/no + when + which), languages (Arabic, French, English, Amazigh, Spanish),
13 skills + other, 10 committees, CIN copy, the form's declaration. **Extra admin fields, not on the form:**
phone and birth date (under-18 → guardian consent required). Association tab: member status,
fee year paid (100 MAD since the December update), notes, total hours.

**Applications** — one per volunteer per activity (enforced in the database). States: new → under review →
accepted / waiting list / rejected; the volunteer can withdraw until attendance is recorded.
`applyUntil` on an opportunity closes applications at that date. Review queue in admin
(sorted newest first, coloured status), dashboard shows pending count, upcoming activities, credited hours.

**Attendance = approval.** Accepted volunteers get a signed QR (`AJF1.<id>.<signature>`; forged codes are refused).
Scanning is open from 3 h before the start to 3 h after the end; admins and volunteer managers only.
Hours are **predefined** on the opportunity: at closing (button, or the nightly Cron for ended activities)
every present volunteer is credited the full hours, gets a certificate code and e-mail, totals are recomputed,
and the activity is archived (state *finished*).

**Certificates** — public page `/ar|fr/certificate/<code>`: name, activity, date, hours, QR back to the same
page for verification. Unknown code → 404. No personal data beyond name and activity.

## 4. Security and personal data

- **Permissions:** admin = everything; volunteer manager = volunteers, applications, scanner, photos
  (not CIN copies, not settings); editor = content only, **no volunteer data**; volunteer = own account,
  own applications, published content only. Staff/volunteer sessions are now distinguished everywhere
  (`isStaff`) — a volunteer token can never pass a staff check.
- **CIN encrypted at rest** (AES-256-GCM, `enc:v1:` in the database). Shown in full only to admins, and each
  view is written to the audit log; managers and the volunteer see it masked (`AB••••67`).
- **CIN collection is OFF by default.** Admin → *Volunteer settings* → *Collect national ID* stays off until the
  CNDP position (law 09-08) is confirmed. While off, the CIN number and CIN copy fields are hidden and refused.
  It also stays off automatically if `FIELD_ENCRYPTION_KEY` is missing.
- **Files:** volunteer photos and CIN copies go to the **private** bucket (`volunteer-files`), never public.
  Images are compressed to WebP; PDF copies ≤ 4 MB.
- **Audit log** (read-only, admin only): registration, profile changes (field names only, never values),
  CIN views, application decisions, attendance, closings, settings changes, deletions.
- **Retention** (nightly, editable in Volunteer settings): rejected/withdrawn applications 12 months;
  incomplete accounts with no application 6 months; CIN number + copy of former members 24 months;
  audit log 36 months. A volunteer can delete their own account from the profile page.
- The registration consent links to the CMS page with key **`privacy`** — create/publish it before launch
  (the link is hidden until it exists).
- Staff and volunteers share the `payload-token` cookie name: signing in as a volunteer in the same browser
  signs the staff session out. Test with two browsers or a private window.

## 5. Settings to review after deploy

Admin → **Volunteer settings**: applications open, notification e-mail, collect national ID (leave off),
retention months. Admin → **Users**: give the volunteer coordinator the *Volunteer manager* role.

## 6. Not in this phase

- Phase 5: printable official form PDF from the profile, membership-fee receipts, e-mail domain DNS.
- Fee payment is recorded manually (`feePaidYear`); no online payment.
