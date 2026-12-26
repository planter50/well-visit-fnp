// Network first, so updates arrive right away. The saved copy is used when offline.
const C = 'well-visit-fnp-1', N = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const FILES = ['./', 'privacy.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...['app', 'views', 'widgets', 'quizui', 'engine', 'data', 'store', 'gen', 'rng', 'parse', 'topics', 'ui', 'native', 'sound'].map(f => `js/${f}.js`), 'data/ref.txt', 'data/cards.txt', 'data/cases.txt', ...N.map(n => `data/lessons/u${n}.txt`), ...N.map(n => `data/questions/q${n}.txt`), 'fonts/gabarito-latin-wght-normal.woff2', 'fonts/figtree-latin-wght-normal.woff2', 'fonts/figtree-latin-wght-italic.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('well-visit-fnp') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const x = r.clone(); caches.open(C).then(c => c.put(e.request, x)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
