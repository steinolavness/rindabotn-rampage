// Rindabotn Rampage – service worker: precache av alle filer, cache-først, offline-navigasjon. Relative stiar (GitHub Pages i undermappe).
const CACHE_VERSION = 'rindabotn-rampage-v4';
const PRECACHE = [
  './', './index.html', './manifest.webmanifest',
  './js/data.js', './js/engine.js', './js/view.js', './js/audio.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('rindabotn-rampage-') && n !== CACHE_VERSION).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(req, { cacheName: CACHE_VERSION, ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch (err) {
      if (req.mode === 'navigate') { const idx = await caches.match('./index.html', { cacheName: CACHE_VERSION }); if (idx) return idx; }
      throw err;
    }
  })());
});
