'use client'
import { useTranslation } from '@payloadcms/ui'
import type { ReactNode } from 'react'

import { FileViewerHost } from '../FileViewer.tsx'
import { SafePart } from './SafePart.tsx'

/**
 * Admin-wide provider: every photo, identity copy, member file, form or other private file opened in
 * the dashboard shows in the full-screen in-page viewer — including the links Payload renders itself
 * on upload fields — so the team never lands in a new tab.
 */
export function AdminFileViewer({ children }: { children?: ReactNode }) {
  const { i18n } = useTranslation()
  return (
    <>
      {children}
      <SafePart quiet><FileViewerHost lang={i18n.language === 'fr' ? 'fr' : 'ar'} intercept /></SafePart>
    </>
  )
}
