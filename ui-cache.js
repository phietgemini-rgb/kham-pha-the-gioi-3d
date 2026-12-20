// Only public artwork is eligible. Never retain speech, keys, HTML or card data.
const cacheName = 'earth-public-art-v43';
const limit = 10_000_000;
let queued = Promise.resolve();
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('earth-public-art-') && k !== cacheName).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.destination !== 'image') return;
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || url.search) return;
  const flag = url.hostname === 'flagcdn.com' && /^\/w(20|40|80|160|320)\/[a-z]{2}\.png$/.test(url.pathname);
  const texture = url.hostname === 'unpkg.com' && /^\/three-globe\/example\/img\/earth-(blue-marble\.jpg|topology\.png)$/.test(url.pathname);
  if (!flag && !texture) return;
  const load = async () => {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(url.href);
    if (hit) return hit;
    const result = await fetch(url.href, { credentials:'omit', referrerPolicy:'no-referrer', mode:'cors' });
    if (!result.ok || !result.headers.get('Content-Type')?.startsWith('image/')) throw Error('Image unavailable');
    const copy = result.clone();
    queued = queued.then(async () => {
      if (await cache.match(url.href)) return;
      const size = (await copy.blob()).size;
      const counter = new URL('cache-byte-count', self.registration.scope).href;
      const total = Number(await (await cache.match(counter))?.text() || 0);
      if (size + total > limit) return;
      await cache.put(counter, new Response(String(total + size)));
      await cache.put(url.href, result.clone());
    }).catch(() => {});
    await queued;
    return result;
  };
  event.respondWith(load().catch(() => fetch(request)));
});
