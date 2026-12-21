/* Mein Chaos — offline cache for the app shell. Conversations and saves live in localStorage, never here. */
const CACHE = 'mein-chaos-v4';
const SHELL = ['./', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'icon.svg', 'assets/axel-reference.webp',
  'js/util.js', 'js/store.js', 'js/german.js', 'js/afterdark.js', 'js/game.js', 'js/books-data.js', 'js/books-choices.js', 'js/books.js', 'js/scenarios.js', 'js/lab.js', 'js/voice.js', 'js/ai.js', 'js/gloss.js', 'js/phrasebook.js', 'js/translate.js',
  'js/ui.js', 'js/phone.js', 'js/views-game.js', 'js/views-books.js', 'js/views-lab.js', 'js/views-settings.js', 'js/app.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  }
});
