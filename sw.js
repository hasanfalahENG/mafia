/* حكم المافيا — يخزن التطبيق بالموبايل حتى يشتغل بدون انترنت.
 * All paths are relative, so it works inside a GitHub Pages sub-folder.
 * To ship an update: change VERSION, the old cache is then replaced. */
var VERSION = '1.0.0';
var CACHE = 'mafia-' + VERSION;
var CORE = './index.html';
var EXTRA = ['./', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    // The page itself must be cached; the other files are nice to have, so one missing file does not break offline mode.
    return cache.add(new Request(CORE, { cache: 'reload' })).then(function () {
      return Promise.all(EXTRA.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { /* optional */ });
      }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mafia-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Opening the app: always answer from the phone, no waiting for the network.
  if (req.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(function (cache) {
      return cache.match(CORE).then(function (hit) {
        return hit || fetch(req).catch(function () { return cache.match('./'); });
      });
    }));
    return;
  }

  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      });
    });
  }));
});
