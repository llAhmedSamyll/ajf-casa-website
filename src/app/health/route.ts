import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

/** Deployment check. Reports up/down only: no settings, names or error details. */
export async function GET() {
  try {
    const payload = await getPayload({ config })
    await payload.count({ collection: 'users', overrideAccess: true })
    return Response.json({ ok: true, database: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('health check failed', (error as Error).message)
    return Response.json({ ok: false, database: 'error' }, { status: 503 })
  }
}
