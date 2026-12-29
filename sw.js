'use strict';
// Keeps the app itself available without a connection. Saved trips and maps are handled in offline.js.
const CACHE = 'atlas-app';
const OWN = ['./', 'style.css', 'config.js', 'places.js', 'suggest.js', 'directions.js', 'export.js', 'offline.js', 'sample.js', 'app.js', 'manifest.webmanifest', 'icon-192.png'];
const LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
const FONT = 'https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800&display=swap';
const FIXED = /^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;   // never change once published

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll([...OWN.map(u => new Request(u, { cache: 'reload' })), ...LIBS]);
  try {   // nice to have: without it the system font is used
    const css = await fetch(FONT);
    await cache.put(FONT, css.clone());
    await cache.addAll([...new Set((await css.text()).match(/https:\/\/fonts\.gstatic\.com[^)]+/g) || [])]);
  } catch {}
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  if (FIXED.test(request.url)) {
    e.respondWith((async () => {
      const hit = await caches.match(request.url);
      if (hit) return hit;
      const r = await fetch(request);
      if (r.ok) (await caches.open(CACHE)).put(request.url, r.clone());
      return r;
    })());
  } else if (new URL(request.url).origin === location.origin) {
    // Newest version when there is a signal, the saved one when there isn't or it is too slow.
    e.respondWith((async () => {
      const cache = await caches.open(CACHE), key = request.mode === 'navigate' ? './' : request;
      const live = fetch(request).then(async r => { if (r.ok) await cache.put(key, r.clone()); return r; });
      const slow = new Promise(r => setTimeout(r, 4000)).then(() => cache.match(key, { ignoreSearch: true }));
      try { return await Promise.race([live, slow]) || await live; }
      catch { return await cache.match(key, { ignoreSearch: true }) || Response.error(); }
    })());
  }
});
