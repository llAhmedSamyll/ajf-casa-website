/** S3 client settings shared by the storage plugin, the upload endpoint and the hooks. */
export function s3ClientConfig() {
  const e = process.env
  return {
    endpoint: e.S3_ENDPOINT,
    // Supabase: the project region shown in Storage > Settings > S3 connection. R2: "auto".
    region: e.S3_REGION || 'auto',
    forcePathStyle: true,
    credentials: { accessKeyId: e.S3_ACCESS_KEY_ID || '', secretAccessKey: e.S3_SECRET_ACCESS_KEY || '' },
    // R2, Supabase and several S3-compatible services reject the newer default checksums.
    requestChecksumCalculation: 'WHEN_REQUIRED' as const,
    responseChecksumValidation: 'WHEN_REQUIRED' as const,
  }
}
