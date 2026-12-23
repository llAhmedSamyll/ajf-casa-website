import type { CollectionConfig } from 'payload'
import { adminOnly } from './Users.ts'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'صورة', fr: 'Image' }, plural: { ar: 'مكتبة الصور', fr: 'Médiathèque' } },
  access: { read: () => true, create: ({ req }) => Boolean(req.user), update: ({ req }) => Boolean(req.user), delete: adminOnly },
  upload: { staticDir: 'storage/media', mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
  fields: [{ name: 'alt', type: 'text', localized: true, label: { ar: 'وصف الصورة', fr: 'Texte alternatif' } }],
}

/** Official form templates now; filled volunteer documents in a later phase. */
export const PrivateFiles: CollectionConfig = {
  slug: 'private-files',
  labels: { singular: { ar: 'ملف خاص', fr: 'Fichier privé' }, plural: { ar: 'الملفات الخاصة', fr: 'Fichiers privés' } },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  upload: { staticDir: 'storage/private', mimeTypes: ['application/pdf'] },
  fields: [{ name: 'description', type: 'text', label: { ar: 'وصف', fr: 'Description' } }],
}
