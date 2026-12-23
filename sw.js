/* Lets the website open with weak or no internet. The newest version always wins when there is internet. */
const KEEP = 'ec-10', CORE = ['./', 'app.css', 'app.js', 'tap.js', 'words.js', 'seed.js', 'config.js', 'assets/logo.png', 'assets/e-media.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(KEEP).then((c) => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ec-') && k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/studio') || u.pathname.startsWith('/api') || u.pathname.startsWith('/files')) return;
  if (u.pathname.includes('/voice/')) return e.respondWith((async () => { // a recording never changes, so each one is downloaded once. iPhones ask for sound in parts.
    const c = await caches.open(KEEP); let r = await c.match(u.pathname); if (!r) { r = await fetch(u.pathname); if (r.status !== 200) return r; await c.put(u.pathname, r.clone()); }
    const part = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || ''); if (!part) return r;
    const b = await r.blob(), a = +part[1], z = Math.min(part[2] ? +part[2] : b.size - 1, b.size - 1); return new Response(b.slice(a, z + 1, 'audio/mpeg'), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } });
  })());
  e.respondWith((async () => {
    const c = await caches.open(KEEP), old = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return fresh;
    fresh.catch(() => {});
    return Promise.race([fresh.catch(() => old), new Promise((ok) => setTimeout(() => ok(old), 3500))]);
  })());
});
