// Service worker for «معراج الإتقان».
// Same-origin files are fetched network-first with HTTP revalidation
// (`cache: 'no-cache'` → a cheap 304 when unchanged) and fall back to the
// cache offline, so an update is live on the next visit without renaming the
// cache or bumping a version. On a slow connection the cached copy is used
// after a short wait instead of leaving the page loading forever.
// Fonts and the icon CDN are cache-first; anything else is not intercepted.
const CACHE = 'miraj-itqan';
const PRECACHE = [
  './',
  './index.html',
  './v2/',
  './v2/index.html',
  './v2/css/base.css',
  './v2/css/browse.css',
  './v2/css/stage.css',
  './v2/js/data.js',
  './v2/js/fork.js',
  './v2/js/browse.js',
  './v2/js/stage.js',
  './v2/js/quiz.js',
  './v2/js/settings.js',
  './v2/js/mushaf-search.js',
  './v2/js/main.js',
  './classic.html',
  './css/app.css',
  './css/card.css',
  './js/boot.js',
  './js/app.js',
  './js/search.js',
  './js/card.js',
  './data/surahs.json',
  './quran_cache.json',
  './manifest.json',
  './app-icon.svg',
  './app-icon.jpg',
  './app-icon-192.png',
  './app-icon-512.png',
  './favicon.ico',
  './favicon-32x32.png',
  './header-emblem.svg',
  './header-emblem.png',
];
const CACHE_FIRST_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];
const NETWORK_TIMEOUT_MS = 5000;

self.addEventListener('install', event => {
  self.skipWaiting();
  // `reload` bypasses the HTTP cache so the precache is not a mix of old and new files.
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(PRECACHE.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  // Remove the per-version caches of the old service worker (miraj-itqan-v139…).
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function store(event, request, response) {
  const copy = response.clone();
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.put(request, copy))
    .catch(err => console.warn('Cache write failed:', request.url, err)));
}

function fromCache(request) {
  return caches.match(request, { ignoreSearch: true })
    .then(hit => hit || (request.mode === 'navigate' ? caches.match('./v2/index.html') : undefined));
}

function networkFirst(event) {
  const { request } = event;
  const network = fetch(request, { cache: 'no-cache' }).then(response => {
    if (response && response.ok) store(event, request, response);
    return response;
  });
  // Slow network: answer from cache after a timeout if a copy exists; the
  // network request keeps going and still refreshes the cache for next time.
  const slow = new Promise(resolve => setTimeout(resolve, NETWORK_TIMEOUT_MS)).then(() => fromCache(request));
  return Promise.race([network.catch(() => fromCache(request)), slow.then(hit => hit || network.catch(() => undefined))])
    .then(response => response || network.catch(() => fromCache(request)).then(r => r || Response.error()));
}

function cacheFirst(event) {
  const { request } = event;
  return caches.match(request).then(hit => hit || fetch(request).then(response => {
    if (response && (response.ok || response.type === 'opaque')) store(event, request, response);
    return response;
  }));
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(event));
  else if (CACHE_FIRST_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(event));
});
