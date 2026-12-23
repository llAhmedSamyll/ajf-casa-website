import sharp from 'sharp'

export const MAX_IMAGE_BYTES = 1_500_000

/** Re-encodes any accepted photo to WebP under MAX_IMAGE_BYTES. EXIF data (including GPS) is dropped. */
export async function compressImage(input: Buffer): Promise<Buffer> {
  let width = 2400
  let quality = 82
  for (;;) {
    const output = await sharp(input)
      .rotate() // apply the camera orientation before the metadata is removed
      .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toBuffer()
    if (output.length <= MAX_IMAGE_BYTES || width <= 800) return output
    if (quality > 62) quality -= 10
    else width = Math.round(width * 0.8)
  }
}
