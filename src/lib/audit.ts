import type { PayloadRequest } from 'payload'

export type AuditAction =
  | 'volunteer.registered' | 'volunteer.updated' | 'volunteer.deleted' | 'volunteer.nationalIdViewed'
  | 'membership.submitted' | 'membership.approved' | 'membership.returned' | 'membership.changed' | 'membership.fileViewed' | 'membership.formDownloaded'
  | 'volunteer.emailVerified' | 'volunteer.emailVerifiedByTeam' | 'volunteer.passwordChanged' | 'volunteer.editRequested' | 'volunteer.editApproved' | 'volunteer.editRefused' | 'volunteer.editUsed' | 'volunteer.editLocked'
  | 'application.submitted' | 'application.statusChanged' | 'application.withdrawn'
  | 'attendance.scanned' | 'attendance.credited' | 'event.closed'
  | 'retention.cleanup' | 'settings.changed' | 'contact.sent'

/**
 * Append-only record of who did what to personal data. Stores field NAMES that changed, never their
 * values, so the log itself holds no national IDs, addresses or birth dates.
 */
export async function audit(
  req: PayloadRequest | undefined,
  entry: { action: AuditAction; targetCollection?: string; targetId?: string | number; summary?: string; payload?: PayloadRequest['payload'] },
) {
  const payload = entry.payload ?? req?.payload
  if (!payload) return
  const user = req?.user as { collection?: string; id?: string | number; email?: string } | undefined
  try {
    await payload.create({
      collection: 'audit-logs',
      overrideAccess: true,
      // Not tied to the request's transaction: the record survives even if the action is rolled back.
      data: {
        action: entry.action,
        actorType: user?.collection === 'users' ? 'staff' : user?.collection === 'volunteers' ? 'volunteer' : 'system',
        actorId: user?.id != null ? String(user.id) : undefined,
        actorEmail: user?.collection === 'users' ? user.email : undefined,
        targetCollection: entry.targetCollection,
        targetId: entry.targetId != null ? String(entry.targetId) : undefined,
        summary: entry.summary?.slice(0, 500),
      },
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'audit log write failed' })
  }
}
