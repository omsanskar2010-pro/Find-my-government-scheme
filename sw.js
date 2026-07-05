/* Find My Government Scheme -- service worker
   Real, free, permanent offline support:
   - The app shell (index.html, icons) is cached so the site opens even with
     no internet connection.
   - schemes.json is "network first" -- it always tries to fetch the latest
     live data first (so new schemes show up immediately), and only falls
     back to the last cached copy if the visitor is offline.
   Bump CACHE_NAME whenever you change index.html so old caches get replaced. */
const CACHE_NAME = 'fmgs-cache-v1';
const APP_SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Network-first for the live scheme data, so updates are seen immediately.
  if (url.pathname.endsWith('schemes.json')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first for everything else (app shell, CDN scripts), falling back to network.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).catch(() => cached))
  );
});
