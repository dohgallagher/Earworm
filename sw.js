// Network first, so updates arrive straight away; saved copy when offline.
const CACHE = 'earworm';
const FILES = ['./', 'index.html', 'style.css', 'pet.css', 'music.js', 'feedback.js', 'app.js', 'listen.js', 'pet.js', 'progress.js', 'sync.js', 'vexflow.js', 'lexend.woff2', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
