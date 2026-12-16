/* Urban Lilli: Offline-Speicher. Holt immer zuerst die neueste Version aus dem Netz
   und nimmt nur bei fehlendem Netz die gespeicherte Kopie. */
const CACHE = 'urban-lilli-v7';
const FILES = ['./', './index.html', './inhalt.json', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  const key = u.pathname.endsWith('/') ? new Request(u.origin + u.pathname) : new Request(u.origin + u.pathname);
  const fromCache = () => caches.open(CACHE).then(c => c.match(key)).then(m => m || caches.match('./index.html'));
  e.respondWith(new Promise(resolve => {
    let done = false;
    const timer = setTimeout(() => { fromCache().then(m => { if (m && !done) { done = true; resolve(m); } }); }, 6000);
    fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(key, cp)); }
      if (!done) { done = true; clearTimeout(timer); resolve(res); }
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then(m => { if (!done) { done = true; resolve(m || Response.error()); } });
    });
  }));
});
