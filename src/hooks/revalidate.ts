import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/** The public site is cached; any published change refreshes it at once instead of after the timer. */
export function refreshSite() {
  try {
    revalidatePath('/', 'layout')
  } catch {
    // Outside a Next.js request (migrations, scripts): nothing is cached there.
  }
}

export const revalidateDoc: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  if (doc?.published || previousDoc?.published || doc?.mimeType) refreshSite()
  return doc
}
export const revalidateDeleted: CollectionAfterDeleteHook = ({ doc }) => {
  refreshSite()
  return doc
}
export const revalidateGlobal: GlobalAfterChangeHook = ({ doc }) => {
  refreshSite()
  return doc
}
