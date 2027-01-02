/* BEN2 AIoT Lab · แกนระบบ: ผังงาน ตัวรัน ช่องทางข้อความ (MQTT) และการเก็บงาน */
'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const sleep = ms => new Promise(r => setTimeout(r, ms));
function h(tag, at = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in at) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), at[k]);
    else if (k === 'html') e.innerHTML = at[k];
    else if (at[k] === true) e.setAttribute(k, '');
    else if (at[k] !== false && at[k] != null) e.setAttribute(k, at[k]);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
}

/* ---------- เก็บค่าในเครื่อง ---------- */
const LS = {
  get(k, d = null) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } },
  del(k) { try { localStorage.removeItem(k) } catch { } }
};
/* ไฟล์ใหญ่ (โมเดล ONNX) เก็บใน IndexedDB */
const DB = {
  p: null,
  open() {
    return this.p ??= new Promise((ok, no) => {
      const r = indexedDB.open('ben2aiot', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('f');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  },
  async op(m, f) {
    const d = await this.open();
    return new Promise((ok, no) => { const r = f(d.transaction('f', m).objectStore('f')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
  },
  get(k) { return this.op('readonly', s => s.get(k)) },
  put(k, v) { return this.op('readwrite', s => s.put(v, k)) }
};

/* ---------- ชนิดข้อมูลที่ไหลในสาย ---------- */
const TYPES = {
  img: { n: 'ภาพ', c: '#0e8f80' },
  det: { n: 'ผล AI', c: '#c2410c' },
  num: { n: 'ตัวเลข', c: '#2563eb' },
  text: { n: 'ข้อความ', c: '#b45309' },
  bool: { n: 'จริง/เท็จ', c: '#15803d' },
  any: { n: 'อะไรก็ได้', c: '#64748b' }
};
const SIMPLE = { num: 1, text: 1, bool: 1 };
const fits = (a, b) => a === b || a === 'any' || b === 'any' || (SIMPLE[a] && SIMPLE[b]);
const isImg = v => typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement;
const isDet = v => !!v && typeof v === 'object' && Array.isArray(v.items);
function toBool(v) {
  if (typeof v === 'string') return !/^(|0|off|false|ปิด|ไม่|no|เท็จ)$/i.test(v.trim());
  if (isDet(v)) return v.items.length > 0;
  return !!v;
}
function toNum(v) {
  if (typeof v === 'boolean') return +v;
  if (isDet(v)) return v.items.length;
  if (typeof v === 'string') { if (/^(on|true|เปิด)$/i.test(v.trim())) return 1; if (/^(off|false|ปิด)$/i.test(v.trim())) return 0; const m = v.match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN }
  return typeof v === 'number' ? v : NaN;
}
function toText(v) {
  if (v == null) return '';
  if (typeof v === 'boolean') return v ? 'เปิด' : 'ปิด';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
  if (isImg(v)) return `ภาพ ${v.width}×${v.height}`;
  if (isDet(v)) return v.items.length ? v.items.map(i => i.th || i.label).join(', ') : 'ไม่พบ';
  if (typeof v === 'object') { try { return JSON.stringify(v) } catch { return '' } }
  return String(v);
}
function coerce(v, t) {
  if (v === undefined) return v;
  return t === 'num' ? toNum(v) : t === 'bool' ? toBool(v) : t === 'text' ? toText(v) : v;
}

/* ---------- ทะเบียนบล็อก ---------- */
const CATS = [], BLOCKS = {};
function category(id, name, color, icon) { CATS.push({ id, name, color, icon }) }
function block(type, cat, name, desc, d) {
  if (BLOCKS[type]) throw new Error('ชนิดบล็อกซ้ำ: ' + type);
  const io = l => (l || []).map(([id, label, t]) => ({ id, label, t }));
  BLOCKS[type] = { type, cat, name, desc, in: io(d.in), out: io(d.out), opt: d.opt || [], ...Object.fromEntries(Object.entries(d).filter(([k]) => !['in', 'out', 'opt'].includes(k))) };
}
const defaults = t => Object.fromEntries(BLOCKS[t].opt.filter(o => o.k && o.d !== undefined).map(o => [o.k, structuredClone(o.d)]));
/* ตัวช่วยประกาศตัวเลือกของบล็อก */
const O = {
  num: (k, l, d, x = {}) => ({ k, l, t: 'num', d, ...x }),
  range: (k, l, d, min, max, step = 1, x = {}) => ({ k, l, t: 'range', d, min, max, step, ...x }),
  text: (k, l, d = '', x = {}) => ({ k, l, t: 'text', d, ...x }),
  area: (k, l, d = '', x = {}) => ({ k, l, t: 'area', d, ...x }),
  sel: (k, l, d, o, x = {}) => ({ k, l, t: 'sel', d, o, ...x }),
  bool: (k, l, d = false, x = {}) => ({ k, l, t: 'bool', d, ...x }),
  secret: (k, l, x = {}) => ({ k, l, t: 'secret', d: '', ...x }),
  color: (k, l, d) => ({ k, l, t: 'color', d }),
  note: html => ({ t: 'note', html })
};

/* ---------- ผังงาน ---------- */
const Flow = {
  id: uid(8), name: 'งานไม่มีชื่อ', nodes: [], wires: [], lesson: null,
  node(id) { return this.nodes.find(n => n.id === id) },
  add(t, x, y, p = {}) {
    const n = { id: uid(), t, x: Math.round(x), y: Math.round(y), p: { ...defaults(t), ...p }, s: {} };
    this.nodes.push(n); return n;
  },
  port(id, side, pid) { const n = this.node(id); return n && BLOCKS[n.t][side].find(p => p.id === pid) },
  link(a, ap, b, bp) {
    const pa = this.port(a, 'out', ap), pb = this.port(b, 'in', bp);
    if (!pa || !pb || a === b) return 'ต่อไม่ได้';
    if (!fits(pa.t, pb.t)) return `ช่องนี้รับ${TYPES[pb.t].n} แต่สายที่ลากมาเป็น${TYPES[pa.t].n}`;
    if (this.wires.some(w => w.a === a && w.ap === ap && w.b === b && w.bp === bp)) return 'ต่อสายนี้ไว้แล้ว';
    this.wires.push({ a, ap, b, bp }); return '';
  },
  remove(ids) { const S = new Set(ids); this.nodes = this.nodes.filter(n => !S.has(n.id)); this.wires = this.wires.filter(w => !S.has(w.a) && !S.has(w.b)) },
  /* strip = ตัดรหัสลับออกก่อนแชร์หรือส่งออก */
  json(strip) {
    return {
      v: 1, app: 'ben2-aiot', id: this.id, name: this.name, lesson: this.lesson,
      nodes: this.nodes.map(({ id, t, x, y, p }) => {
        const q = structuredClone(p);
        if (strip) for (const o of BLOCKS[t].opt) if (o.t === 'secret') delete q[o.k];
        return { id, t, x, y, p: q };
      }),
      wires: this.wires.map(w => ({ ...w }))
    };
  },
  load(o) {
    if (!o || !Array.isArray(o.nodes) || !Array.isArray(o.wires)) throw new Error('ไฟล์นี้ไม่ใช่งานของ BEN2 AIoT Lab');
    const ids = new Set(); let skipped = 0;
    this.nodes = [];
    for (const n of o.nodes.slice(0, 300)) {
      if (!n || !Object.hasOwn(BLOCKS, n.t) || !/^\w{1,20}$/.test(n.id) || ids.has(n.id)) { skipped++; continue }
      ids.add(n.id);
      const p = { ...defaults(n.t) };
      if (n.p && typeof n.p === 'object') for (const k of Object.keys(n.p)) if (/^\w{1,20}$/.test(k) && k !== '__proto__') p[k] = n.p[k];
      for (const q of BLOCKS[n.t].opt) {
        if (!q.k) continue; const v = p[q.k];
        if ((q.t === 'num' || q.t === 'range') && typeof v !== 'number') p[q.k] = Number(v) || q.d;
        if (['text', 'area', 'secret'].includes(q.t) && typeof v !== 'string') p[q.k] = String(v ?? '');
        if (q.t === 'sel' && !q.dyn && !q.o.some(x => x[0] === v)) p[q.k] = q.d;
      }
      this.nodes.push({ id: n.id, t: n.t, x: +n.x || 0, y: +n.y || 0, p, s: {} });
    }
    this.wires = [];
    for (const w of o.wires.slice(0, 1000)) if (w) this.link(w.a, w.ap, w.b, w.bp);
    this.id = /^\w{4,20}$/.test(o.id) ? o.id : uid(8);
    this.name = String(o.name || 'งานไม่มีชื่อ').slice(0, 80);
    this.lesson = typeof o.lesson === 'string' ? o.lesson : null;
    return skipped;
  }
};

/* ---------- บันทึกเหตุการณ์ ---------- */
const Log = {
  rows: [], on: null,
  add(kind, who, text) { this.rows.push({ kind, who, text: String(text).slice(0, 600), at: new Date() }); if (this.rows.length > 300) this.rows.shift(); this.on?.() }
};

/* ---------- ตัวรันผังงาน ---------- */
const Run = {
  on: false, C: new Map(), q: [], busy: false, routes: null, onState: null, onOut: null, vars: new Map(), t0: 0, msgs: 0,
  async start() {
    if (this.on) return;
    this.C.clear(); this.q = []; this.vars.clear(); this.on = true; this.t0 = Date.now(); this.msgs = 0;
    this.route();
    for (const n of Flow.nodes) { n.s = {}; this.make(n) }
    this.onState?.();
    const L = [...this.C.values()];
    /* บล็อกปลายทางเริ่มก่อน แล้วค่อยปล่อยบล็อกต้นทาง */
    L.sort((a, b) => a.d.in.length && !b.d.in.length ? -1 : !a.d.in.length && b.d.in.length ? 1 : 0);
    for (const c of L) this.boot(c);
  },
  route() {
    this.routes = new Map();
    for (const w of Flow.wires) { const k = w.a + '.' + w.ap; (this.routes.get(k) || this.routes.set(k, []).get(k)).push(w) }
  },
  make(n) {
    const d = BLOCKS[n.t], run = this, offs = [];
    const c = {
      n, d, st: {}, in: {}, alive: true, busy: false, next: null,
      get p() { return n.p },
      out(port, v) { if (c.alive && v !== undefined) run.emit(n, port, v) },
      every(ms, f) { const i = setInterval(() => c.alive && run.guard(c, f), Math.max(15, ms)); offs.push(() => clearInterval(i)); return i },
      after(ms, f) { const i = setTimeout(() => c.alive && run.guard(c, f), ms); offs.push(() => clearTimeout(i)); return i },
      off(f) { offs.push(f) },
      say(text, kind = 'ok') { n.s.msg = text; n.s.kind = kind; UI.touch(n) },
      fail(e) { const t = e?.message || String(e); if (n.s.msg !== t) Log.add('err', nameOf(n), t); c.say(t, 'err') },
      show(o) { Object.assign(n.s, o); UI.touch(n) },
      log(t) { Log.add('log', nameOf(n), t) },
      end() { c.alive = false; for (const f of offs.splice(0)) try { f() } catch { } }
    };
    this.C.set(n.id, c); return c;
  },
  boot(c) { if (c.d.start) this.guard(c, () => c.d.start(c)) },
  guard(c, f) {
    try { const r = f(); if (r?.then) return r.catch(e => c.alive && c.fail(e)) } catch (e) { c.fail(e) }
  },
  emit(n, port, v) {
    (n.s.o ??= {})[port] = v; this.onOut?.(n, port, v);
    const ws = this.routes.get(n.id + '.' + port);
    if (ws) for (const w of ws) this.q.push([w, v]);
    if (!this.busy) this.pump();
  },
  pump() {
    this.busy = true; let k = 0;
    while (this.q.length) {
      const [w, v] = this.q.shift(), c = this.C.get(w.b);
      if (++k > 4000) { this.q = []; this.busy = false; Log.add('err', 'ผังงาน', 'สายต่อวนเป็นวงไม่รู้จบ จึงหยุดรันให้'); UI.toast('สายต่อวนเป็นวงไม่รู้จบ จึงหยุดรันให้'); this.stop(); return }
      if (!c?.alive) continue;
      const t = c.d.in.find(p => p.id === w.bp)?.t; this.msgs++;
      this.give(c, w.bp, coerce(v, t));
    }
    this.busy = false;
  },
  /* บล็อก AI ทำทีละภาพ ภาพที่มาถึงระหว่างนั้นเก็บไว้แค่ภาพล่าสุด */
  give(c, port, v) {
    c.in[port] = v;
    if (!c.d.on) return;
    if (!c.d.latest) { this.guard(c, () => c.d.on(c, port, v)); return }
    if (c.busy) { c.next = [port, v]; return }
    c.busy = true;
    Promise.resolve(this.guard(c, () => c.d.on(c, port, v))).finally(() => { c.busy = false; if (c.alive && c.next) { const x = c.next; c.next = null; this.give(c, ...x) } });
  },
  act(n, v) { const c = this.C.get(n.id); if (c?.alive && c.d.act) this.guard(c, () => c.d.act(c, v)) },
  /* แก้ผังระหว่างรัน */
  sync() {
    if (!this.on) return; this.route();
    for (const [id, c] of this.C) if (!Flow.node(id)) { this.close(c); this.C.delete(id) }
    for (const n of Flow.nodes) if (!this.C.has(n.id)) this.boot(this.make(n));
  },
  restart(n) { const c = this.C.get(n.id); if (!this.on || !c) return; this.close(c); this.boot(this.make(n)) },
  close(c) { try { c.d.stop?.(c) } catch { } c.end() },
  stop() {
    if (!this.on) return; this.on = false; this.q = [];
    for (const c of this.C.values()) this.close(c);
    this.onState?.();
  }
};
const nameOf = n => n.p._n || BLOCKS[n.t].name;

/* ---------- เขียน MQTT 3.1.1 แบบสั้น (QoS 0) ---------- */
const MQ = {
  str(s) { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b] },
  pack(head, body) { const L = []; let n = body.length; do { let x = n & 127; n >>= 7; if (n) x |= 128; L.push(x) } while (n); const u = new Uint8Array(1 + L.length + body.length); u[0] = head; u.set(L, 1); u.set(body, 1 + L.length); return u },
  pub(t, bytes, keep) { const a = this.str(t), b = new Uint8Array(a.length + bytes.length); b.set(a); b.set(bytes, a.length); return this.pack(keep ? 0x31 : 0x30, b) },
  /* ต่อชิ้นข้อมูลที่มาไม่ครบแพ็กเก็ต แล้วเรียก f(หัว, เนื้อ) */
  reader(f) {
    let buf = new Uint8Array(0);
    return d => {
      const m = new Uint8Array(buf.length + d.length); m.set(buf); m.set(d, buf.length); buf = m;
      for (; ;) {
        let n = 0, k = 1, x = 1; if (buf.length < 2) return;
        for (; ; k++) { if (k >= buf.length) return; n += (buf[k] & 127) * x; x *= 128; if (!(buf[k] & 128)) { k++; break } if (k > 4) { buf = new Uint8Array(0); return } }
        if (buf.length < k + n) return;
        const head = buf[0], body = buf.slice(k, k + n); buf = buf.slice(k + n); f(head, body);
      }
    };
  },
  match(f, t) { const a = f.split('/'), b = t.split('/'); for (let i = 0; i < a.length; i++) { if (a[i] === '#') return true; if (i >= b.length || (a[i] !== '+' && a[i] !== b[i])) return false } return a.length === b.length }
};

/* ---------- ช่องทางข้อความ: ในหน้านี้ หรือผ่าน broker จริง ---------- */
const BROKERS = { 'broker.hivemq.com': 'wss://broker.hivemq.com:8884/mqtt', 'broker.emqx.io': 'wss://broker.emqx.io:8084/mqtt', 'test.mosquitto.org': 'wss://test.mosquitto.org:8081/', ...(window.__brokers || {}) };
const Bus = {
  real: false, host: 'broker.hivemq.com', group: '', st: 0, err: '', ws: null, subs: [], sent: [], wired: new Set(), tries: 0, tok: 20, tt: 0, pid: 1, kept: new Map(), onState: null, tap: null,
  init() {
    const g = LS.get('ben2iot:grp', ''); this.group = /^[a-z0-9]{3,12}$/.test(g) ? g : uid(5);
    const c = LS.get('ben2aiot:net', {}); if (BROKERS[c.host]) this.host = c.host; this.real = !!c.real;
    LS.set('ben2iot:grp', this.group); if (this.real) this.open();
  },
  save() { LS.set('ben2iot:grp', this.group); LS.set('ben2aiot:net', { host: this.host, real: this.real }) },
  get base() { return `ben2/g-${this.group}/` },
  full(t) { t = String(t).trim(); return t.startsWith('/') ? t.slice(1) : t.startsWith('ben2/') ? t : this.base + t },
  /* f(หัวข้อ, ข้อความ, ไบต์) คืนฟังก์ชันเลิกรับ */
  sub(topic, f) {
    const s = { topic, f }; this.subs.push(s); this.wire();
    for (const [t, b] of this.kept) if (MQ.match(topic, t)) queueMicrotask(() => f(t, new TextDecoder().decode(b), b));
    return () => { this.subs = this.subs.filter(x => x !== s); this.wire() };
  },
  pub(t, data, keep = false, from = null) {
    if (!t || /[#+]/.test(t)) throw new Error('หัวข้อที่ใช้ส่งห้ามมี # หรือ +');
    const b = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    if (keep) this.kept.set(t, b);
    this.spread(t, b, from);
    if (this.real) this.up(t, b, keep);
  },
  spread(t, b, from) {
    const s = new TextDecoder().decode(b.length > 200000 ? b.slice(0, 64) : b); this.tap?.(t, s);
    for (const x of [...this.subs]) if (x.f !== from && MQ.match(x.topic, t)) try { x.f(t, s, b) } catch (e) { console.error(e) }
  },
  up(t, b, keep) {
    if (this.st !== 2) return;
    const n = Date.now(); this.tok = Math.min(20, this.tok + (n - this.tt) / 100); this.tt = n;
    if (this.tok < 1) { if (!this.warned) { this.warned = true; Log.add('err', 'MQTT', 'ส่งถี่เกิน 10 ข้อความต่อวินาที บางข้อความถูกทิ้ง ให้ใช้บล็อก “จำกัดความถี่”') } return }
    this.tok--; this.sent.push([t, b.length, n]); this.ws.send(MQ.pub(t, b, keep));
  },
  wire() {
    if (this.st !== 2) return;
    const want = new Set(this.subs.map(s => s.topic).filter(t => t && !/^[#+]/.test(t)));
    for (const t of want) if (!this.wired.has(t)) { this.wired.add(t); this.pid = this.pid % 65000 + 1; this.ws.send(MQ.pack(0x82, [this.pid >> 8, this.pid & 255, ...MQ.str(t), 0])) }
    for (const t of this.wired) if (!want.has(t)) { this.wired.delete(t); this.pid = this.pid % 65000 + 1; this.ws.send(MQ.pack(0xA2, [this.pid >> 8, this.pid & 255, ...MQ.str(t)])) }
  },
  mode(real) { this.real = real; this.tries = 0; this.err = ''; this.save(); this.drop(); if (real) this.open(); this.onState?.() },
  drop() { clearTimeout(this.rt); clearInterval(this.ka); const w = this.ws; this.ws = null; this.st = 0; this.wired.clear(); if (w) try { w.close() } catch { } },
  open() {
    this.drop(); this.st = 1; this.onState?.();
    let ws; try { ws = this.ws = new WebSocket(BROKERS[this.host], 'mqtt') } catch { this.st = 0; this.err = 'หน้านี้ต่อ broker ไม่ได้'; this.onState?.(); return }
    ws.binaryType = 'arraybuffer';
    const dead = setTimeout(() => this.ws === ws && this.st === 1 && ws.close(), 10000);
    const rd = MQ.reader((head, b) => {
      const k = head >> 4;
      if (k === 2) {
        if (b[1]) { this.err = 'broker ไม่รับการเชื่อมต่อ'; ws.close(); return }
        this.st = 2; this.err = ''; this.tries = 0; this.ka = setInterval(() => ws.readyState === 1 && ws.send(new Uint8Array([0xC0, 0])), 45000); this.wire(); this.onState?.();
      } else if (k === 3) {
        const L = b[0] * 256 + b[1], q = head >> 1 & 3, t = new TextDecoder().decode(b.slice(2, 2 + L)), d = b.slice(2 + L + (q ? 2 : 0)), n = Date.now();
        this.sent = this.sent.filter(x => n - x[2] < 8000);
        const i = this.sent.findIndex(x => x[0] === t && x[1] === d.length); if (i >= 0) { this.sent.splice(i, 1); return }
        this.spread(t, d);
      }
    });
    ws.onopen = () => ws.send(MQ.pack(0x10, [...MQ.str('MQTT'), 4, 2, 0, 120, ...MQ.str('ben2aiot-' + uid(10))]));
    ws.onmessage = e => this.ws === ws && rd(new Uint8Array(e.data));
    ws.onclose = () => {
      clearTimeout(dead); if (this.ws !== ws) return; const was = this.st; clearInterval(this.ka); this.ws = null; this.st = 0; this.wired.clear();
      if (was !== 2) this.err = 'ต่อไม่สำเร็จ เครือข่ายอาจปิดพอร์ตนี้ ลองเปลี่ยน broker หรือใช้แบบในหน้านี้';
      if (this.real) this.rt = setTimeout(() => this.open(), Math.min(30000, 3000 * 2 ** this.tries++)); this.onState?.();
    };
  }
};
/* ตัวแทน broker ในหน้าเดียวกัน: บอร์ดจำลองใน Maker Lab ต่อเข้ากับ Bus โดยไม่ต้องใช้อินเทอร์เน็ต */
function localSocket() {
  return class LocalSocket {
    constructor() {
      this.readyState = 0; this.subs = new Set(); this.un = []; this.me = (t, s, b) => this.to(t, b);
      this.rd = MQ.reader((head, b) => this.take(head, b));
      setTimeout(() => { if (this.readyState === 0) { this.readyState = 1; this.onopen?.({}) } }, 5);
    }
    push(u) { setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: u.buffer }), 0) }
    to(t, b) { if ([...this.subs].some(f => MQ.match(f, t))) this.push(MQ.pub(t, b)) }
    send(d) { this.rd(d instanceof Uint8Array ? d : new Uint8Array(d.buffer || d)) }
    take(head, b) {
      const k = head >> 4, T = new TextDecoder();
      if (k === 1) { this.un.push(Bus.sub('#', this.me)); this.push(new Uint8Array([0x20, 2, 0, 0])) }
      else if (k === 3) { const L = b[0] * 256 + b[1], t = T.decode(b.slice(2, 2 + L)), d = b.slice(2 + L); this.to(t, d); Bus.pub(t, d, !!(head & 1), this.me) }
      else if (k === 8) { const L = b[2] * 256 + b[3]; this.subs.add(T.decode(b.slice(4, 4 + L))); this.push(new Uint8Array([0x90, 3, b[0], b[1], 0])) }
      else if (k === 10) { const L = b[2] * 256 + b[3]; this.subs.delete(T.decode(b.slice(4, 4 + L))); this.push(new Uint8Array([0xB0, 2, b[0], b[1]])) }
      else if (k === 12) this.push(new Uint8Array([0xD0, 0]));
    }
    close() { if (this.readyState === 3) return; this.readyState = 3; for (const f of this.un) f(); setTimeout(() => this.onclose?.({}), 0) }
  };
}

/* ---------- บอร์ดจริงผ่านสาย USB (Web Serial) ---------- */
const Usb = {
  port: null, rd: null, subs: new Set(), onState: null, baud: 115200,
  get ok() { return 'serial' in navigator },
  async open() {
    if (!this.ok) throw new Error('เบราว์เซอร์นี้ต่อสาย USB ไม่ได้ ใช้ Chrome หรือ Edge บนคอมพิวเตอร์');
    const p = await navigator.serial.requestPort(); await p.open({ baudRate: this.baud }); this.port = p; this.onState?.(); this.loop(p);
  },
  async loop(p) {
    let buf = ''; const T = new TextDecoder();
    try {
      while (p.readable && this.port === p) {
        const r = this.rd = p.readable.getReader();
        try { for (; ;) { const { value, done } = await r.read(); if (done) break; buf += T.decode(value, { stream: true }); const L = buf.split(/\r?\n/); buf = L.pop().slice(-4000); for (const s of L) if (s) for (const f of [...this.subs]) f(s) } }
        finally { r.releaseLock() }
      }
    } catch { }
    if (this.port === p) { this.port = null; this.onState?.() }
  },
  on(f) { this.subs.add(f); return () => this.subs.delete(f) },
  async send(s) { if (!this.port?.writable) throw new Error('ยังไม่ได้ต่อบอร์ดทาง USB'); const w = this.port.writable.getWriter(); try { await w.write(new TextEncoder().encode(s + '\n')) } finally { w.releaseLock() } },
  async close() { const p = this.port; this.port = null; try { await this.rd?.cancel(); await p?.close() } catch { } this.onState?.() }
};

/* ---------- คลังงานและลิงก์แชร์ ---------- */
const Store = {
  list() { return LS.get('ben2aiot:list', []) },
  save() {
    const o = Flow.json(), k = 'ben2aiot:w:' + o.id;
    if (!LS.set(k, o)) return false;
    const L = this.list().filter(x => x.id !== o.id); L.unshift({ id: o.id, name: o.name, n: o.nodes.length, at: Date.now() });
    LS.set('ben2aiot:list', L); LS.set('ben2aiot:last', o.id); return true;
  },
  read(id) { return LS.get('ben2aiot:w:' + id) },
  del(id) { LS.del('ben2aiot:w:' + id); LS.set('ben2aiot:list', this.list().filter(x => x.id !== id)) }
};
const Link = {
  b64: u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') },
  un64: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
  async pipe(d, t) { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(t)).arrayBuffer()) },
  async enc(o) { return this.b64(await this.pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw'))) },
  async dec(s) { return JSON.parse(new TextDecoder().decode(await this.pipe(this.un64(s), new DecompressionStream('deflate-raw')))) }
};
