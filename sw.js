/* عامل الخدمة: يفتح التطبيق فوراً من الذاكرة (حتى بلا إنترنت أو بشبكة بطيئة)
   ويحدّث نفسه بالخلفية — التحديث يظهر في الفتحة التالية */
const VERSION = '1.1.0-7049479c';
const CACHE = 'almarkaz-' + VERSION;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./fonts/plex-arabic-400.woff2", "./fonts/plex-arabic-500.woff2", "./fonts/plex-arabic-600.woff2", "./fonts/plex-arabic-700.woff2", "./fonts/plex-latin-400.woff2", "./fonts/plex-latin-500.woff2", "./fonts/plex-latin-600.woff2", "./fonts/plex-latin-700.woff2"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('almarkaz-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function withTimeout(p, ms) { return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); }); }
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // لا نتدخل بأي طلب خارجي
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match('./index.html');
      const update = fetch('./index.html', { cache: 'no-store' }).then(r => { if (r.ok) cache.put('./index.html', r.clone()); return r; });
      if (cached) { e.waitUntil(update.catch(() => {})); return cached; }
      try { return await withTimeout(update, 10000); } catch (err) { return (await cache.match('./')) || new Response('<meta charset="utf-8"><p dir="rtl" style="font-family:sans-serif;padding:24px">تعذّر الاتصال. افتح التطبيق مرة أخرى عند توفر الإنترنت.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
    })());
    return;
  }
  e.respondWith(caches.match(req).then(m => m || withTimeout(fetch(req), 15000).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
});
