import { notFound, permanentRedirect } from 'next/navigation'

import { href, isLang } from '@/site/i18n'
import type { PageProps } from '@/site/seo'

/** Former short address of written pages: links already shared keep working. */
export default async function OldPageAddress({ params }: PageProps<{ slug: string }>) {
  const { lang, slug } = await params
  if (!isLang(lang)) notFound()
  permanentRedirect(href(lang, 'page', decodeURIComponent(slug)))
}
