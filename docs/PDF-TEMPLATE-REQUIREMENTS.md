# Official form PDF: requirements and field map (implementation: phase 5)

Goal: answers from the website are placed into the association's own official form.
The output looks like the official form, not a new design. One copy is e-mailed to the
responsible person and one is stored privately in the admin.

## Needed before implementation
1. The **blank** official form as the original PDF (or Word source plus PDF export). No filled copies.
2. Confirmation of the version in force, and who approves a layout change.
3. Which boxes are office-use, signature, stamp or photo (left empty).
4. Language of the form, and how French answers appear on an Arabic form.

Do not commit the form to a public repository; upload it in the admin (private files).

## Technical rules
- No coordinates, field names or option lists are guessed: they are read from the received file.
- Inspect: page size and rotation, AcroForm fields (if any), embedded fonts, scanned or vector.
- Arabic must render with correct letter joining and right-to-left order. Test with mixed
  Arabic, French and digits.
- Flatten the result. Define maximum length per box and what happens on overflow.
- Each template has a version; each application records the version used.

## Field map format (filled after inspection)
| key (web form) | page | x | y | width | height | type (text/check/date) | direction | max length |
|---|---|---|---|---|---|---|---|---|
| _pending official form_ | | | | | | | | |

## Candidate fields (provisional)
From the 2025-2026 membership form as summarised in `docs/BRIEF.md`. The summary is partial and
must be replaced by the official field list: name, education level/specialty, profession, address,
e-mail, marital status, previous association membership, languages, skills, committees,
annual fee, ID copy (provided offline).

## Sensitive data
National ID, birth date, address: collect only after security, permissions and private storage are
in place and the association has confirmed its CNDP position (law 09-08).
