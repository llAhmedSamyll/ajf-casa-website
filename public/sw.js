/*
 * AJF CASA service worker. Pages are never stored: every page comes from the network, so accounts,
 * forms, the donation page and the admin are never kept on the device. Only public static files
 * and the offline page are cached. Raise VERSION when offline.html or the logo changes.
 */
const VERSION = 'v2'
const SHELL = `ajf-shell-${VERSION}`
const ASSETS = `ajf-assets-${VERSION}`
const PRECACHE = ['/offline.html', '/brand/mark.webp', '/brand/logo-full.webp', '/icons/icon-192.png']
const MAX_ASSETS = 150

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ajf-') && k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function store(request, response) {
  const cache = await caches.open(ASSETS)
  await cache.put(request, response)
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map((k) => cache.delete(k)))
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname
  // Admin, API and member files are left entirely to the browser.
  if (/^\/(admin|api|member)(\/|$)/.test(path)) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
    return
  }

  const hashed = path.startsWith('/_next/static/') // file name changes with the content
  if (!hashed && !/^\/(brand|fonts|icons)\//.test(path)) return
  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit && hashed) return hit
      const fresh = fetch(request).then((response) => {
        if (response.ok) event.waitUntil(store(request, response.clone()))
        return response
      })
      if (!hit) return fresh
      event.waitUntil(fresh.catch(() => null))
      return hit
    }),
  )
})
