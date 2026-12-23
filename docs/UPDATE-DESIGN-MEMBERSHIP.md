# Update — design, membership approval, member card (after Phase 4)

Applies on top of the deployed Phase 4. No new packages. Five database migrations run automatically
with `build:deploy`:

| Migration | What it adds |
|---|---|
| `20261223_160113_design_hero_carousel` | Site settings → homepage carousel images |
| `20261223_160539_mission_domain_timezone` | Mission domain; mission dates entered in Moroccan time |
| `20261223_161353_membership_file_video` | Second photo, paper-file checkboxes, homepage video; FAQ fee text → 100 MAD |
| `20261223_162703_form_lock_dropdowns` | Form lock / edit requests; education level becomes a list (old text mapped) |
| `20261223_163121_membership_review` | Membership states, identity document type and CIN back side, decision fields |

## 1. Apply and check on Vercel

1. Unzip over the repository, push. Nothing to add in Vercel (no new variables).
2. `/ar` — the hero rotates photos; hovering pauses; dots, arrows and pause button work.
3. Admin → **Site settings → General**: add 3–6 landscape photos under *Images du bandeau*
   (if empty, the latest project covers are used). Fill *Vidéo de la page d’accueil* (see §4).
4. Admin → each **open mission**: set *Domaine*, check start/end times (now entered and shown in
   Moroccan time — missions entered from a browser in another time zone may show shifted times:
   re-type them once).
5. Admin → **Volunteer settings**: decide *Collect national ID* (see §3, CNDP).
6. Run the membership test: register → form → submit → `/admin/membership` → approve → the volunteer
   sees the member card QR → scan it with a phone signed in to the admin → member file opens.

## 2. What changed for visitors

- **Homepage**: full-width photo carousel (cross-fade, slow zoom, 6.5 s; pauses on hover, touch,
  keyboard focus and hidden tab; dots, arrows, pause/play; no auto-rotation and no zoom with
  “reduce motion”). Video section with poster + play button: nothing loads until play.
- **Project / news / mission pages**: one header design — the cover at its own shape beside the
  title on a band made from the same photo (no more bad crops of tall phone photos), facts bar
  (date, place, status, share), description, photo gallery with full-screen viewer (swipe, keys),
  “join us” card with the next mission, related items.
- **Mission cards and page**: domain and place chips, date range and time range on separate lines
  (`من 09:00 إلى 13:00`, Moroccan time), hours, and a places bar: accepted / needed, %, places left.
- **Images**: every crop follows the focal point set in the media library (Media → photo →
  *Edit image* → focal point). Tall photos default to the upper part (faces).
- All inner pages share the dark header band; site 404 for unknown addresses; scroll “shaking”
  near the top fixed (header no longer changes height; hysteresis on the scrolled state).

## 3. Membership (الانخراط) — new flow

1. Register → the membership form opens immediately. Required: all form data, **photo 1**,
   and — when *Collect national ID* is on — **identity proof**: CIN (front + back) or passport
   (photo page) and the CIN number. Photo 2 is optional online (the paper file needs 2 photos).
2. *Envoyer le formulaire* → state **pending** (`في انتظار الموافقة`). The form is now read-only.
   E-mails go to the team and the volunteer (if Resend is configured).
3. The volunteer pays **100 MAD** at the centre. A manager opens **Admin → Demandes d’adhésion**
   (`/admin/membership`, separate from mission applications): full file, photo download,
   **Valider** (records the fee year) or **Renvoyer pour correction** (with a message the volunteer sees).
4. Only **members** can apply to missions (enforced by the server, explained on mission pages).
5. Approved members get a large green **member card QR** in their account. Scanning it (phone camera
   or the admin scanner) opens `/member/…` — the complete file with identity documents — **only for a
   signed-in administrator or volunteer manager**; anyone else is sent to the admin sign-in. Every
   opening is in the audit log. The mission **attendance QR** stays separate (in *Mes candidatures*,
   orange dashed frame); the admin scanner recognises both.
6. Form changes after submission: the volunteer clicks **Demander une modification** (with a reason) →
   the team sets *État du formulaire* = *Une modification autorisée* on the volunteer → the volunteer
   saves once → it locks again. Requests, approvals and uses are audited; the admin home shows the count.
7. The member file page prints on A4 (*Imprimer / PDF*) with signature boxes — usable until the
   official PDF template is filled automatically (phase 5).

**CNDP (law 09-08).** Identity documents are sensitive. *Collect national ID* stays **off** until the
association’s CNDP declaration is confirmed: while off, ID uploads are refused and the form says the
ID is shown at the centre. Turning it on requires `FIELD_ENCRYPTION_KEY`. Volunteer managers now see
CIN numbers and ID copies (needed for review); each view of the number and each member file opening
is logged.

**Existing accounts** stay *applicant* after the migration: they must press *Envoyer* (or the team
approves them directly from the volunteer record). Education levels typed as free text were mapped to
the new list; unknown values were cleared and those profiles marked incomplete.

## 4. Homepage video (caravan edition 10)

Admin → Site settings → General → *Vidéo de la page d’accueil*: tick *Afficher*, title, short text,
link, poster image (or leave empty to use the project cover / YouTube thumbnail), duration, linked project.

- **YouTube** (recommended): paste the normal link. Played from `youtube-nocookie.com` after the click.
- **MP4 file**: video files are not uploaded through the admin (Vercel limits requests to ~4.5 MB).
  Upload it in Supabase → Storage → the **public** bucket (folder `videos/`), copy its public URL and
  paste it. Prefer H.264 MP4, 720p, under ~50 MB.

## 5. Admin home

**Scanner first.** For volunteer managers and admins the top of the admin home is a large *Scanner*
button: one tap opens the camera full-screen (phone back camera). A member card opens the member’s
full file at once; a mission attendance code records the presence directly (no need to pick the
mission); a typed application reference works too. The member file has *Scanner le suivant* to go
straight back to the camera. Allow the camera for the site the first time.

Then a task-oriented dashboard: *À traiter* (membership approvals, edit requests, applications,
today’s missions, unpublished content), figures, quick actions, latest membership requests /
applications / upcoming missions, all admin areas grouped by task, recent activity (audit log, admin
only). Blocks follow the role: editor = content + images; volunteer manager = volunteers, memberships,
missions; administrator = everything.

## 6. Still to do

- Phase 5: fill the official PDF template from the profile; fee receipts.
- Real photos for the carousel and the video link (content work in the admin).
