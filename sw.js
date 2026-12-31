// 一度開けば、電波のない畑や教室でも使えるようにする。つながるときは必ず最新版を取りに行く。
const NAME = 'hojo-v1';
const FILES = ['./', 'config.js', 'about.html', 'manifest.webmanifest', 'assets/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hojo-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  const net = async () => {
    const r = await fetch(e.request);
    if (r.ok || r.type === 'opaque') { const c = r.clone(); e.waitUntil(caches.open(NAME).then(x => x.put(e.request, c))); }
    return r;
  };
  const hit = () => caches.match(e.request, { ignoreSearch: !font });
  e.respondWith(font ? hit().then(r => r || net()) : net().catch(async () => (await hit()) || Response.error()));
});
