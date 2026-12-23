import { ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3'

/**
 * S3 client settings shared by the storage plugin, the upload endpoint, the hooks and the self-test.
 *
 * Supabase verifies each request's signature against ITS OWN idea of the host, path and region.
 * A region that is neither the project's region nor "auto"/"us-east-1", a different Supabase
 * hostname, or a key pasted with a trailing space or newline all end in "SignatureDoesNotMatch".
 * So values are cleaned, and for Supabase the first signing setup the server accepts is found once
 * per server instance and reused by every storage call.
 */

/** Removes spaces, line breaks and surrounding quotes that sneak in when pasting into a dashboard. */
const clean = (v?: string) => (v ?? '').trim().replace(/^(['"])(.*)\1$/, '$2').trim()

export function storageEnv() {
  const e = process.env
  return {
    endpoint: clean(e.S3_ENDPOINT).replace(/\/+$/, ''),
    region: clean(e.S3_REGION) || 'auto',
    accessKeyId: clean(e.S3_ACCESS_KEY_ID),
    secretAccessKey: clean(e.S3_SECRET_ACCESS_KEY),
    publicBucket: clean(e.S3_PUBLIC_BUCKET),
    privateBucket: clean(e.S3_PRIVATE_BUCKET),
    publicUrl: clean(e.S3_PUBLIC_URL).replace(/\/+$/, ''),
  }
}

export type Signing = { endpoint: string; region: string }

const SUPABASE_HOST = /^([a-z0-9]+)\.(storage\.)?supabase\.(co|in)$/i

export const isSupabase = (endpoint: string) => {
  try { return SUPABASE_HOST.test(new URL(endpoint).hostname) } catch { return false }
}

/** Configured setup first; for Supabase also its other hostname and the region it always accepts. */
export function signingCandidates(env = storageEnv(), extraRegions: string[] = []): Signing[] {
  if (!env.endpoint) return [{ endpoint: env.endpoint, region: env.region }]
  const endpoints = [env.endpoint]
  let url: URL | null = null
  try { url = new URL(env.endpoint) } catch { /* invalid endpoint: reported by the self-test */ }
  const match = url?.hostname.match(SUPABASE_HOST)
  if (!url || !match) return [{ endpoint: env.endpoint, region: env.region }]

  const [, ref, storageSub, tld] = match
  const s3Path = '/storage/v1/s3'
  const withHost = (host: string) => `${url!.protocol}//${host}${url!.port ? `:${url!.port}` : ''}${s3Path}`
  if (!url.pathname.replace(/\/+$/, '').endsWith(s3Path)) endpoints.push(withHost(url.hostname))
  endpoints.push(withHost(storageSub ? `${ref}.supabase.${tld}` : `${ref}.storage.supabase.${tld}`))

  const regions = [env.region, 'us-east-1', ...extraRegions]
  const seen = new Set<string>()
  const out: Signing[] = []
  for (const endpoint of endpoints) for (const region of regions) {
    const k = `${endpoint}|${region}`
    if (!seen.has(k)) { seen.add(k); out.push({ endpoint, region }) }
  }
  return out
}

/** The server rejected how the request was signed (as opposed to: missing bucket, file, …). */
export function isSigningRejection(err: unknown) {
  const e = err as { name?: string; Code?: string; message?: string }
  const code = `${e.Code ?? ''} ${e.name ?? ''}`
  return /SignatureDoesNotMatch|InvalidSignature|AuthorizationHeaderMalformed|InvalidRequestSignature/i.test(code) ||
    (/AccessDenied/i.test(code) && /region|signature|service/i.test(e.message ?? ''))
}

const baseConfig = (env = storageEnv()) => ({
  forcePathStyle: true,
  credentials: { accessKeyId: env.accessKeyId, secretAccessKey: env.secretAccessKey },
  // R2, Supabase and several S3-compatible services reject the newer default checksums.
  requestChecksumCalculation: 'WHEN_REQUIRED' as const,
  responseChecksumValidation: 'WHEN_REQUIRED' as const,
})

/** Sends one cheap signed request; resolves true if the server accepted the signature. */
export async function signatureAccepted(signing: Signing, env = storageEnv()) {
  const client = new S3Client({ ...baseConfig(env), endpoint: signing.endpoint, region: signing.region, maxAttempts: 1 })
  try {
    await client.send(new ListObjectsV2Command({ Bucket: env.publicBucket, MaxKeys: 1 }))
    return { ok: true as const }
  } catch (err) {
    return isSigningRejection(err) ? { ok: false as const, err } : { ok: true as const, err }
  } finally {
    client.destroy()
  }
}

let resolved: Promise<Signing> | null = null

/** Finds (once per server instance) the signing setup Supabase accepts. Other providers: as configured. */
export function resolveSigning(): Promise<Signing> {
  const env = storageEnv()
  const candidates = signingCandidates(env)
  if (candidates.length === 1) return Promise.resolve(candidates[0]!)
  resolved ??= (async () => {
    for (const candidate of candidates) {
      if ((await signatureAccepted(candidate, env)).ok) {
        if (candidate !== candidates[0])
          console.warn(`[storage] Supabase rejected the configured S3 signing setup; using endpoint ${candidate.endpoint} with region ${candidate.region}. Put these values in S3_ENDPOINT / S3_REGION.`)
        return candidate
      }
    }
    resolved = null // nothing worked: try again on the next request (keys may be fixed meanwhile)
    console.error('[storage] Supabase rejected every signing setup: the S3 secret key is wrong. Open /api/storage-check.')
    return candidates[0]!
  })()
  return resolved
}

export function s3ClientConfig() {
  return {
    ...baseConfig(),
    region: async () => (await resolveSigning()).region,
    endpoint: async () => ({ url: new URL((await resolveSigning()).endpoint) }),
  }
}
