/* ELECTRO WADIA — lightweight service worker.
 * - App shell & hashed assets cached for speed and offline use.
 * - Never caches /admin, API calls (Supabase) or any cross-origin request.
 * The cache version is stamped at build time by scripts/postbuild.mjs.
 */
const VERSION = '__BUILD_ID__'
const STATIC_CACHE = `ew-static-${VERSION}`
const PAGES_CACHE = `ew-pages-${VERSION}`
const PRECACHE = [
  '/', '/offline.html', '/manifest.webmanifest', '/favicon.ico', '/icons/icon-192.png',
  '/branding/logo-light.webp', '/branding/logo-dark.webp',
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ew-') && !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

const isPrivate = (url) => url.pathname.startsWith('/admin')

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  // Only same-origin public resources. Supabase/API and other origins go straight to the network.
  if (url.origin !== self.location.origin || isPrivate(url)) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(PAGES_CACHE).then((c) => c.put(req, copy))
          }
          return res
        })
        .catch(async () => (await caches.match(req)) || (await caches.match('/')) || caches.match('/offline.html')),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    // Content-hashed files: cache-first, immutable.
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(STATIC_CACHE).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  if (/\.(png|svg|webp|avif|jpg|jpeg|ico|woff2?)$/.test(url.pathname) || url.pathname === '/manifest.webmanifest') {
    // Stale-while-revalidate for public static files.
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req)
        const network = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone())
            return res
          })
          .catch(() => hit)
        return hit || network
      }),
    )
  }
})
