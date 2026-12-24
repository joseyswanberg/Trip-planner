/* Keeps the app opening without a signal. The plan itself is cached by Firestore. */
const CACHE = 'planner-v1';
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const CORE = ['./', 'manifest.json', 'icon.png', FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const keep = (req, res) => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    /* always ask for the newest page when online, saved page when not */
    e.respondWith(fetch(request, { cache: 'no-cache' }).then(r => keep('./', r)).catch(() => caches.match('./')));
  } else if (url.href.startsWith(FB) || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com' || url.origin === location.origin) {
    e.respondWith(caches.match(request).then(hit => hit || fetch(request).then(r => keep(request, r))));
  }
});
