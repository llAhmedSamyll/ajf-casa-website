import { DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { randomUUID } from 'node:crypto'
import type { Endpoint } from 'payload'

import { hasRole } from '../lib/access.ts'
import { s3ClientConfig } from '../lib/s3Client.ts'

type Step = { step: string; ok: boolean; detail?: string }

const describe = (err: unknown) => {
  const e = err as { name?: string; Code?: string; message?: string; $metadata?: { httpStatusCode?: number } }
  return [e.name || e.Code, e.$metadata?.httpStatusCode && `HTTP ${e.$metadata.httpStatusCode}`, e.message].filter(Boolean).join(' · ')
}

/** Configuration mistakes seen with Supabase Storage's S3 protocol, reported without revealing values. */
function configHints(): Step[] {
  const e = process.env
  const steps: Step[] = []
  const endpoint = e.S3_ENDPOINT ?? ''
  const publicUrl = e.S3_PUBLIC_URL ?? ''
  const supabase = /supabase\.(co|in)/.test(endpoint)

  steps.push({ step: 'storage variables present', ok: Boolean(endpoint && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY && e.S3_PUBLIC_BUCKET && e.S3_PRIVATE_BUCKET && publicUrl) })
  if (supabase) {
    steps.push({
      step: 'S3_ENDPOINT ends with /storage/v1/s3',
      ok: /\/storage\/v1\/s3\/?$/.test(endpoint),
      detail: 'Copy the Endpoint from Supabase > Storage > Settings > S3 connection.',
    })
    steps.push({
      step: 'S3_REGION is the project region (not "auto")',
      ok: Boolean(e.S3_REGION) && e.S3_REGION !== 'auto',
      detail: 'Copy the Region shown in Supabase > Storage > Settings > S3 connection, e.g. eu-central-1.',
    })
    steps.push({
      step: 'S3_PUBLIC_URL is the public object URL of S3_PUBLIC_BUCKET',
      ok: publicUrl.replace(/\/$/, '').endsWith(`/storage/v1/object/public/${e.S3_PUBLIC_BUCKET}`),
      detail: 'Format: https://<project-ref>.supabase.co/storage/v1/object/public/<public bucket name>',
    })
  }
  steps.push({ step: 'S3_PUBLIC_URL has no trailing slash', ok: !publicUrl.endsWith('/') })
  return steps
}

/**
 * Administrators only: GET /api/storage-check runs every storage operation the site uses against
 * the real buckets with a throwaway file, and reports which one fails and the provider's error.
 */
export const storageCheckEndpoint: Endpoint = {
  path: '/storage-check',
  method: 'get',
  handler: async (req) => {
    if (!hasRole(req.user, 'admin')) return Response.json({ error: 'Administrators only' }, { status: 403 })

    const steps = configHints()
    const client = new S3Client(s3ClientConfig())
    const run = async (step: string, fn: () => Promise<string | void>) => {
      try {
        const detail = await fn()
        steps.push({ step, ok: true, ...(detail ? { detail } : {}) })
        return true
      } catch (err) {
        steps.push({ step, ok: false, detail: describe(err) })
        return false
      }
    }

    const key = `_storage-check/${randomUUID()}.txt`
    const body = `storage check ${new Date().toISOString()}`
    const publicBase = (process.env.S3_PUBLIC_URL ?? '').replace(/\/$/, '')

    for (const [label, Bucket] of [['public', process.env.S3_PUBLIC_BUCKET], ['private', process.env.S3_PRIVATE_BUCKET]] as const) {
      if (!Bucket) continue
      await run(`${label} bucket reachable`, async () => void (await client.send(new HeadBucketCommand({ Bucket }))))
      const written = await run(`${label} bucket: server write`, async () =>
        void (await client.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: 'text/plain' }))))
      if (!written) continue
      await run(`${label} bucket: server read`, async () => {
        const res = await client.send(new GetObjectCommand({ Bucket, Key: key }))
        if ((await res.Body?.transformToString()) !== body) throw new Error('content differs')
      })

      if (label === 'public' && publicBase) {
        await run('public bucket: visitors can open files via S3_PUBLIC_URL', async () => {
          const res = await fetch(`${publicBase}/${key}`, { cache: 'no-store' })
          if (res.status !== 200) throw new Error(`HTTP ${res.status} — make the public bucket public, and check S3_PUBLIC_URL`)
        })
      }
      if (label === 'private' && publicBase.endsWith(`/${process.env.S3_PUBLIC_BUCKET}`)) {
        await run('private bucket: NOT open to visitors', async () => {
          const url = `${publicBase.slice(0, -String(process.env.S3_PUBLIC_BUCKET).length)}${Bucket}/${key}`
          const res = await fetch(url, { cache: 'no-store' })
          if (res.status === 200) throw new Error('The private bucket is publicly readable: turn public access off now.')
          return `HTTP ${res.status} for visitors (expected)`
        })
      }
      await run(`${label} bucket: delete`, async () => void (await client.send(new DeleteObjectCommand({ Bucket, Key: key }))))
    }

    const ok = steps.every((s) => s.ok)
    return Response.json({ ok, steps }, { status: ok ? 200 : 500, headers: { 'Cache-Control': 'no-store' } })
  },
}
