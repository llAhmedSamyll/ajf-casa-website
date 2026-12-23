/** Browser only: resizes a large photo (WebP, JPEG fallback) so the upload stays under the hosting limit. */
const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

export async function shrinkImage(file: File, target = 3_000_000): Promise<Blob> {
  if (file.size <= target || !file.type.startsWith('image/')) return file
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  let longest = 2000
  let quality = 0.85
  try {
    for (;;) {
      const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      let blob = await toBlob(canvas, 'image/webp', quality)
      if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality)
      if (!blob) throw new Error('canvas')
      if (blob.size <= target || longest <= 900) return blob
      if (quality > 0.65) quality -= 0.1
      else longest = Math.round(longest * 0.8)
    }
  } finally {
    bitmap.close()
  }
}
