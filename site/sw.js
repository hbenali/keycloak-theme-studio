// Keycloak Theme Studio service worker: lets the studio open offline and install as an app.
// Same-origin GETs only. The app shell is precached; everything else (preview snapshots, docs, data) is cached the first
// time it is used and refreshed in the background on every visit (stale-while-revalidate), so a deploy reaches
// visitors on their next load without a version bump.
const CACHE = 'kts-v1';
const SHELL = [
  './', 'index.html', 'studio.css', 'manifest.json', 'favicon.svg',
  'js/boot.js', 'js/pwa.js', 'js/app.js', 'js/theme.js', 'js/zip.js', 'js/image.js', 'js/drafts.js', 'js/i18n.js',
  'fonts/big-shoulders-latin-wght.woff2', 'fonts/newsreader-latin-wght.woff2',
  'fonts/newsreader-italic-latin-wght.woff2', 'fonts/jetbrains-mono-latin-wght.woff2',
  'data/versions.json', '404.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(handle(req, event));
});

async function handle(req, event) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
  // bypass the HTTP cache (GitHub Pages sends max-age=600) so a deploy is never hidden behind it
  const refresh = fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  });
  if (hit) {
    event.waitUntil(refresh.catch(() => {}));
    return hit;
  }
  try {
    return await refresh;
  } catch {
    if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
    return Response.error();
  }
}
