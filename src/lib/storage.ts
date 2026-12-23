/**
 * The only place that knows which storage provider is used. Changing provider means changing
 * environment variables; changing protocol means changing this file only.
 */
import { s3Storage } from '@payloadcms/storage-s3'
import type { Plugin } from 'payload'

export function s3ClientConfig() {
  const e = process.env
  return {
    endpoint: e.S3_ENDPOINT,
    region: e.S3_REGION || 'auto',
    forcePathStyle: true,
    credentials: { accessKeyId: e.S3_ACCESS_KEY_ID || '', secretAccessKey: e.S3_SECRET_ACCESS_KEY || '' },
    // R2 and several S3-compatible services reject the newer default checksums.
    requestChecksumCalculation: 'WHEN_REQUIRED' as const,
    responseChecksumValidation: 'WHEN_REQUIRED' as const,
  }
}

export function storagePlugins(enabled: boolean): Plugin[] {
  const e = process.env
  const config = s3ClientConfig()
  return [
    // Website images: served straight from the public bucket. Browser uploads avoid serverless body limits.
    s3Storage({
      enabled, config, bucket: e.S3_PUBLIC_BUCKET || '', alwaysInsertFields: true, clientUploads: true,
      collections: {
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            [e.S3_PUBLIC_URL, prefix, encodeURIComponent(filename)].filter(Boolean).join('/'),
        },
      },
    }),
    // Private documents: no public URL; every download passes Payload's access check first.
    s3Storage({
      enabled, config, bucket: e.S3_PRIVATE_BUCKET || '', alwaysInsertFields: true,
      collections: { 'private-files': true },
    }),
  ]
}
