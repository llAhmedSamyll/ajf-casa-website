# AJF CASA — Content model (Payload collections)

- Users (roles: admin, editor, finance — finance separated from content editors)
- Pages, Projects, Campaigns, News, Gallery, TeamMembers (names+roles only),
  Partners, InterventionAreas, Volunteers, Donations, SponsorshipRequests,
  ContactMessages, SiteSettings (name in one config constant, contacts, socials,
  impact counters + last-updated date)
- Every publishable field localized AR/FR; publish one language without the other.
- Volunteer requests: status new / under review / accepted / rejected; email notification;
  minimal fields (name, phone, district, field, availability, request type volunteer/membership,
  privacy consent). No national ID online; collect offline. Minor age rule / guardian consent.
- Donation campaigns: authorization number, start/end dates, dedicated account reference,
  RIB shown only inside campaign dates, copy buttons, transfer reference instructions,
  optional donor report form with private receipt upload (never public URLs),
  receipt confirmation only after finance verifies the transfer.
- Sponsorship requests: company, contact person, phone/email, support type (financial/in-kind),
  preferred campaign/field, message; handled by written partnership agreement.
- Migrations reviewed before applying; Claude Code must not change schema or delete data
  without a reviewed migration.
