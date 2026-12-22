# AJF CASA Website — instructions for Claude Code

Read `docs/BRIEF.md` first, then `docs/CLAUDE-CODE-PROMPT.md` for the full build prompt.

## Hard rules
- Never publish or commit personal data from the association's internal documents: no national ID numbers, birth dates, home addresses, parents' names, marital status, or personal phone numbers. Team page = names + roles only.
- Bank details for the donate page are placeholders until Ahmed pastes the confirmed values himself.
- Official French name: Association Jeunesse de Futur. Keep it in one central config constant anyway.
- Donate page: time-boxed authorized campaign only (Moroccan law 18.18); RIB hidden outside campaign dates. Sponsorship page is separate, for companies, via written agreements.
- Only partner so far: Ministère délégué Chargé de la Jeunesse (Casablanca-Settat / Ben M'sick Moulay Rachid); confirm logo-use permission before launch.
- Bilingual Arabic (RTL) + French (LTR) from day one; no page ships in one language only.
- Admin/CMS must be usable by a non-technical association member.

## Workflow
- Ahmed approves design direction before full build.
- Muse (project manager) reviews each stage: content accuracy, both languages, mobile, forms, SEO.
- Small commits with clear messages; do not commit secrets or `.env` files.
