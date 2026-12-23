import type { Payload } from 'payload'

import { getVolunteerRules } from '../globals/VolunteerSettings.ts'
import { audit } from './audit.ts'

const monthsAgo = (m: number) => {
  const d = new Date()
  d.setMonth(d.getMonth() - m)
  return d.toISOString()
}

/**
 * Data retention (law 09-08: keep personal data no longer than needed). Durations are set by the
 * administrator in "Volunteer settings". Runs every day with the attendance job.
 * - rejected / withdrawn applications: deleted after N months;
 * - accounts never completed and without any application: deleted after N months;
 * - former members: national ID number and ID copy erased after N months (hours and certificates stay);
 * - audit log entries: deleted after N months.
 * Accepted applications and credited hours are kept: they prove volunteering and back certificates.
 */
export async function runRetention(payload: Payload) {
  const rules = await getVolunteerRules(payload)
  const report = { applications: 0, accounts: 0, idErased: 0, auditEntries: 0 }

  const closed = await payload.delete({
    collection: 'applications', overrideAccess: true,
    where: { and: [{ status: { in: ['rejected', 'withdrawn'] } }, { updatedAt: { less_than: monthsAgo(rules.keepClosedApplicationsMonths) } }] },
  })
  report.applications = closed.docs.length

  const stale = await payload.find({
    collection: 'volunteers', overrideAccess: true, depth: 0, limit: 500, pagination: false,
    where: { and: [{ profileComplete: { not_equals: true } }, { updatedAt: { less_than: monthsAgo(rules.keepIncompleteAccountsMonths) } }] },
  })
  for (const v of stale.docs) {
    const { totalDocs } = await payload.count({ collection: 'applications', overrideAccess: true, where: { volunteer: { equals: v.id } } })
    if (totalDocs) continue
    await deleteVolunteerData(payload, v.id as number)
    report.accounts++
  }

  const former = await payload.find({
    collection: 'volunteers', overrideAccess: true, depth: 0, limit: 500, pagination: false,
    where: { and: [{ memberStatus: { equals: 'former' } }, { updatedAt: { less_than: monthsAgo(rules.keepFormerMemberIdMonths) } }, { or: [{ nationalId: { exists: true } }, { idCopy: { exists: true } }] }] },
  })
  for (const v of former.docs) {
    await eraseIdentityDocuments(payload, v.id as number)
    report.idErased++
  }

  const oldAudit = await payload.delete({ collection: 'audit-logs', overrideAccess: true, where: { createdAt: { less_than: monthsAgo(rules.keepAuditMonths) } } })
  report.auditEntries = oldAudit.docs.length

  if (report.applications || report.accounts || report.idErased || report.auditEntries)
    await audit(undefined, { payload, action: 'retention.cleanup', summary: JSON.stringify(report) })
  return report
}

export async function eraseIdentityDocuments(payload: Payload, volunteerId: number) {
  const v = await payload.findByID({ collection: 'volunteers', id: volunteerId, depth: 0, overrideAccess: true })
  const idCopy = (v.idCopy as { id?: number } | number | null | undefined)
  await payload.update({ collection: 'volunteers', id: volunteerId, overrideAccess: true, data: { nationalId: null, idCopy: null } as never })
  const fileId = typeof idCopy === 'object' ? idCopy?.id : idCopy
  if (fileId) await payload.delete({ collection: 'volunteer-files', id: fileId, overrideAccess: true }).catch(() => null)
}

/**
 * Removes a volunteer and their files. Applications with credited hours keep the hours and the
 * certificate (name removed from the volunteer link, kept on the certificate snapshot only).
 */
export async function deleteVolunteerData(payload: Payload, volunteerId: number) {
  await payload.delete({ collection: 'volunteer-files', overrideAccess: true, where: { owner: { equals: volunteerId } } })
  await payload.delete({
    collection: 'applications', overrideAccess: true,
    where: { and: [{ volunteer: { equals: volunteerId } }, { creditedAt: { exists: false } }] },
  })
  await payload.update({
    collection: 'applications', overrideAccess: true,
    where: { volunteer: { equals: volunteerId } },
    data: { volunteer: null } as never,
  })
  await payload.delete({ collection: 'volunteers', id: volunteerId, overrideAccess: true })
}
