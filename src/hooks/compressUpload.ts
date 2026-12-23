import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import type { CollectionBeforeOperationHook, PayloadRequest } from 'payload'

import { compressImage, MAX_IMAGE_BYTES } from '../lib/compressImage.ts'
import { s3ClientConfig, storageEnv } from '../lib/s3Client.ts'

type ClientContext = { prefix?: string; _objectKey?: string }

/** Removes an unprocessed object that reached the public bucket some other way. */
async function deleteRawUpload(req: PayloadRequest, context: ClientContext, filename: string) {
  const bucket = storageEnv().publicBucket
  if (!bucket) return
  const Key = [context.prefix, context._objectKey, filename].filter(Boolean).join('/')
  try {
    await new S3Client(s3ClientConfig()).send(new DeleteObjectCommand({ Bucket: bucket, Key }))
  } catch (err) {
    req.payload.logger.error({ err, msg: `Could not delete the original upload: ${Key}` })
  }
}

/** Runs before Payload processes the file, so only the compressed version is ever kept. */
export const compressUpload: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  const file = req.file as (NonNullable<PayloadRequest['file']> & { clientUploadContext?: ClientContext }) | undefined
  if ((operation !== 'create' && operation !== 'update') || !file) return args
  if (!req.user && req.payloadAPI !== 'local') return args

  const context = file.clientUploadContext

  // Admin uploads arrive through /api/media-upload, which already stored the final WebP.
  // Keep it as it is (no second encode, no re-upload) and record its real size.
  if (context && file.mimetype === 'image/webp' && file.tempFilePath) {
    const { size } = await stat(file.tempFilePath)
    if (size <= MAX_IMAGE_BYTES) {
      file.size = size
      return args
    }
  }

  const original = file.tempFilePath ? await readFile(file.tempFilePath) : file.data
  const data = await compressImage(original)
  const name = `${path.parse(file.name).name}.webp`

  req.file = { name, data, mimetype: 'image/webp', size: data.length }
  if (context) await deleteRawUpload(req, context, file.name)
  return args
}
