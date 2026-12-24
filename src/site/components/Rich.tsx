import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { SerializedAutoLinkNode, SerializedLinkNode } from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { ReactNode } from 'react'

import { isExternalHref, safeLinkHref } from '../../lib/safeUrl.ts'

/**
 * Links from the editor go through safeLinkHref: unsafe schemes (javascript:, data:…) render as plain
 * text, and links that open a new tab or leave the site carry rel="noopener noreferrer".
 * Internal links keep the editor's previous behaviour ("#").
 */
function link(node: SerializedLinkNode | SerializedAutoLinkNode, children: ReactNode) {
  const fields = node.fields as { url?: string; newTab?: boolean; linkType?: string }
  const href = fields.linkType === 'internal' ? '#' : safeLinkHref(fields.url)
  if (!href) return <span>{children}</span>
  const external = isExternalHref(href)
  const newTab = Boolean(fields.newTab)
  return (
    <a href={href} target={newTab ? '_blank' : undefined} rel={newTab || external ? 'noopener noreferrer' : undefined}>
      {children}
    </a>
  )
}

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  link: ({ node, nodesToJSX }) => link(node as SerializedLinkNode, nodesToJSX({ nodes: (node as SerializedLinkNode).children })),
  autolink: ({ node, nodesToJSX }) => link(node as SerializedAutoLinkNode, nodesToJSX({ nodes: (node as SerializedAutoLinkNode).children })),
})

/** Renders text written in the admin editor. Empty content renders nothing. */
export function Rich({ data }: { data?: unknown }) {
  const state = data as SerializedEditorState | null | undefined
  if (!state?.root?.children?.length) return null
  return <RichText data={state} className="prose" disableContainer={false} converters={converters} />
}
