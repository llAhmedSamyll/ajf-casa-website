# Update — official form replica + dashboard redesign

This zip holds **changed and new files only**. Copy them over the repo at the same paths.
No new packages, no database migration, no import-map change. Just build and deploy.

## 1. Official membership form, as a digital replica

The paper form (استمارة العضوية 2025-2026) is now rebuilt as a clean web page with the same
sections, fields, options, photo frame, check boxes, place/date line and two signature boxes, in
the same order as the paper. It's filled with the volunteer's answers and prints on **exactly one
A4 page**. The PDF comes from the browser's "Save as PDF". The blank PDF itself is not used and
is not stored in the repo.

- **URL:** `/member/<record id or member-card token>/form`. Add `?print=1` to open the print /
  save-as-PDF dialog straight away.
- **Who can open it:** only admins and volunteer managers, the same rule as the member file.
  Visitors who aren't signed in go to the admin sign-in and come back. Editors get 403. A forged
  token gets 404. Every opening is written to the audit log ("official form (replica)"). The page
  is `no-store` and `noindex`.
- **On the sheet:**
  - the photo
  - surname, first name, education level, field of study, profession, CIN number, address, e-mail
  - marital status and prior membership (yes/no), with "when / which association"
  - languages, skills plus "other skills", and committees: all 37 official options as check boxes, with the chosen ones ticked
  - attached documents: CIN copy, two photos, annual fee. These are ticked from the "paper file" boxes the team ticks in the record.
  - consent, ticked with the date it was accepted online
  - date: the date the form was submitted
  - "في" (place) and both signatures are left empty, to be filled by hand.
- **Fee:** the sheet shows **100 MAD**. The old paper still says 50 MAD.
- **Very long answers:** when printing, the whole sheet shrinks a little so it never spills
  onto a second page.
- **Font:** IBM Plex Sans Arabic, served from `public/fonts/form/` (SIL Open Font License,
  `OFL.txt` included). It's the same font the site already uses.

### Where managers find it
- **Volunteer record sidebar:** "Official form" (view), "Download form PDF", and "Full file (photos and documents)".
- **Membership queue** (`/admin/membership`): "Official form" and "PDF ⤓" on every card.
- **Dashboard:** "Latest membership requests" has "▤ Form" and "PDF ⤓" next to each name.
- **Member file page:** the toolbar has an "Official form" button.

### Scanning is unchanged
Scanning a member card QR still opens the **member file** (photos, identity documents, membership
state, approve / return). The official form is one click away from there.

## 2. Dashboard redesign (not delivered earlier)
- `Dashboard.tsx`, `QuickScan.tsx` and `admin.css`:
  - stronger colour hierarchy, larger labels and clear section cards
  - pending items highlighted, with the scanner prominent
  - sections shown by role
- `admin.css` also includes the small styles for the form chips in the dashboard queue.

## Files
- **New:**
  - `src/lib/officialForm.html.ts`
  - `src/lib/memberAccess.ts`
  - `src/app/member/[token]/form/route.ts`
  - `public/fonts/form/*` (4 woff2 files + OFL.txt)
  - this note
- **Changed:**
  - `src/app/member/[token]/route.ts` (uses the shared access check)
  - `src/lib/memberFile.ts` (toolbar link to the form)
  - `src/components/admin/MemberFileLinks.tsx`
  - `src/components/admin/MembershipView.tsx`
  - `src/components/admin/Dashboard.tsx`
  - `src/components/admin/QuickScan.tsx`
  - `src/app/(payload)/admin.css`

## Checked locally
- typecheck clean, production build OK
- form replica: 19/19 checks (access rules, all options present, photo, font, one A4 page, phone width, admin buttons)
- stress test with very long answers: still one page
- member file buttons: 6/6
- QR scanner: 6/6, and the scan still opens the member file
- end-to-end suite: 70/70
