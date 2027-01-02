/* BEN2 AIoT Lab: เก็บชุด AI และหน้าเว็บไว้ในเครื่อง ไม่ต้องโหลดซ้ำ และเปิดได้ตอนไม่มีเน็ต */
const SHELL = 'ben2aiot-shell', AIC = 'ben2aiot-ai-v1';
const A = ['./', 'style.css', 'logo.svg', 'engine.js', 'ai.js', 'blocks.js', 'board.js', 'more.js', 'widgets.js', 'icons.js', 'lessons.js', 'quiz.js', 'editor.js', 'acct.js', 'mission.js', 'ready.js', 'home.js', 'start.js', '../config.js', 'models/pack.json'];
const isAI = u => (u.hostname === 'cdn.jsdelivr.net' && /^\/npm\/(@mediapipe\/|onnxruntime-web@|@?tesseract\.js|jsqr@|@ricky0123\/vad-web@|@vladmandic\/face-api@|hls\.js@|leaflet@|three@)/.test(u.pathname)) || (u.hostname === 'storage.googleapis.com' && u.pathname.startsWith('/mediapipe-models/')) || (u.origin === location.origin && /\/aiot\/models\/(?!pack\.json).+\.(onnx|json)$/.test(u.pathname));
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(A.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { }))))) });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (isAI(u)) {
    e.respondWith((async () => {
      const c = await caches.open(AIC), m = await c.match(u.href); if (m) return m;
      const r = await fetch(u.href, { mode: 'cors', credentials: 'omit' }); if (r.ok) e.waitUntil(c.put(u.href, r.clone()).catch(() => { })); return r;
    })()); return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith((async () => { const c = await caches.open(SHELL), m = await c.match(q); if (m) return m; const r = await fetch(q); if (r.ok || r.type === 'opaque') e.waitUntil(c.put(q, r.clone())); return r })()); return }
  if (u.origin !== location.origin) return;
  const here = new URL('./', location).pathname, mine = u.pathname.startsWith(here), cfg = u.pathname === new URL('../config.js', location).pathname; if (!mine && !cfg) return;
  /* มีเน็ตใช้ฉบับล่าสุด ถ้าเกิน 4 วินาทีหรือไม่มีเน็ตใช้ฉบับในเครื่อง */
  e.respondWith((async () => {
    const c = await caches.open(SHELL), key = q.mode === 'navigate' ? here : u.pathname, old = () => c.match(key, { ignoreSearch: true });
    const net = fetch(q).then(r => { if (r.ok) e.waitUntil(c.put(key, r.clone())); return r });
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 4000, new Error('slow')))]) } catch { return await old() || net }
  })());
});
