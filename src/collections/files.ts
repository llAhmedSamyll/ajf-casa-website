import { APIError, type CollectionBeforeOperationHook, type CollectionConfig, type Field, type Where } from 'payload'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { compressUpload } from '../hooks/compressUpload.ts'
import { revalidateDeleted, revalidateDoc } from '../hooks/revalidate.ts'
import { adminOnly, contentTeam, hasRole, hiddenUnless, isVolunteer, mediaCreators } from '../lib/access.ts'
import { compressImage } from '../lib/compressImage.ts'
import { privateFileHeaders, volunteerFileDeleteAccess, volunteerFileReadAccess } from '../lib/privateFiles.ts'
import { getVolunteerRules } from '../globals/VolunteerSettings.ts'
import { groups } from './fields.ts'

/** Payload's own file name field, shown in lists with a thumbnail that never looks stuck. */
const fileName = { name: 'filename', type: 'text', label: { ar: 'اسم الملف', fr: 'Nom du fichier' }, admin: { components: { Cell: '/components/admin/Cells#FileCell' } } } as unknown as Field

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'صورة', fr: 'Image' }, plural: { ar: 'مكتبة الصور', fr: 'Médiathèque' } },
  admin: {
    group: groups.files,
    defaultColumns: ['filename', 'alt', 'createdAt'],
    description: {
      ar: 'لاختيار الجزء الذي يبقى ظاهرًا عند قصّ الصورة في البطاقات والواجهة: افتح الصورة ← زر «تعديل الصورة» (القلم) ← اسحب نقطة التركيز إلى الوجوه أو موضوع الصورة ← تطبيق ← حفظ.',
      fr: 'Pour choisir la partie visible quand la photo est recadrée (cartes, bandeaux) : ouvrez la photo > « Modifier l’image » (crayon) > placez le point focal sur les visages ou le sujet > Appliquer > Enregistrer.',
    },
  },
  access: { read: () => true, create: mediaCreators, update: contentTeam, delete: adminOnly },
  hooks: { beforeOperation: [compressUpload], afterChange: [revalidateDoc], afterDelete: [revalidateDeleted] },
  upload: {
    staticDir: 'storage/media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    crop: false,
    imageSizes: [{ name: 'card', width: 720, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 78 } } }],
    adminThumbnail: 'card',
  },
  fields: [
    {
      name: 'alt', type: 'text', localized: true, label: { ar: 'وصف الصورة', fr: 'Description de l’image' },
      admin: {
        components: { Cell: '/components/admin/Cells#AltCell' },
        description: { ar: 'جملة قصيرة تصف ما يظهر، مثل: «متطوعون يوزعون القفف في الحوز». يقرؤها المكفوفون ومحركات البحث. اكتبها بالعربية والفرنسية.', fr: 'Une phrase courte sur ce que l’on voit, par exemple « Des bénévoles distribuent des paniers à Al Haouz ». Lue par les personnes aveugles et les moteurs de recherche. À écrire en arabe et en français.' },
      },
    },
    fileName,
  ],
}

/** Photos become WebP under 1.5 MB without camera/GPS data; PDFs are kept as sent (max 4 MB). */
const compressVolunteerFile: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  const file = req.file
  if ((operation !== 'create' && operation !== 'update') || !file) return args
  if (file.mimetype === 'application/pdf') {
    if (file.size > 4_000_000) throw new APIError('PDF أكبر من 4 ميغابايت / PDF de plus de 4 Mo', 413)
    return args
  }
  const original = file.tempFilePath ? await readFile(file.tempFilePath) : file.data
  const data = await compressImage(original)
  req.file = { name: `${path.parse(file.name).name.replace(/[^A-Za-z0-9-]+/g, '-').slice(0, 40) || 'file'}.webp`, data, mimetype: 'image/webp', size: data.length }
  return args
}

/** Official form templates now; filled volunteer documents in a later phase. */
export const PrivateFiles: CollectionConfig = {
  slug: 'private-files',
  labels: { singular: { ar: 'ملف خاص', fr: 'Fichier privé' }, plural: { ar: 'الملفات الخاصة', fr: 'Fichiers privés' } },
  admin: { group: groups.files },
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  upload: { staticDir: 'storage/private', mimeTypes: ['application/pdf'], modifyResponseHeaders: privateFileHeaders },
  fields: [{ name: 'description', type: 'text', label: { ar: 'وصف', fr: 'Description' } }],
}

/**
 * Volunteers' own files (profile photo, ID copy): private bucket, never a public URL. Each download
 * passes this access check: the owner and the volunteer team (admins see ID copies; managers do not).
 */
export const VolunteerFiles: CollectionConfig = {
  slug: 'volunteer-files',
  labels: { singular: { ar: 'صورة أو وثيقة شخصية', fr: 'Photo ou pièce personnelle' }, plural: { ar: 'صور ووثائق الأشخاص', fr: 'Photos et pièces des personnes' } },
  admin: { group: groups.accounts, defaultColumns: ['filename', 'kind', 'owner', 'createdAt'], hidden: hiddenUnless('admin', 'volunteerManager') },
  access: {
    create: ({ req }) => isVolunteer(req.user) || hasRole(req.user, 'admin', 'volunteerManager'),
    // Owner or the volunteer team only; enforced on every route that serves the file (lib/privateFiles.ts).
    read: ({ req }): boolean | Where => volunteerFileReadAccess(req.user),
    update: () => false,
    delete: ({ req }) => volunteerFileDeleteAccess(req.user),
  },
  hooks: {
    beforeOperation: [compressVolunteerFile],
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        if (isVolunteer(req.user)) data.owner = (req.user as { id: number }).id
        if (data.kind === 'idCopy' && !(await getVolunteerRules(req.payload)).collectNationalId)
          throw new APIError('رفع نسخة البطاقة غير مفعّل حاليًا. / L’envoi de la copie de CIN n’est pas activé.', 400)
        return data
      },
    ],
  },
  upload: { staticDir: 'storage/volunteer-files', mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], modifyResponseHeaders: privateFileHeaders },
  fields: [
    {
      name: 'kind', type: 'select', required: true, defaultValue: 'photo', label: { ar: 'النوع', fr: 'Type' },
      options: [
        { value: 'photo', label: { ar: 'صورة شخصية', fr: 'Photo' } },
        { value: 'idCopy', label: { ar: 'نسخة البطاقة الوطنية', fr: 'Copie CIN' } },
      ],
    },
    { name: 'owner', type: 'relationship', relationTo: 'volunteers', index: true, label: { ar: 'صاحب الملف', fr: 'Titulaire' }, admin: { readOnly: true } },
    fileName,
  ],
}
