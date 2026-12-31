/* Service worker: the installed game starts at once and without internet.
   Answers from the cache first and refreshes it in the background, so a new version shows at the next start. */
const CACHE = 'plexi-v2';
const FONT = 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-512-maskable.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })));
  try {                                                // the lettering is a nicety: the game installs without it too
    const css = await fetch(FONT), text = await css.clone().text();
    await c.put(FONT, css);
    await c.addAll([...new Set([...text.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))]);
  } catch {}
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('plexi-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (u.origin !== location.origin) {
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.match(q.url).then(hit => hit || fetch(q)));
    return;
  }
  const fresh = fetch(q).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(q, r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(q, { ignoreSearch: q.mode === 'navigate' }).then(hit => hit || fresh.catch(async () => (q.mode === 'navigate' && await caches.match('./index.html')) || Response.error())));
});
