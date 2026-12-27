/* The Sculpt Project — offline cache for the app shell. User data lives in localStorage/IndexedDB, never here. */
const CACHE = 'sculpt-v9';
const SHELL = ['./', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'icon.svg',
  'js/util.js', 'js/data.js', 'js/store.js', 'js/nutrition.js', 'js/engine.js', 'js/analytics.js', 'js/charts.js', 'js/ui.js', 'js/app.js',
  'js/views/shared.js', 'js/views/home.js', 'js/views/nutrition.js', 'js/views/recipes.js', 'js/views/menu.js', 'js/views/prep.js', 'js/views/grocery.js',
  'js/views/training.js', 'js/views/progress.js', 'js/views/recovery.js', 'js/views/coach.js', 'js/views/settings.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // network first so updates arrive, cache fallback for offline
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  }
});
