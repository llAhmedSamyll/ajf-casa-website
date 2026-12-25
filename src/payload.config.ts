import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { ar } from '@payloadcms/translations/languages/ar'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig, type CollectionConfig } from 'payload'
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
  changePasswordEndpoint, confirmEmailEndpoint, deleteAccountEndpoint, mailTestEndpoint, membershipDecisionEndpoint, sendVerificationEndpoint, verifyEmailEndpoint, myPassEndpoint, requestEditEndpoint, volunteerConfigEndpoint, withdrawEndpoint,
} from './endpoints/volunteer.ts'
import { resendAdapter } from './lib/mail.ts'
import { readEnv } from './lib/env.ts'
import { storagePlugins } from './lib/storage.ts'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/** Every admin list also renders as cards on phones (same documents, same search/filter/sort); the table stays on computers. */
function withPhoneCards(collections: CollectionConfig[]): CollectionConfig[] {
  return collections.map((c) => ({
    ...c,
    admin: {
      ...c.admin,
      hideAPIURL: true, // developer tab, only confusing for the team
      components: { ...c.admin?.components, beforeListTable: [...(c.admin?.components?.beforeListTable ?? []), '/components/admin/ListCards#ListCards'] },
    },
  }))
}
const { useS3 } = readEnv()

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  secret: process.env.PAYLOAD_SECRET || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: ' | AJF CASA' },
    // Light for everyone, whatever the phone's own setting: one consistent look with the site.
    theme: 'light',
    // Local icon instead of Gravatar: no request about the team's e-mail addresses to an outside service.
    avatar: 'default',
    // Only registered at run time when S3 storage is configured (lib/storage.ts). Listed here so that
    // importMap.js always contains them, whatever the storage settings of the computer that generates it.
    dependencies: {
      mediaUploadHandler: { type: 'component', path: '/components/admin/MediaUploadHandler#MediaUploadHandler' },
      s3UploadHandler: { type: 'component', path: '@payloadcms/storage-s3/client#S3ClientUploadHandler' },
    },
    components: {
      views: {
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
        scan: { Component: '/components/admin/ScanView#ScanView', path: '/scan' },
        // Volunteers and members have separate pages (they are two different things; see lib/people.ts).
        volunteers: { Component: '/components/admin/PeopleViews#VolunteersView', path: '/volunteers' },
        membership: { Component: '/components/admin/PeopleViews#MembersView', path: '/membership' },
      },
      beforeNavLinks: ['/components/admin/ScanNavLink#PeopleNavLinks'],
      providers: ['/components/admin/AdminFileViewer#AdminFileViewer'],
      // "Dashboard home" button, same place on every admin page.
      actions: ['/components/admin/DashHomeButton#DashHomeButton'],
    },
  },
  i18n: { supportedLanguages: { ar, fr }, fallbackLanguage: 'ar' },
  localization: {
    locales: [{ code: 'ar', label: 'العربية', rtl: true }, { code: 'fr', label: 'Français' }],
    defaultLocale: 'ar',
    fallback: false,
  },
  // This order is the order of the side menu: volunteering, website content, images, registers, administration.
  collections: withPhoneCards([
    { ...Applications, endpoints: [applyEndpoint, withdrawEndpoint, myPassEndpoint] },
    Opportunities, Projects, News, Pages, Partners, Media, PrivateFiles,
    { ...Volunteers, endpoints: [changePasswordEndpoint, deleteAccountEndpoint, requestEditEndpoint, membershipDecisionEndpoint, verifyEmailEndpoint, sendVerificationEndpoint, confirmEmailEndpoint] },
    VolunteerFiles, Users, AuditLogs,
  ]),
  endpoints: [volunteerConfigEndpoint, attendanceEventsEndpoint, attendanceScanEndpoint, attendanceCloseEndpoint, dailyJobEndpoint, mailTestEndpoint],
  email: resendAdapter(),
  globals: [SiteSettings, DonationSettings, VolunteerSettings].map((g) => ({ ...g, admin: { ...g.admin, hideAPIURL: true } })),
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
