import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'جمعية شباب المستقبل — AJF CASA',
    short_name: 'AJF CASA',
    description: 'Association Jeunesse de Futur — Casablanca',
    // "/" opens the language chosen last time.
    start_url: '/',
    scope: '/',
    display: 'standalone',
    // White like the paper of the logo, so the launch screen shows no box around it.
    background_color: '#FFFFFF',
    theme_color: '#1B6B3D',
    lang: 'ar',
    dir: 'auto',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-432.png', sizes: '432x432', type: 'image/png', purpose: 'maskable' },
      // Full logo with its writing. Android builds the launch screen from the largest icon, and the
      // small home-screen icon from the sizes above (where the writing would be unreadable).
      { src: '/icons/logo-full-1024.png', sizes: '1024x1024', type: 'image/png' },
      { src: '/icons/logo-full-maskable-1024.png', sizes: '1024x1024', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
