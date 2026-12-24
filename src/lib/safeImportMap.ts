import { getFromImportMap } from 'payload/shared'
import type { ReactNode } from 'react'

type Provider = string | false | { path: string; exportName?: string } | null | undefined

/**
 * Every admin page is rendered inside the admin "providers". Payload renders nothing at all for a provider
 * that is missing from importMap.js, so one missing line turned the whole dashboard into a white page.
 * Here a missing provider is replaced by one that simply shows the page (only that provider's own feature
 * is lost) and the problem is written to the server log. scripts/check-importmap.mjs stops it before deployment.
 *
 * The map is completed in place on purpose: Payload keeps the map object it received first (from the page or
 * from the layout, whichever ran first) and reads the providers from that one, so a copy would be ignored.
 */
export function fillMissingProviders(importMap: Record<string, unknown>, providers: readonly Provider[] | undefined): void {
  for (const provider of providers ?? []) {
    if (!provider) continue
    if (getFromImportMap({ importMap: importMap as never, PayloadComponent: provider as never, schemaPath: '', silent: true })) continue
    const [path, name] = (typeof provider === 'string' ? provider : provider.path).split('#')
    const key = `${path}#${(typeof provider === 'object' && provider.exportName) || name || 'default'}`
    console.error(`[admin] provider "${key}" is missing from importMap.js; run "npm run generate:importmap" and redeploy.`)
    importMap[key] = PageOnly
  }
}

function PageOnly({ children }: { children?: ReactNode }) {
  return children ?? null
}
