// Lets the website open without internet. Only registered when the kiosk's owner has
// turned "Works without internet" on; src/services/offlineSync.ts fills the cache.
// Online, pages always come from the internet, so a new version is never held back.
const BASE = new URL('./', self.location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const kept = async req => (await caches.open('gadigo-app')).match(req);
const fromNet = req => new Promise((ok, fail) => {
  setTimeout(() => fail(new Error('slow')), 5000);
  fetch(req).then(ok, fail);
});

self.addEventListener('fetch', e => {
  const { request: r } = e;
  if (r.method !== 'GET' || !r.url.startsWith(BASE) || r.url.startsWith(`${BASE}classic`)) return;
  if (r.mode === 'navigate') {
    e.respondWith(fromNet(r).catch(async () => (await kept(BASE)) ?? fetch(r)));
  } else if (r.url.startsWith(`${BASE}_expo/`) || r.url.startsWith(`${BASE}assets/`)) {
    e.respondWith(kept(r).then(hit => hit ?? fetch(r)));   // names carry a hash: never stale
  }
});
