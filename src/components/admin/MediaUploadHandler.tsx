'use client'
import { createClientUploadHandler } from '@payloadcms/plugin-cloud-storage/client'
import { toast } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'

/** Photos at or below this size are sent as they are; larger ones are shrunk in the browser first. */
const SEND_AS_IS = 3_000_000
const TARGET = 3_000_000

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

/** Resizes a large phone photo so it fits the hosting request limit. The server then makes the final WebP. */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= SEND_AS_IS) return file
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  let longest = 2400
  let quality = 0.86
  try {
    for (;;) {
      const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      let blob = await toBlob(canvas, 'image/webp', quality)
      // Browsers without WebP encoding return PNG here; JPEG is far smaller for photos.
      if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality)
      if (!blob) throw new Error('canvas')
      if (blob.size <= TARGET || longest <= 1000) return blob
      if (quality > 0.66) quality -= 0.1
      else longest = Math.round(longest * 0.8)
    }
  } finally {
    bitmap.close()
  }
}

/**
 * Payload's bulk uploader swallows handler errors and then reports the file as saved, so every
 * failure is also shown here, with the file name, before it is passed on.
 */
function fail(fileName: string, message: string): never {
  toast.error(`${fileName}: ${message}`, { duration: 15000 })
  throw new Error(message)
}

export const MediaUploadHandler = createClientUploadHandler({
  handler: async ({ apiRoute, file, serverHandlerPath, serverURL, updateFilename }) => {
    let body: Blob
    try {
      body = await shrink(file)
    } catch {
      fail(file.name, 'تعذّر تجهيز الصورة. جرّب صورة JPEG أو PNG. / Impossible de préparer l’image, essayez un JPEG ou PNG.')
    }

    const form = new FormData()
    form.append('file', body, file.name)
    let response: Response
    try {
      response = await fetch(formatAdminURL({ apiRoute, path: serverHandlerPath as `/${string}`, serverURL }), {
        method: 'POST',
        body: form,
        credentials: 'include',
      })
    } catch {
      return fail(file.name, 'انقطع الاتصال أثناء الرفع. / Connexion interrompue pendant l’envoi.')
    }
    if (!response.ok) {
      const json = await response.json().catch(() => null)
      const message = json?.errors?.map((e: { message: string }) => e.message).join(', ')
      fail(file.name, message || `Upload failed (HTTP ${response.status})`)
    }

    const { clientUploadContext, filename } = await response.json()
    updateFilename(filename)
    return { prefix: clientUploadContext.prefix, signedReceipt: clientUploadContext.signedReceipt }
  },
})
