/* SoloxEmpire service worker — private personal use */
const CACHE = 'soloxempire-v17';
const SHELL = [
  './',
  './index.html'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // App pages: network first, cached shell as offline fallback.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
          return response;
        })
        .catch(function () {
          return caches.match(event.request).then(function (response) { return response || caches.match('./index.html'); });
        })
    );
    return;
  }

  // Daily snapshot + brief: always try network first so edits appear immediately.
  const livePaths = ['/data.json', '/data-today.json', '/api/brief'];
  if (livePaths.indexOf(url.pathname) !== -1) {
    const relativePath = './' + url.pathname.slice(1);
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(function (cache) { cache.put(relativePath, copy); });
          }
          return response;
        })
        .catch(function () { return caches.match(relativePath); })
    );
    return;
  }

  // Static assets: cache first, refresh in background.
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      const network = fetch(event.request).then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return response;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
