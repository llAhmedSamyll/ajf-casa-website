import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import type { AdminViewServerProps } from 'payload'

import { hasRole } from '../../lib/access.ts'
import { ScanClient } from './ScanClient.tsx'

/** /admin/scan — attendance scanner for admins and volunteer managers. */
export function ScanView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const lang = req.i18n.language === 'fr' ? 'fr' : 'ar'
  const allowed = hasRole(req.user, 'admin', 'volunteerManager')
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={req.payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      viewActions={req.payload.config.admin.components?.actions}
      user={req.user || undefined}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>
        {allowed ? <ScanClient lang={lang} /> : <p>{lang === 'fr' ? 'Réservé aux administrateurs et responsables bénévoles.' : 'مخصص للمدير ومسؤول التطوع.'}</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
