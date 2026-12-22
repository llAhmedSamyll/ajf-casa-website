# Prompt جاهز لـ Claude Code — موقع جمعية شباب المستقبل (AJF CASA)

انسخ النص اللي تحت والصقه في Claude Code في فولدر مشروع فاضي، وحط معاه ملف اللوجو وصور الأنشطة لما توصلك. ما تبعتلوش ملفات الـ PDF اللي فيها بيانات شخصية.

---

Build a production-quality bilingual (Arabic RTL + French LTR) institutional website for a Moroccan non-profit association.

## The association
- Name AR: جمعية شباب المستقبل
- Name FR: Association Jeunesse de Futur (AJF CASA) — Casablanca, Morocco
- Slogan AR: شباب جمعهم الخير... لإسعاد الغير
- Slogan FR: Des jeunes unis par le bien, pour le bonheur des autres
- Founded 20 March 2016 in Sidi Othmane, Casablanca; ~80 members; president Abdelmounaim SAISSI
- Domains: solidarité et aide sociale, santé, éducation, environnement, actions sociales et humanitaires
- Socials: Facebook @jeunesse.future, Instagram/TikTok/YouTube @ajfcasa
- Brand colors from the logo: green, red, blue, orange on white. Use green as primary, orange/red as accents, blue sparingly. Clean, warm, trustworthy NGO look — not corporate-cold.

## Pages (both languages, language switcher in header, remember choice)
1. Home — hero with slogan, impact numbers (10 years, ~80 members, founded 2016), domains preview, latest projects, latest news, donate + volunteer calls to action
2. About / Qui sommes-nous — history (2016–2026), objectives, vision, board team (names + roles only)
3. Domains of intervention
4. Projects & actions — list + detail pages
5. Gallery — photos/videos with filters by category
6. Donate / Faire un don — bank transfer details block with copy buttons (placeholder values I will fill in), plus a WhatsApp confirmation button
7. Become a volunteer / Devenir bénévole — form: full name, city, phone/WhatsApp, email, education level, profession, languages, skills (multi-select), committee of interest (multi-select), previous volunteering, message, consent checkbox. Validate, store submission, and show a success state. Do NOT ask for national ID number online.
8. Partners
9. News / Actualités — list + article pages
10. Contact — address, map embed placeholder, socials, contact form

## Requirements
- Fully responsive (mobile first), fast, accessible (semantic HTML, alt text, focus states, sufficient contrast)
- Proper RTL for Arabic and LTR for French, including mirrored layout, not just translated text
- SEO: per-language metadata, Open Graph, sitemap, structured data (NGO schema)
- Admin/CMS so a non-technical association member can add/edit news, projects, and gallery photos in both languages without touching code. Propose the simplest robust option for this stack and implement it.
- Forms must actually deliver somewhere configurable (email and/or stored in admin), with spam protection
- No lorem ipsum in the final UI: use the real association content I provide; clearly mark any placeholder content that still needs real data (photos, project numbers, partners)

## Process
1. First propose: stack, CMS choice, folder structure, and how bilingual content will be modeled. Wait for my approval.
2. Then build page by page, starting with the design system + home page in both languages so I can review the look before you continue.
3. Keep a README with setup, how to add content in the admin, and deployment steps.

## Hard rules
- Never publish personal data: no national ID numbers, birth dates, home addresses, or personal phone numbers anywhere in the site or repo. Team page = names + roles only.
- Bank details on the donate page are placeholders until I paste the confirmed values myself.
