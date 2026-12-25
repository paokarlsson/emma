// Service worker: sparar hela appen så att den fungerar offline.
//
// VERSION skrivs av `npm run build` och ändras när något innehåll ändras. Då
// skiljer sig sw.js från förra versionen, och webbläsaren installerar den nya.
const VERSION = '83de6bafad96';
importScripts(`precache.js?v=${VERSION}`);

// Andra appar på samma domän har egna cacher. Bara våra egna gamla rensas.
const PREFIX = 'emma-pluggkort-';
const CACHE = `${PREFIX}${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // cache: 'reload' hämtar från servern och inte ur webbläsarens vanliga
      // cache, som annars kan ge filer från förra versionen.
      .then((cache) => cache.addAll(['./', ...self.PRECACHE_FILES].map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((hit) => hit || fetch(event.request)),
  );
});
