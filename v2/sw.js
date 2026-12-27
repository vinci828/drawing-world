// 그림 월드 2 오프라인·업데이트 담당 (원본과 다른 캐시 이름 gw2-)
// 와이파이가 있으면 항상 새 파일을 먼저 받고, 없으면 마지막으로 받아둔 파일로 실행한다.
const VERSION = 'v2-2026-12-27.3';
const CACHE = 'gw2-' + VERSION;
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gw2-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fromCache = async () => (await cache.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? cache.match('./index.html') : undefined) || Response.error();
    try {
      // 4초 안에 응답이 없으면 받아둔 파일로 바로 실행 (느린 와이파이 대비)
      const net = await Promise.race([fetch(req, {cache: 'no-store'}), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
      if (net && net.ok) { cache.put(req, net.clone()); return net; }
      return (await cache.match(req, {ignoreSearch: true})) || net;
    } catch (err) { return fromCache(); }
  })());
});
