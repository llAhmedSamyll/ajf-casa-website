# AJF CASA Website — instructions for Claude Code

Read `docs/BRIEF.md` first, then `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md`, and `docs/CLAUDE-CODE-PROMPT.md`. Research basis: `docs/CLAUDE-OPINION-2026-12-22.md` and `docs/CHATGPT-OPINION-2026-12-22.md` — follow their decisions.

## Hard rules
- Never publish or commit personal data from the association's internal documents: no national ID numbers, birth dates, home addresses, parents' names, marital status, or personal phone numbers. Team page = names + roles only.
- Bank details for the donate page are placeholders until Ahmed pastes the confirmed values himself.
- Official French name: Association Jeunesse de Futur. Keep it in one central config constant anyway.
- Donate page and home: the bank details button is always shown (Ahmed's decision, 2026-12-25), with no licence, campaign or date condition; it depends only on the bank details being entered in Donation settings. Sponsorship page is separate, for companies, via written agreements.
- Only partner so far: Ministère délégué Chargé de la Jeunesse (Casablanca-Settat / Ben M'sick Moulay Rachid); confirm logo-use permission before launch.
- Bilingual Arabic (RTL) + French (LTR) from day one; no page ships in one language only.
- Admin/CMS must be usable by a non-technical association member.

## Workflow
- Ahmed approves design direction before full build.
- Muse (project manager) reviews each stage: content accuracy, both languages, mobile, forms, SEO.
- Small commits with clear messages; do not commit secrets or `.env` files.

- Build in phases (architecture, CMS, frontend, forms, SEO/security, testing/deployment); no giant one-shot build. Performance targets: LCP < 2.5s, INP < 200ms, CLS < 0.1, Lighthouse 90+.
- Admin must hide technical fields from non-technical editors; preview before publish.
