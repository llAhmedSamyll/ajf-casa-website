import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { resolveSignedURLKey } from '@payloadcms/plugin-cloud-storage/utilities'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { APIError, type Endpoint } from 'payload'
import { assertClientUploadAccess } from 'payload/internal'
import sharp from 'sharp'

import { compressImage } from '../lib/compressImage.ts'
import { describeStorageError } from '../lib/storageErrors.ts'
import { s3ClientConfig, storageEnv } from '../lib/s3Client.ts'

export const MEDIA_UPLOAD_PATH = '/media-upload'

/** Below Vercel's 4.5 MB request limit. The admin shrinks larger photos in the browser first. */
export const MAX_REQUEST_IMAGE_BYTES = 4_000_000
const ACCEPTED = new Set(['jpeg', 'png', 'webp'])

/**
 * Supabase Storage accepts only a limited, mostly-ASCII character set in object keys, so Arabic
 * or unusual file names were rejected. Stored names are therefore plain Latin + a short id.
 */
export function storedImageName(original: string) {
  const base = path.parse(original || 'image').name
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
  return `${base || 'image'}-${randomBytes(3).toString('hex')}.webp`
}

/**
 * Admin image uploads: the browser sends the (already shrunk) photo here, same-origin, and the
 * server writes the final WebP to the public bucket with its own credentials. The browser never
 * talks to the storage provider, and the untouched original (with its GPS data) is never stored.
 *
 * Every failure returns a readable 4xx/502 message: Payload hides the text of 500 errors in
 * production, which is why the first live failure only said "Something went wrong."
 */
export const mediaUploadEndpoint: Endpoint = {
  path: MEDIA_UPLOAD_PATH,
  method: 'post',
  handler: async (req) => {
    const collectionSlug = 'media'
    if (!req.user) throw new APIError('سجّل الدخول من جديد ثم أعد المحاولة. / Reconnectez-vous puis réessayez.', 401)
    await assertClientUploadAccess({ collectionSlug, req })

    let upload: FormDataEntryValue | null | undefined
    try {
      upload = (await req.formData?.())?.get('file')
    } catch {
      throw new APIError('تعذّرت قراءة الملف المرسل. / Fichier reçu illisible.', 400)
    }
    if (!upload || typeof upload === 'string') throw new APIError('لم تصل أي صورة. / Aucune image reçue.', 400)
    if (upload.size > MAX_REQUEST_IMAGE_BYTES)
      throw new APIError('الصورة كبيرة جدًا، صغّرها ثم أعد المحاولة. / Image trop lourde, réduisez-la puis réessayez.', 413)

    const original = Buffer.from(await upload.arrayBuffer())
    let data: Buffer
    try {
      const { format } = await sharp(original).metadata()
      if (!format || !ACCEPTED.has(format)) throw new Error('format')
      data = await compressImage(original)
    } catch {
      throw new APIError('صيغة غير مدعومة أو صورة تالفة: JPEG أو PNG أو WebP فقط. / Format non pris en charge : JPEG, PNG ou WebP.', 400)
    }

    const { clientUploadContext, fileKey, sanitizedFilename } = await resolveSignedURLKey({
      collectionPrefix: '', collectionSlug, filename: storedImageName(upload.name), req,
    })

    try {
      await new S3Client(s3ClientConfig()).send(
        new PutObjectCommand({
          Bucket: storageEnv().publicBucket,
          Key: fileKey,
          Body: data,
          ContentType: 'image/webp',
          // Each object key contains a fresh random folder, so the file never changes in place.
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      )
    } catch (err) {
      req.payload.logger.error({ err, msg: `media-upload: storage write failed for ${fileKey}` })
      throw new APIError(describeStorageError(err), 502)
    }

    return Response.json({ clientUploadContext, filename: sanitizedFilename, size: data.length })
  },
}
