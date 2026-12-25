import config from '@payload-config'
import '@payloadcms/next/css'
import '../fonts.css'
import '../ui.css'
import './admin.css'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import type { ServerFunctionClient } from 'payload'
import type { ReactNode } from 'react'

import { fillMissingProviders } from '../../lib/safeImportMap.ts'
import { importMap } from './admin/importMap.js'

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({ ...args, config, importMap })
}

export default async function Layout({ children }: { children: ReactNode }) {
  // One missing provider must never blank the whole dashboard.
  fillMissingProviders(importMap, (await config).admin?.components?.providers as never)
  return <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>{children}</RootLayout>
}
