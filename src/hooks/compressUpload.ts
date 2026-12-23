import { DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { CollectionBeforeOperationHook, PayloadRequest } from 'payload'

import { compressImage } from '../lib/compressImage.ts'
import { s3ClientConfig } from '../lib/storage.ts'

/** Removes the untouched photo the browser uploaded directly to the public bucket. */
async function deleteRawUpload(req: PayloadRequest, context: { prefix?: string; _objectKey?: string }, filename: string) {
  const bucket = process.env.S3_PUBLIC_BUCKET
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
  const file = req.file as
    | (NonNullable<PayloadRequest['file']> & { clientUploadContext?: { prefix?: string; _objectKey?: string } })
    | undefined
  if ((operation !== 'create' && operation !== 'update') || !file) return args
  if (!req.user && req.payloadAPI !== 'local') return args

  const original = file.tempFilePath ? await readFile(file.tempFilePath) : file.data
  const data = await compressImage(original)
  const name = `${path.parse(file.name).name}.webp`

  const context = file.clientUploadContext
  req.file = { name, data, mimetype: 'image/webp', size: data.length }
  if (context) await deleteRawUpload(req, context, file.name)
  return args
}
