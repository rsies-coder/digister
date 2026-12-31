// Cache only DigiSter files, scoped to this repository. Prefer fresh versions.
const scope = self.registration.scope;
const prefix = 'digister-pages:' + scope + ':';
const cacheName = prefix + 'v1';
const indexURL = new URL('index.html', scope).href;
const startURL = new URL('./', scope).href;
const assets = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png']
  .map(path => new URL(path, scope).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === startURL ? indexURL : url.href;
  if (!assets.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request, {cache:'no-cache'});
      if (response.ok && !response.redirected) await cache.put(key, response.clone());
      return response;
    } catch (error) {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
