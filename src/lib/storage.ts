/**
 * The only place that knows which storage provider is used. Changing provider means changing
 * environment variables; changing protocol means changing this file only.
 */
import { s3Storage } from '@payloadcms/storage-s3'
import type { Config, Plugin } from 'payload'

import { MEDIA_UPLOAD_PATH, mediaUploadEndpoint } from '../endpoints/mediaUpload.ts'
import { storageCheckEndpoint } from '../endpoints/storageCheck.ts'
import { s3ClientConfig } from './s3Client.ts'

const S3_BROWSER_HANDLER = '@payloadcms/storage-s3/client#S3ClientUploadHandler'
const SERVER_HANDLER = '/components/admin/MediaUploadHandler#MediaUploadHandler'

export { s3ClientConfig }

/**
 * Admin image uploads go browser -> this site -> bucket, instead of the storage plugin's default
 * browser -> bucket presigned PUT. The default needs bucket CORS (which Supabase Storage cannot
 * configure) and kept the raw photo in the public bucket until processing; that path ended in
 * "403 Forbidden". Everything else from the plugin (receipts, folders, read-back, image sizes)
 * is unchanged.
 */
const routeMediaUploadsThroughServer: Plugin = (config: Config) => {
  for (const provider of config.admin?.components?.providers ?? []) {
    if (typeof provider === 'object' && provider && 'path' in provider && provider.path === S3_BROWSER_HANDLER) {
      provider.path = SERVER_HANDLER
      provider.clientProps = { ...provider.clientProps, serverHandlerPath: MEDIA_UPLOAD_PATH }
    }
  }
  // No presigned upload URLs can be requested any more.
  const endpoints = (config.endpoints ?? []).filter((e) => !e.path.startsWith('/storage-s3-generate-signed-url'))
  return { ...config, endpoints: [...endpoints, mediaUploadEndpoint, storageCheckEndpoint] }
}

export function storagePlugins(enabled: boolean): Plugin[] {
  const e = process.env
  const config = s3ClientConfig()
  const publicBase = (e.S3_PUBLIC_URL || '').replace(/\/+$/, '')
  return [
    // Website images: served straight from the public bucket.
    s3Storage({
      enabled, config, bucket: e.S3_PUBLIC_BUCKET || '', alwaysInsertFields: true, clientUploads: true,
      collections: {
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            [publicBase, ...(prefix ? prefix.split('/') : []), filename].filter(Boolean).map((p, i) => (i === 0 ? p : encodeURIComponent(p))).join('/'),
        },
      },
    }),
    // Private documents: no public URL; every download passes Payload's access check first.
    s3Storage({
      enabled, config, bucket: e.S3_PRIVATE_BUCKET || '', alwaysInsertFields: true,
      collections: { 'private-files': true },
    }),
    ...(enabled ? [routeMediaUploadsThroughServer] : []),
  ]
}
