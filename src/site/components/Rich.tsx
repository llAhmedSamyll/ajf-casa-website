import { RichText } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

/** Renders text written in the admin editor. Empty content renders nothing. */
export function Rich({ data }: { data?: unknown }) {
  const state = data as SerializedEditorState | null | undefined
  if (!state?.root?.children?.length) return null
  return <RichText data={state} className="prose" disableContainer={false} />
}
