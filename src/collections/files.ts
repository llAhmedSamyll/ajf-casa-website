import type { CollectionConfig } from 'payload'
import { compressUpload } from '../hooks/compressUpload.ts'
import { revalidateDeleted, revalidateDoc } from '../hooks/revalidate.ts'
import { adminOnly, signedIn } from '../lib/access.ts'
import { groups } from './fields.ts'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'صورة', fr: 'Image' }, plural: { ar: 'مكتبة الصور', fr: 'Médiathèque' } },
  admin: { group: groups.files },
  access: { read: () => true, create: signedIn, update: signedIn, delete: adminOnly },
  hooks: { beforeOperation: [compressUpload], afterChange: [revalidateDoc], afterDelete: [revalidateDeleted] },
  upload: {
    staticDir: 'storage/media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    crop: false,
    imageSizes: [{ name: 'card', width: 720, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 78 } } }],
    adminThumbnail: 'card',
  },
  fields: [{ name: 'alt', type: 'text', localized: true, label: { ar: 'وصف الصورة', fr: 'Texte alternatif' } }],
}

/** Official form templates now; filled volunteer documents in a later phase. */
export const PrivateFiles: CollectionConfig = {
  slug: 'private-files',
  labels: { singular: { ar: 'ملف خاص', fr: 'Fichier privé' }, plural: { ar: 'الملفات الخاصة', fr: 'Fichiers privés' } },
  admin: { group: groups.files },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  upload: { staticDir: 'storage/private', mimeTypes: ['application/pdf'] },
  fields: [{ name: 'description', type: 'text', label: { ar: 'وصف', fr: 'Description' } }],
}
