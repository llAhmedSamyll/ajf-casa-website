import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

const filled = (v: unknown) => typeof v === 'string' && v.trim() !== ''

/** Nothing goes public in one language only: publishing needs the field in Arabic and in French. */
export const requireBothLanguages =
  (field: string): CollectionBeforeChangeHook =>
  async ({ data, originalDoc, req, collection }) => {
    if (!(data.published ?? originalDoc?.published)) return data

    const stored = originalDoc?.id
      ? ((await req.payload.findByID({ collection: collection.slug as never, id: originalDoc.id, locale: 'all', depth: 0, req: { ...req, query: {} } as never })) as Record<string, any>)
      : undefined
    const values: Record<string, unknown> = { ...stored?.[field] }
    if (req.locale && req.locale !== 'all' && data[field] !== undefined) values[req.locale] = data[field]

    if (!filled(values.ar) || !filled(values.fr))
      throw new ValidationError({
        errors: [{
          path: 'published',
          message: 'قبل النشر: احفظ بدون نشر، ثم املأ النسختين العربية والفرنسية. / Avant de publier, remplissez l’arabe et le français.',
        }],
      })
    return data
  }
