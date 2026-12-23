import { DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { randomUUID } from 'node:crypto'
import type { Endpoint } from 'payload'
import sharp from 'sharp'

import { hasRole } from '../lib/access.ts'
import { isSupabase, resolveSigning, s3ClientConfig, signatureAccepted, signingCandidates, storageEnv } from '../lib/s3Client.ts'
import { describeStorageError } from '../lib/storageErrors.ts'

type Step = { step: string; ok: boolean; detail?: string }

/** Supabase project regions, tried only when the self-test cannot find an accepted signing setup. */
const SUPABASE_REGIONS = ['us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'ca-central-1', 'sa-east-1', 'eu-west-1', 'eu-west-2', 'eu-west-3',
  'eu-central-1', 'eu-central-2', 'eu-north-1', 'ap-south-1', 'ap-southeast-1', 'ap-southeast-2', 'ap-northeast-1', 'ap-northeast-2']

const describe = (err: unknown) => ((err as { $metadata?: unknown }).$metadata ? describeStorageError(err) : String((err as Error).message ?? err))

/** Raw variables that contain spaces, line breaks or quotes (the code cleans them, but they should be fixed). */
function pastingProblems() {
  const names = ['S3_ENDPOINT', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_BUCKET', 'S3_PRIVATE_BUCKET', 'S3_PUBLIC_URL']
  return names.filter((n) => { const v = process.env[n]; return v !== undefined && (v !== v.trim() || /^['"]|['"]$/.test(v.trim())) })
}

function configHints(): Step[] {
  const env = storageEnv()
  const steps: Step[] = []
  steps.push({ step: 'storage variables present', ok: Boolean(env.endpoint && env.accessKeyId && env.secretAccessKey && env.publicBucket && env.privateBucket && env.publicUrl) })
  const dirty = pastingProblems()
  steps.push({ step: 'no spaces, line breaks or quotes around the S3_* values', ok: dirty.length === 0, ...(dirty.length ? { detail: `Retype in Vercel: ${dirty.join(', ')}` } : {}) })
  if (isSupabase(env.endpoint)) {
    steps.push({ step: 'S3_ENDPOINT ends with /storage/v1/s3', ok: /\/storage\/v1\/s3$/.test(env.endpoint), detail: 'Copy the Endpoint from Supabase > Storage > Settings > S3 connection.' })
    steps.push({ step: 'S3_PUBLIC_URL is the public object URL of S3_PUBLIC_BUCKET', ok: env.publicUrl.endsWith(`/storage/v1/object/public/${env.publicBucket}`),
      detail: 'Format: https://<project-ref>.supabase.co/storage/v1/object/public/<public bucket name>' })
  }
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

    const env = storageEnv()
    const steps = configHints()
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

    // 1. Signing: which endpoint + region does the provider accept with these keys?
    const configured = signingCandidates(env)[0]!
    const signing = await resolveSigning()
    const accepted = await signatureAccepted(signing, env)
    if (accepted.ok) {
      const same = signing.endpoint === configured.endpoint && signing.region === configured.region
      steps.push({
        step: 'request signature accepted by the storage provider',
        ok: same,
        detail: same ? `endpoint ${signing.endpoint}, region ${signing.region}`
          : `Working now thanks to the automatic fallback. Set S3_ENDPOINT=${signing.endpoint} and S3_REGION=${signing.region} in Vercel.`,
      })
    } else if (isSupabase(env.endpoint)) {
      // Nothing accepted: try every Supabase region before concluding the secret key is wrong.
      let found: { endpoint: string; region: string } | null = null
      for (const c of signingCandidates(env, SUPABASE_REGIONS)) if ((await signatureAccepted(c, env)).ok) { found = c; break }
      steps.push({
        step: 'request signature accepted by the storage provider',
        ok: false,
        detail: found
          ? `Accepted only with S3_ENDPOINT=${found.endpoint} and S3_REGION=${found.region}: set these in Vercel and redeploy.`
          : `Rejected for every Supabase hostname and region (${describe(accepted.err)}). The S3 secret key does not belong to this access key: in Supabase > Storage > Settings > S3 access keys, create a new key pair and paste both values again.`,
      })
    } else {
      steps.push({ step: 'request signature accepted by the storage provider', ok: false, detail: describe(accepted.err) })
    }

    // 2. Every operation the site uses, with a throwaway file.
    const client = new S3Client(s3ClientConfig())
    const id = randomUUID()
    const text = `storage check ${new Date().toISOString()}`
    // The public test file is a real WebP sent exactly like an admin upload (type + cache header),
    // so bucket MIME-type or size restrictions show up here too.
    const webp = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#1B6B3D' } }).webp().toBuffer()

    for (const [label, Bucket] of [['public', env.publicBucket], ['private', env.privateBucket]] as const) {
      if (!Bucket) continue
      const isPublic = label === 'public'
      const key = `_storage-check/${id}.${isPublic ? 'webp' : 'txt'}`
      const body = isPublic ? webp : Buffer.from(text)
      await run(`${label} bucket reachable`, async () => void (await client.send(new HeadBucketCommand({ Bucket }))))
      const written = await run(`${label} bucket: server write${isPublic ? ' (WebP, as uploads do)' : ''}`, async () =>
        void (await client.send(new PutObjectCommand({
          Bucket, Key: key, Body: body,
          ContentType: isPublic ? 'image/webp' : 'text/plain',
          ...(isPublic ? { CacheControl: 'public, max-age=31536000, immutable' } : {}),
        }))))
      if (!written) continue
      await run(`${label} bucket: server read`, async () => {
        const res = await client.send(new GetObjectCommand({ Bucket, Key: key }))
        const got = await res.Body?.transformToByteArray()
        if (!got || Buffer.compare(Buffer.from(got), body) !== 0) throw new Error('content differs')
      })
      if (isPublic && env.publicUrl) {
        await run('public bucket: visitors can open files via S3_PUBLIC_URL', async () => {
          const res = await fetch(`${env.publicUrl}/${key}`, { cache: 'no-store' })
          if (res.status !== 200) throw new Error(`HTTP ${res.status} — make the public bucket public, and check S3_PUBLIC_URL`)
        })
      }
      if (!isPublic && env.publicUrl.endsWith(`/${env.publicBucket}`)) {
        await run('private bucket: NOT open to visitors', async () => {
          const url = `${env.publicUrl.slice(0, -env.publicBucket.length)}${Bucket}/${key}`
          const res = await fetch(url, { cache: 'no-store' })
          if (res.status === 200) throw new Error('The private bucket is publicly readable: turn public access off now.')
          return `HTTP ${res.status} for visitors (expected)`
        })
      }
      await run(`${label} bucket: delete`, async () => void (await client.send(new DeleteObjectCommand({ Bucket, Key: key }))))
    }
    client.destroy()

    const ok = steps.every((s) => s.ok)
    return Response.json({ ok, steps }, { status: ok ? 200 : 500, headers: { 'Cache-Control': 'no-store' } })
  },
}
