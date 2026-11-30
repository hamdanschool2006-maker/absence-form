// بوابة المعلم: حفظ ملفات الواجهة في الجهاز
// الصفحة: تُجلب من الإنترنت أولًا (أحدث نسخة دائمًا)، وإن تأخر الاتصال أكثر من 4 ثوانٍ أو انقطع تُفتح النسخة المحفوظة
// الخطوط والأيقونات: من الجهاز مباشرة. طلبات الخادم (رصد الغياب والبيانات) لا تُحفظ أبدًا.
const CACHE = 'bm-v1';
const PAGE = './index.html';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([PAGE, './icon.png', './apple-touch-icon.png', './manifest.webmanifest'])).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('bm-') === 0 && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function page(req) {
  const net = fetch(req.url.split('#')[0], { cache: 'no-cache', credentials: 'same-origin' }).then(r => {
    if (r && r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(PAGE, cp)); }
    return r;
  });
  const saved = caches.open(CACHE).then(c => c.match(PAGE));
  const late = new Promise(res => setTimeout(res, 4000)).then(() => saved);
  return Promise.race([net, late.then(r => r || net)]).then(r => r || net).catch(() => saved.then(r => r || net));
}
function fromCache(req) {
  return caches.open(CACHE).then(c => c.match(req, { ignoreSearch: req.url.indexOf('fonts.') < 0 }).then(hit => {
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    const base = self.registration.scope.replace(self.location.origin, '');
    if (u.pathname.indexOf(base) !== 0) return;
    const p = u.pathname.slice(base.length);
    if (req.mode === 'navigate' && (p === '' || p === 'index.html')) { e.respondWith(page(req)); return; }
    if (/^(icon\.png|apple-touch-icon\.png|manifest\.webmanifest)$/.test(p)) { e.respondWith(fromCache(req)); return; }
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(fromCache(req));
});
