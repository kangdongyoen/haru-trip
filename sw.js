/* HARU TRIP service worker: 앱 셸 캐시 + 오프라인 대응 */
const CACHE_NAME = 'haru-trip-v1.1.2';
const APP_SHELL = [
  './',
  './index.html',
  './css/style.css?v=1.1.2',
  './js/config.js?v=1.1.2',
  './js/data-cities.js?v=1.1.2',
  './js/planner.js?v=1.1.2',
  './js/data-places.js?v=1.1.2',
  './js/app.js?v=1.1.2',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') { return; }
  const url = new URL(req.url);
  /* 외부 API(Cloudflare Worker의 실시간 장소 정보)는 서비스 워커가 가로채지 않고 네트워크로 바로 보낸다 */
  if (url.origin !== self.location.origin) { return; }

  /* 페이지 이동은 네트워크 우선, 실패 시 캐시된 index.html */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  /* 정적 자산은 캐시 우선, 없으면 네트워크 후 캐시 */
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) { return cached; }
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
