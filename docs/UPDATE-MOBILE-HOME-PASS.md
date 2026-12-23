# Update — mobile fixes, homepage order and alignment, event pass

This zip holds **changed files only** (10 code files and this note). There are no new packages, no
database migration and no admin import-map change.

## 1. Mobile (phones first)

### Menu drawer
- **Before:** the drawer was cut off. It sat inside the sticky header, and the header's blur effect (`backdrop-filter`) made "position: fixed" act relative to the header, so the drawer was only as tall as the header.
- **Now:** the drawer is rendered at the end of the page and takes the full height.
  - Its header shows the logo, name and a close button.
  - Links are at least 48 px tall; the account, volunteer and donate buttons are at the bottom.
  - The page underneath can't scroll while it's open.
  - It closes with Escape, the close button, the backdrop, or any link.

### Header at 360–420 px
- The theme toggle and account icon move into the drawer, so the menu button is never pushed off screen.
- The logo link is at least 44 px tall.

### Hero
- Smaller title and text sizes on phones.
- The volunteer and donate buttons sit side by side, with "projects" full width below them; all three are 48 px tall.

### "10 years" counter
- Now a compact pill in line with the text, instead of a two-thirds-width card.

### Carousel controls
- Phones show pause, previous, a "3 / 9" counter and next, so the row fits at 320 px whatever the number of photos.
- The row sits above the cards that overlap the bottom of the hero.

### Small text
- The month label on date badges went from 12.5 px to 12.8 px.

## 2. Homepage

### Order
1. hero
2. 3 path cards
3. **video ("شاهد قافلتنا")**
4. domains
5. **impact numbers**
6. **volunteer opportunities**
7. projects
8. **about / our journey**
9. news
10. social
11. partners
12. FAQ

### Video section
- It's section 2, before the domains. It's **not** the hero background.
- Heading: «شاهد أثرنا / شاهد قافلتنا» in Arabic, «Notre impact en vidéo / Regardez notre caravane» in French.
- Below the heading is a full-width player with the poster. Nothing downloads until play is pressed. Then the video plays with native controls and sound (MP4 or YouTube, from the CMS URL).
- The CMS title, text and project link sit under the player.

### About section
- It now starts as its own section: centred heading («من نحن / مسارنا») and lead, the timeline centred under it, then a «تعرّف على الجمعية» button.

### Alignment
- Every homepage section heading is centred.
- "See all" is a centred button under each section's content.
- Card rows are centred, so a last card on its own never hangs to one side (domains, opportunities, projects, news, partners, social).
- Counter cards are centred, 2 × 2 on phones.
- The FAQ is centred on desktop.

## 3. Event page: accepted volunteer's pass

### New endpoint
- `GET /api/applications/my-pass?opportunity=<id>`
- It returns only the signed-in volunteer's own application, and is never cached.
- It returns the attendance QR (SVG) only when the application is accepted and inside the check-in window: 12 h before the start until 3 h after the end. That's the same rule as the account page and the scanner.

### What the volunteer sees on the event page (the page itself stays cached)
- **Accepted:** a green card, "تم قبولك في هذا النشاط", plus:
  - **on the event day:** the large attendance QR code with the reference, ready for the manager's scanner;
  - **before that:** "your code will appear here on … from …". The card fetches the QR by itself when that time comes, even if the page stays open.
  - **after the scan:** "attendance recorded", plus the certificate button once it exists.
- **Pending, waiting list, not accepted, or withdrawn:** a clear status card. The application form isn't shown again.
- **On phones:** this card moves above the event description.

## Files
- `src/endpoints/volunteer.ts`
- `src/payload.config.ts`
- `src/site/components/account.tsx`
- `src/site/accountDictionary.ts`
- `src/site/components/client.tsx`
- `src/site/components/Shell.tsx`
- `src/site/components/HeroCarousel.tsx`
- `src/site/dictionary.ts`
- `src/app/(site)/[lang]/page.tsx`
- `src/app/(site)/site.css`

## Checked locally
- typecheck clean, production build OK
- mobile audit: **470/470**
  - 10 pages × Arabic/French × 360, 375, 390, 412 and 430 px
  - covers: no sideways scroll, tap targets, text size, drawer behaviour, hero layout
- event pass: 18/18 (every status, phone and desktop, Arabic/French)
- end-to-end: 70/70
- flows: 18/18
- interactions: 20/20
- QR scanner: 6/6
- member file: 6/6
- official form: 19/19
