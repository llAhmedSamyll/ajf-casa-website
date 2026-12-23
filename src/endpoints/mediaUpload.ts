import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { resolveSignedURLKey } from '@payloadcms/plugin-cloud-storage/utilities'
import path from 'node:path'
import { APIError, type Endpoint } from 'payload'
import { assertClientUploadAccess } from 'payload/internal'
import sharp from 'sharp'

import { compressImage } from '../lib/compressImage.ts'
import { s3ClientConfig } from '../lib/s3Client.ts'

export const MEDIA_UPLOAD_PATH = '/media-upload'

/** Below Vercel's 4.5 MB request limit. The admin shrinks larger photos in the browser first. */
export const MAX_REQUEST_IMAGE_BYTES = 4_000_000
const ACCEPTED = new Set(['jpeg', 'png', 'webp'])

/**
 * Admin image uploads: the browser sends the (already shrunk) photo here, same-origin, and the
 * server writes the final WebP to the public bucket with its own credentials. The browser never
 * talks to the storage provider, so bucket CORS, presigned URLs and provider quirks do not apply,
 * and the untouched original (with its GPS data) is never stored anywhere.
 *
 * Returns the same signed receipt Payload's own client uploads use, so the document is then
 * created by the normal admin form flow.
 */
export const mediaUploadEndpoint: Endpoint = {
  path: MEDIA_UPLOAD_PATH,
  method: 'post',
  handler: async (req) => {
    const collectionSlug = 'media'
    if (!req.user) throw new APIError('Sign in again, then retry. / سجّل الدخول من جديد ثم أعد المحاولة.', 401)
    await assertClientUploadAccess({ collectionSlug, req })

    const form = await req.formData?.()
    const upload = form?.get('file')
    if (!upload || typeof upload === 'string') throw new APIError('No image received.', 400)
    if (upload.size > MAX_REQUEST_IMAGE_BYTES)
      throw new APIError('الصورة كبيرة جدًا، صغّرها ثم أعد المحاولة. / Image trop lourde, réduisez-la puis réessayez.', 413)

    const original = Buffer.from(await upload.arrayBuffer())
    const format = await sharp(original).metadata().then((m) => m.format, () => undefined)
    if (!format || !ACCEPTED.has(format)) throw new APIError('JPEG, PNG or WebP only. / JPEG أو PNG أو WebP فقط.', 400)

    const data = await compressImage(original)
    const name = `${path.parse(upload.name || 'image').name || 'image'}.webp`
    const { clientUploadContext, fileKey, sanitizedFilename } = await resolveSignedURLKey({
      collectionPrefix: '', collectionSlug, filename: name, req,
    })

    await new S3Client(s3ClientConfig()).send(
      new PutObjectCommand({
        Bucket: process.env.S3_PUBLIC_BUCKET,
        Key: fileKey,
        Body: data,
        ContentType: 'image/webp',
        // Each object key contains a fresh random folder, so the file never changes in place.
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    )

    return Response.json({ clientUploadContext, filename: sanitizedFilename, size: data.length })
  },
}
