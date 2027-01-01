// Opens straight from the saved copy, so a weak signal or none makes no difference. Each time the app opens, a fresh copy is
// fetched in the background. All the files are swapped together, and the page is told, so an old file never meets a new one.
const CACHE = 'earworm';
const FILES = ['./', 'index.html', 'style.css', 'pet.css', 'music.js', 'feedback.js', 'beat.js', 'app.js', 'listen.js', 'roll.js', 'pet.js', 'progress.js', 'sync.js', 'vexflow.js', 'lexend.woff2', 'piano.mp3', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const fresh = f => fetch(new Request(f, { cache: 'no-cache', signal: AbortSignal.timeout(60000) })).then(r => { if (!r.ok) throw new Error(f); return r; });
const same = async (a, b) => { const [x, y] = await Promise.all([a, b].map(async r => new Uint8Array(await r.clone().arrayBuffer()))); return x.length === y.length && x.every((v, i) => v === y[i]); };
let busy = null;
async function update() {
  const c = await caches.open(CACHE), got = await Promise.all(FILES.map(fresh)), old = await Promise.all(FILES.map(f => c.match(f)));
  const changed = (await Promise.all(FILES.map(async (f, i) => old[i] && await same(old[i], got[i]) ? -1 : i))).filter(i => i >= 0);
  if (!changed.length) return;
  await Promise.all(changed.map(i => c.put(FILES[i], got[i])));
  (await self.clients.matchAll()).forEach(p => p.postMessage('updated'));
}
self.addEventListener('install', e => e.waitUntil(update().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.waitUntil(busy = busy || update().catch(() => {}).then(() => { busy = null; }));
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
