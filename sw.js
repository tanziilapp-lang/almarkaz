/* عامل الخدمة: يفتح التطبيق فوراً من الذاكرة (حتى بلا إنترنت أو بشبكة بطيئة)
   ويحدّث نفسه بالخلفية — ولما ينزل إصدار جديد تطلع بالتطبيق بطاقة «تحديث جديد جاهز».
   مهم: غيّر VERSION مع كل إصدار جديد حتى يوصل التحديث للأجهزة. */
const VERSION = '1.6.0-update-install';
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
      const oldText = cached ? cached.clone().text() : null;
      const update = fetch('./index.html', { cache: 'no-store' }).then(async r => {
        if (!r.ok) return r;
        const fresh = r.clone(); await cache.put('./index.html', r.clone());
        // نسخة أحدث على نفس الرابط؟ نبلّغ الصفحة حتى تعرض «تحديث جديد جاهز»
        if (oldText && (await oldText) !== (await fresh.text())) {
          const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(c => c.postMessage({ type: 'update-ready' }));
        }
        return r;
      });
      if (cached) { e.waitUntil(update.catch(() => {})); return cached; }
      try { return await withTimeout(update, 10000); } catch (err) { return (await cache.match('./')) || new Response('<meta charset="utf-8"><p dir="rtl" style="font-family:sans-serif;padding:24px">تعذّر الاتصال. افتح التطبيق مرة أخرى عند توفر الإنترنت.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
    })());
    return;
  }
  e.respondWith(caches.match(req).then(m => m || withTimeout(fetch(req), 15000).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
});

/* ---------- التنبيهات: الضغط على الإشعار يفتح صفحة المواعيد ---------- */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './#feat-due', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.focus(); if ('navigate' in c) c.navigate(url).catch(() => {}); return; } }
    return self.clients.openWindow(url);
  }));
});
/* ---------- فحص المواعيد بالخلفية (بدون إنترنت) حيث يدعم الجهاز ---------- */
self.addEventListener('periodicsync', e => { if (e.tag === 'due-check') e.waitUntil(dueCheck().catch(() => {})); });
const TZ = 180 * 60000, DAYMS = 86400000;
const dayStart = ms => { const d = new Date(ms + TZ); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - TZ; };
function monthAdd(ms, n) { const d = new Date(ms + TZ); const t = d.getUTCMonth() + n; const y = d.getUTCFullYear() + Math.floor(t / 12), m = ((t % 12) + 12) % 12; const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return Date.UTC(y, m, Math.min(d.getUTCDate(), dim)) - TZ; }
function getAll(db, s) { return new Promise((res, rej) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function dueCheck() {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('almarkaz-almali'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const [meta, debts, pays] = await Promise.all([getAll(db, 'meta'), getAll(db, 'debts'), getAll(db, 'payments')]);
  const s = meta.find(m => m.id === 'settings') || {}; if (!s.remindOn) return;
  const lead = s.remindDays ?? 1; const today = dayStart(Date.now());
  for (const d of debts) {
    if (d.deletedAt) continue;
    const paid = pays.filter(p => p.debtId === d.id).reduce((a, p) => a + p.amount, 0); const rem = d.amount - paid; if (rem <= 0) continue;
    let due = (s.dueMap || {})[d.id] || null; const pl = (s.plans || {})[d.id];
    if (pl && pl.n) { const each = Math.ceil(d.amount / pl.n); const k = Math.min(pl.n - 1, Math.floor(paid / each)); const ins = monthAdd(pl.start, k); due = due ? Math.min(due, ins) : ins; }
    if (!due) continue;
    const days = Math.round((dayStart(due) - today) / DAYMS); if (days > lead || days < -60) continue;
    const title = days < 0 ? 'دين متأخر: ' + d.name : days === 0 ? 'موعد سداد اليوم: ' + d.name : 'موعد سداد قريب: ' + d.name;
    await self.registration.showNotification(title, { body: 'المتبقي ' + rem.toLocaleString('en-US') + ' د.ع', tag: 'due-' + d.id, icon: 'icon-192.png', lang: 'ar', dir: 'rtl', data: { url: './#feat-due' } });
  }
}
