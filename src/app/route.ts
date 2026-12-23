import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { defaultLang, isLang, LANG_COOKIE } from '@/site/i18n'

/** "/" opens the language chosen last time, else French for French-only browsers, else Arabic. */
export async function GET() {
  const saved = (await cookies()).get(LANG_COOKIE)?.value
  if (isLang(saved)) redirect(`/${saved}`)
  const accept = (await headers()).get('accept-language') ?? ''
  const prefersFrench = /^\s*fr\b/i.test(accept) && !/\bar\b/i.test(accept)
  redirect(`/${prefersFrench ? 'fr' : defaultLang}`)
}
