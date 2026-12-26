import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

/** French addresses use French words; the pages live under the shared folder names. */
const frenchSegments: Record<string, string> = {
  'a-propos': 'about',
  domaines: 'domains',
  projets: 'projects',
  benevolat: 'volunteer',
  actualites: 'news',
  'faire-un-don': 'donate',
  partenaires: 'partners',
}

const nextConfig: NextConfig = {
  // Files the PDF downloads (membership form, certificate) read from disk: they must travel with those functions on the hosting.
  outputFileTracingIncludes: {
    '/forms/membership': ['./public/forms/ajf-casa-adhesion.pdf', './src/assets/IBMPlexSansArabic-Bold.ttf'],
    '/*/certificate/*/pdf': ['./public/certificates/ajf-casa-certificate.jpg', './src/assets/Cairo-Bold.ttf', './node_modules/dubai-font/dubai-font/fonts/Dubai-Bold.ttf'],
  },
  async headers() {
    const common = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // Directives that cannot break the site's own scripts, images or the YouTube player: no framing by
      // other sites, no <base> or plugin injection, forms post only to this site.
      { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
    ]
    return [
      // Browsers must always re-check the service worker, so a new version reaches everyone.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }, { key: 'Service-Worker-Allowed', value: '/' }] },
      // The camera is allowed only inside the admin (attendance scanner at /admin/scan).
      { source: '/((?!admin).*)', headers: [...common, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }] },
      { source: '/admin/:path*', headers: [...common, { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' }] },
      { source: '/admin', headers: [...common, { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' }] },
    ]
  },
  async rewrites() {
    return Object.entries(frenchSegments).map(([fr, folder]) => ({ source: `/fr/${fr}/:path*`, destination: `/fr/${folder}/:path*` }))
  },
  async redirects() {
    // An English folder name under /fr goes to its French address, so each page has one URL.
    return Object.entries(frenchSegments).map(([fr, folder]) => ({ source: `/fr/${folder}/:path*`, destination: `/fr/${fr}/:path*`, permanent: true }))
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
