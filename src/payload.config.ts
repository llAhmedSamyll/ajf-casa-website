import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { ar } from '@payloadcms/translations/languages/ar'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { News, Opportunities, Pages, Partners, Projects } from './collections/content.ts'
import { Applications } from './collections/Applications.ts'
import { AuditLogs } from './collections/AuditLogs.ts'
import { Media, PrivateFiles, VolunteerFiles } from './collections/files.ts'
import { Volunteers } from './collections/Volunteers.ts'
import { Users } from './collections/Users.ts'
import { DonationSettings } from './globals/DonationSettings.ts'
import { SiteSettings } from './globals/SiteSettings.ts'
import { VolunteerSettings } from './globals/VolunteerSettings.ts'
import {
  applyEndpoint, attendanceCloseEndpoint, attendanceEventsEndpoint, attendanceScanEndpoint, dailyJobEndpoint,
  changePasswordEndpoint, deleteAccountEndpoint, membershipDecisionEndpoint, myPassEndpoint, requestEditEndpoint, volunteerConfigEndpoint, withdrawEndpoint,
} from './endpoints/volunteer.ts'
import { resendAdapter } from './lib/mail.ts'
import { readEnv } from './lib/env.ts'
import { storagePlugins } from './lib/storage.ts'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const { useS3 } = readEnv()

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  secret: process.env.PAYLOAD_SECRET || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: ' | AJF CASA' },
    components: {
      views: {
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
        scan: { Component: '/components/admin/ScanView#ScanView', path: '/scan' },
        membership: { Component: '/components/admin/MembershipView#MembershipView', path: '/membership' },
      },
      afterNavLinks: ['/components/admin/ScanNavLink#ScanNavLink'],
    },
  },
  i18n: { supportedLanguages: { ar, fr }, fallbackLanguage: 'ar' },
  localization: {
    locales: [{ code: 'ar', label: 'العربية', rtl: true }, { code: 'fr', label: 'Français' }],
    defaultLocale: 'ar',
    fallback: false,
  },
  collections: [
    Pages, Projects, Opportunities, News, Partners,
    { ...Volunteers, endpoints: [changePasswordEndpoint, deleteAccountEndpoint, requestEditEndpoint, membershipDecisionEndpoint] },
    { ...Applications, endpoints: [applyEndpoint, withdrawEndpoint, myPassEndpoint] },
    Media, VolunteerFiles, PrivateFiles, Users, AuditLogs,
  ],
  endpoints: [volunteerConfigEndpoint, attendanceEventsEndpoint, attendanceScanEndpoint, attendanceCloseEndpoint, dailyJobEndpoint],
  email: resendAdapter(),
  globals: [SiteSettings, DonationSettings, VolunteerSettings],
  editor: lexicalEditor(),
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
      // Small per-instance pool: serverless runs many instances; the provider's pooler does the rest.
      max: Number(process.env.DATABASE_POOL_MAX || 5),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    push: false,
  }),
  plugins: storagePlugins(useS3),
  sharp,
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  upload: { limits: { fileSize: 15_000_000 } },
})
