/* BEN2 Maker Lab: เก็บเว็บไว้ใช้ตอนไม่มีอินเทอร์เน็ต มีเน็ตให้ใช้ฉบับล่าสุดเสมอ */
const V = 'b6288b8c99', C = 'ben2ml-' + V, F = 'ben2ml-fonts';
const A = ['./', 'config.js', 'logo.svg', 'view3d.js?v=' + V, 'maker.js?v=' + V];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(A.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ben2ml-') && x !== C && x !== F).map(x => caches.delete(x)))).then(() => self.clients.claim())));
/* รอเครือข่ายไม่เกิน 4 วินาที แล้วใช้ฉบับในเครื่อง */
const net = (req, key) => new Promise((ok, no) => {
  const t = setTimeout(async () => { const r = await caches.match(key); if (r) ok(r); }, 4000);
  fetch(req).then(r => { clearTimeout(t); if (r.status >= 500) throw 0; ok(r); }).catch(async () => { clearTimeout(t); const r = await caches.match(key); r ? ok(r) : no(new TypeError('offline')); });
});
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), here = new URL('./', self.location);
  if (q.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(F).then(c => c.match(q).then(m => m || fetch(q).then(r => { if (r.ok || r.type === 'opaque') c.put(q, r.clone()); return r; }))));
    return;
  }
  if (u.origin !== here.origin || !u.pathname.startsWith(here.pathname)) return;
  const p = u.pathname.slice(here.pathname.length);
  if (q.mode === 'navigate') { if (p === '' || p === 'index.html') e.respondWith(net(q, new URL('./', here).href)); return; }
  if (p === 'config.js') { e.respondWith(net(q, new URL('config.js', here).href)); return; }
  e.respondWith(caches.match(q).then(m => m || fetch(q)));
});
