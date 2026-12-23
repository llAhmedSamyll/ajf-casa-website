const storageNames = ['S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_BUCKET', 'S3_PRIVATE_BUCKET', 'S3_PUBLIC_URL'] as const

/** On a hosted deployment, fail loudly instead of running insecurely or losing files. */
export function readEnv() {
  const e = process.env
  const hosted = e.NODE_ENV === 'production'
  const missingStorage = storageNames.filter((n) => !e[n])
  const useS3 = missingStorage.length === 0

  if (missingStorage.length && missingStorage.length < storageNames.length)
    throw new Error(`Incomplete storage configuration, missing: ${missingStorage.join(', ')}`)
  if (useS3 && e.S3_PUBLIC_BUCKET === e.S3_PRIVATE_BUCKET)
    throw new Error('S3_PUBLIC_BUCKET and S3_PRIVATE_BUCKET must be different buckets')
  if (hosted) {
    const missing = ['DATABASE_URL', 'PAYLOAD_SECRET'].filter((n) => !e[n])
    // Serverless disks are temporary. ALLOW_LOCAL_STORAGE=1 is only for a server with a persistent disk.
    if (!useS3 && e.ALLOW_LOCAL_STORAGE !== '1') missing.push(...storageNames)
    if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`)
  }
  return { useS3 }
}
