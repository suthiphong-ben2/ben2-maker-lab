/* BEN2 AIoT Lab · หน้าจอแก้ผัง แผงตั้งค่า แดชบอร์ด และกล่องต่าง ๆ */
'use strict';

const IC = {
  more: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>', run: '<svg viewBox="0 0 16 16"><path d="M4 2v12l10-6z"/></svg>', stop: '<svg viewBox="0 0 16 16"><path d="M3 3h10v10H3z"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 5L4 10l5 5M4 10h11a5 5 0 0 1 0 10h-4"/></svg>', redo: '<svg viewBox="0 0 24 24"><path d="M15 5l5 5-5 5M20 10H9a5 5 0 0 0 0 10h4"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800"/></svg>', moon: '<svg viewBox="0 0 24 24"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/></svg>'
};
const catOf = t => CATS.find(c => c.id === BLOCKS[t].cat);
const ONCLAUDE = /claude|anthropic/.test(location.hostname);
AI.blocked = ONCLAUDE;

const UI = {
  mode: 'flow', files: new Map(), dirty: new Set(), raf: 0, cards: new Map(), dash: new Map(), sel: new Set(), wire: null, view: { x: 40, y: 80, k: 1 }, open: null, undo: [], redo: [], cur: '', pg: '',

  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 3600) },
  copy(t, ok = 'คัดลอกแล้ว') { navigator.clipboard.writeText(t).then(() => this.toast(ok), () => this.toast('เบราว์เซอร์ไม่อนุญาตให้คัดลอก')) },
  download(name, data) { if (ONCLAUDE) { this.toast('หน้าตัวอย่างนี้บันทึกไฟล์ไม่ได้ ใช้ได้เมื่อเปิดจากเว็บโรงเรียน'); return } const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000) },
  csv(n) { const R = n.s.rows || []; if (!R.length) { this.toast('ยังไม่มีข้อมูล'); return } const q = v => '"' + String(v).replace(/^([=+\-@])(?![\d.])/, "'$1").replace(/"/g, '""') + '"', H = ['เวลา', ...['ha', 'hb', 'hc'].map(k => n.p[k])]; this.download(`${nameOf(n)}.csv`, '\ufeff' + [H, ...R.map(r => [r[0].toLocaleString('sv-SE'), ...r.slice(1)])].map(r => r.map(q).join(',')).join('\r\n')) },

  /* ---- อัปเดตเฉพาะบล็อกที่ค่าเปลี่ยน ---- */
  touch(n) { if (this.quiet) return; this.dirty.add(n); this.raf ||= requestAnimationFrame(() => { this.raf = 0; const D = [...this.dirty]; this.dirty.clear(); for (const n of D) this.paint(n) }) },
  paint(n) {
    if (Flow.node(n.id) !== n) return; const d = BLOCKS[n.t], c = this.cards.get(n.id), q = this.dash.get(n.id);
    if (c && this.mode === 'flow') { c.ms.textContent = n.s.msg || ''; c.ms.dataset.k = n.s.kind || ''; c.el.classList.toggle('err', n.s.kind === 'err'); if (c.vw) d.ui.upd(c.vw, n.s, n) }
    if (q && this.mode === 'dash') { d.ui.upd(q.vw, n.s, n); q.ms.textContent = n.s.kind === 'err' || n.s.kind === 'wait' ? n.s.msg : ''; q.ms.dataset.k = n.s.kind || '' }
  },
  chart(el, s, n) {
    const C = dark() ? ['#6fb0ff', '#ff9d52'] : ['#1b6fd8', '#c2560a'], on = ['a', 'b'].filter(k => s[k]?.length), cv = el.lastChild, W = cv.clientWidth || 190, H = cv.clientHeight || 130, r = devicePixelRatio || 1;
    el.firstChild.innerHTML = ['a', 'b'].map((k, i) => i && !on.includes('b') ? '' : `<span style="--c:${C[i]}">${esc(n.p['n' + k])} <b>${s[k]?.length ? toText(s[k].at(-1)[1]) : '–'}</b></span>`).join('');
    if (cv.width !== Math.round(W * r)) cv.width = Math.round(W * r); if (cv.height !== Math.round(H * r)) cv.height = Math.round(H * r);
    const g = cv.getContext('2d'), st = getComputedStyle(el), ink = st.color; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); if (!on.length) return;
    const all = on.flatMap(k => s[k]), V = all.map(p => p[1]), T = all.map(p => p[0]); let lo = Math.min(...V), hi = Math.max(...V); if (hi - lo < 1e-6) { lo -= 1; hi += 1 } const e = (hi - lo) * .08; lo -= e; hi += e;
    const t0 = Math.min(...T), t1 = Math.max(...T, t0 + 1), L = 38, B_ = 18, X = t => L + (t - t0) / (t1 - t0) * (W - L - 6), Y = v => 6 + (hi - v) / (hi - lo) * (H - B_ - 10);
    g.font = '12px "Anuphan",sans-serif'; g.fillStyle = ink; g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const v = lo + (hi - lo) * (i + .5) / 3, y = Y(v); g.globalAlpha = .18; g.strokeStyle = ink; g.beginPath(); g.moveTo(L, y); g.lineTo(W - 6, y); g.stroke(); g.globalAlpha = .75; g.textAlign = 'right'; g.fillText(Math.abs(v) >= 100 ? Math.round(v) : v.toFixed(1), L - 5, y) }
    g.textAlign = 'left'; g.fillText(new Date(t0).toTimeString().slice(0, 8), L, H - 7); g.textAlign = 'right'; if (W > 170) g.fillText(new Date(t1).toTimeString().slice(0, 8), W - 6, H - 7); g.globalAlpha = 1;
    on.forEach(k => { g.strokeStyle = C[k === 'a' ? 0 : 1]; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); s[k].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke() });
  },

  /* ---- บันทึกและเลิกทำ ---- */
  saved() { clearTimeout(this.sv); this.sv = setTimeout(() => { this.cur = JSON.stringify(Flow.json()); this.store() }, 300) },
  store() { if (this.gone || this.quiet) return; if (!Flow.nodes.length && !Store.read(Flow.id)) return; if (!Store.save() && !this.full) { this.full = true; this.toast('พื้นที่เก็บงานในเครื่องเต็ม ให้ส่งออกเป็นไฟล์ไว้ก่อน หรือลบงานเก่า') } else { this.svt = new Date().toTimeString().slice(0, 5); Acct.touch() } },
  commit() { clearTimeout(this.cm); const n = JSON.stringify(Flow.json()); if (n === this.cur) return; if (this.cur) { this.undo.push(this.cur); if (this.undo.length > 40) this.undo.shift() } this.redo = []; this.cur = n; this.store(); this.bar() },
  later() { clearTimeout(this.cm); this.cm = setTimeout(() => this.commit(), 500) },
  back(a, b) { if (!this[a].length) return; Run.stop(); this.wire = null; this.open = null; this[b].push(this.cur); this.cur = this[a].pop(); Flow.load(JSON.parse(this.cur)); this.sel.clear(); this.all(); this.store(); this.bar() },
  flush() { if (this.cm) this.commit(); clearTimeout(this.sv); this.store() },

  /* ---- วาดผัง ---- */
  all() { for (const c of this.cards.values()) c.el.remove(); this.cards.clear(); for (const n of Flow.nodes) this.card(n); this.wires(); this.bar(); this.side(); $('pname').value = Flow.name; if (this.mode === 'dash') this.board() },
  card(n) {
    const d = BLOCKS[n.t], c = famOf(n.t), pt = (p, o) => h('div', { class: 'pt' + (o ? ' o' : ''), 'data-s': o ? 'out' : 'in', 'data-p': p.id, style: `--t:${TYPES[p.t].c}`, title: `${p.label} (${TYPES[p.t].n})` }, h('i'), p.label);
    const el = h('div', { class: 'nd', 'data-id': n.id, style: `left:${n.x}px;top:${n.y}px;--c:${c.color}` }, h('div', { class: 'nh', html: `<i class="ci">${iconOf(n.t)}</i><span>${esc(nameOf(n))}</span>` }));
    if (d.in.length || d.out.length) el.append(h('div', { class: 'ps' }, h('div', {}, d.in.map(p => pt(p))), h('div', {}, d.out.map(p => pt(p, 1)))));
    let vw = null; if (d.ui) { vw = h('div', { class: 'vw' }); d.ui.make(vw, n); el.append(vw) } const ms = h('div', { class: 'ms' }); el.append(ms);
    $('nodes').append(el); this.cards.set(n.id, { el, vw, ms }); if (this.sel.has(n.id)) el.classList.add('sel'); this.paint(n); return el;
  },
  dot(id, side, p) { const c = this.cards.get(id), e = c?.el.querySelector(`.pt[data-s=${side}][data-p="${p}"]`), n = Flow.node(id); if (!e) return [0, 0]; let y = e.offsetHeight / 2, q = e; while (q && q !== c.el) { y += q.offsetTop; q = q.offsetParent } return [n.x + (side === 'out' ? c.el.offsetWidth : 0), n.y + y] },
  curve: (a, b) => { const d = Math.max(40, Math.min(160, Math.abs(b[0] - a[0]) / 2 + (b[0] < a[0] ? 60 : 0))); return `M${a[0]} ${a[1]}C${a[0] + d} ${a[1]} ${b[0] - d} ${b[1]} ${b[0]} ${b[1]}` },
  wires() { $('wires').innerHTML = Flow.wires.map((w, i) => { const p = this.curve(this.dot(w.a, 'out', w.ap), this.dot(w.b, 'in', w.bp)); return `<g data-i="${i}" class="${this.wire === w ? 'sel ' : ''}${this.hot(w) ? 'hot' : ''}"><path class="h" d="${p}"/><path class="w" d="${p}"/></g>` }).join('') + '<path id="tmp" class="w"/>'; $('empty').hidden = Flow.nodes.length > 0 },
  /* สายเหลือง = กำลังรันและมีค่าอยู่ในสาย (สายจริง/เท็จเหลืองเฉพาะตอนเป็นจริง) */
  hot(w) { const v = Run.on ? Flow.node(w.a)?.s.o?.[w.ap] : undefined; return v !== undefined && v !== null && v !== false },
  bar() { $('t-undo').disabled = !this.undo.length; $('t-redo').disabled = !this.redo.length; $('t-sel').hidden = !this.sel.size && !this.wire; $('t-dup').hidden = !this.sel.size },
  pick(ids, add, hold) { if (!add) this.sel.clear(); this.wire = null; for (const i of ids) add && this.sel.has(i) ? this.sel.delete(i) : this.sel.add(i); for (const [i, c] of this.cards) c.el.classList.toggle('sel', this.sel.has(i)); this.wires(); this.bar(); if (!hold) this.side(); else if (this.open && !(this.sel.size === 1 && this.sel.has(this.open))) { this.open = null; $('side').hidden = true } },
  xf() { const { x, y, k } = this.view; $('world').style.transform = `translate(${x}px,${y}px) scale(${k})`; const s = $('stage').style, a = 120 * k, b = k < .5 ? a : 24 * k; s.backgroundSize = `${a}px ${a}px,${a}px ${a}px,${b}px ${b}px,${b}px ${b}px`; s.backgroundPosition = `${x}px ${y}px` },
  at(cx, cy) { const r = $('stage').getBoundingClientRect(), v = this.view; return [(cx - r.left - v.x) / v.k, (cy - r.top - v.y) / v.k] },
  zoom(f, cx, cy) { const r = $('stage').getBoundingClientRect(), v = this.view, x = (cx ?? r.left + r.width / 2) - r.left, y = (cy ?? r.top + r.height / 2) - r.top, k = clamp(v.k * f, .25, 2); v.x = x - (x - v.x) * k / v.k; v.y = y - (y - v.y) * k / v.k; v.k = k; this.xf() },
  /* ที่ว่างจริงของผัง หักแผงบทเรียน แผงตั้งค่า และแถบเครื่องมือ */
  room() { const S = $('stage'), W = S.clientWidth, H = S.clientHeight, L = $('lesson'), P = $('side'), big = W > 900, r = { l: 28, t: 24, r: 28, b: 84 }; if (!L.hidden) { if (big) r.l = L.offsetWidth + 40; else r.t = L.offsetHeight + 28 } if (!P.hidden && big && W - r.l - P.offsetWidth > 560) r.r = P.offsetWidth + 40; return { ...r, w: Math.max(200, W - r.l - r.r), h: Math.max(180, H - r.t - r.b), W } },
  /* จอเล็กไม่ย่อจนอ่านไม่ออก ยกเว้นกดปุ่มพอดีจอเอง */
  fit(all) { const R = this.room(); if (!Flow.nodes.length || !R.W) { this.view = { x: 40, y: 40, k: 1 }; this.xf(); return } const B_ = Flow.nodes.map(n => { const e = this.cards.get(n.id).el; return [n.x, n.y, n.x + e.offsetWidth, n.y + e.offsetHeight] }), x0 = Math.min(...B_.map(b => b[0])), y0 = Math.min(...B_.map(b => b[1])), x1 = Math.max(...B_.map(b => b[2])), y1 = Math.max(...B_.map(b => b[3])), k = clamp(Math.min(R.w / (x1 - x0), R.h / (y1 - y0)), !all && R.W < 700 ? .62 : .25, 1.1); this.view = { k, x: R.l + Math.max(0, (R.w - (x1 - x0) * k) / 2) - x0 * k, y: R.t + Math.max(0, (R.h - (y1 - y0) * k) / 2) - y0 * k }; this.xf() },
  /* เลื่อนผังเมื่อแผงตั้งค่าบังบล็อกที่เพิ่งเลือก */
  reveal() { const S = $('side'), c = this.open && this.cards.get(this.open); if (!c || S.hidden) return; const s = S.getBoundingClientRect(), r = c.el.getBoundingClientRect(), T = $('stage').getBoundingClientRect(); if (r.right <= s.left - 8 || r.left >= s.right || r.bottom <= s.top || r.top >= s.bottom) return; if (s.width < T.width * .7) this.view.x -= r.right - s.left + 22; else this.view.y -= Math.max(0, Math.min(r.bottom - s.top + 14, r.top - T.top - 10)); this.xf() },

  add(t, x, y) { const n = Flow.add(t, x, y); this.card(n); this.pick([n.id]); this.changed(); return n },
  addMid(t) { const S = $('stage').getBoundingClientRect(); let [x, y] = this.at(S.left + S.width / 2 - 116 * this.view.k, S.top + S.height * .3); x = Math.round(x / 20) * 20; y = Math.round(y / 20) * 20; while (Flow.nodes.some(n => Math.abs(n.x - x) < 30 && Math.abs(n.y - y) < 30)) { x += 40; y += 40 } const last = this.lastAdd && Flow.node(this.lastAdd); if (last) { const e = this.cards.get(last.id).el; x = last.x + 320; y = last.y; while (Flow.nodes.some(n => Math.abs(n.x - x) < 250 && Math.abs(n.y - y) < 120)) y += 150 } const n = this.add(t, x, y); this.lastAdd = n.id; const r = this.cards.get(n.id).el.getBoundingClientRect(); if (r.right > S.right - 10 || r.bottom > S.bottom - 70 || r.left < S.left) this.fit(); this.reveal() },
  changed() { this.wires(); this.commit(); Run.sync(); if (!Flow.nodes.length) this.lastAdd = null },
  remove() { if (this.wire) { Flow.wires = Flow.wires.filter(w => w !== this.wire); this.wire = null } else { Flow.remove(this.sel); for (const i of this.sel) { this.cards.get(i)?.el.remove(); this.cards.delete(i) } this.sel.clear() } this.changed(); this.bar(); this.side() },
  /* กรอบจัดกลุ่มพาบล็อกที่อยู่ข้างในไปด้วย */
  withIn(ids) { const S = new Set(ids); for (const i of ids) { const f = Flow.node(i); if (f?.t !== 'frame') continue; for (const n of Flow.nodes) { const e = this.cards.get(n.id).el; if (n !== f && n.x >= f.x - 10 && n.y >= f.y && n.x + e.offsetWidth <= f.x + f.p.w + 10 && n.y + Math.min(60, e.offsetHeight) <= f.y + f.p.h) S.add(n.id) } } return [...S] },
  clip() { const S = this.sel, N = Flow.json().nodes.filter(n => S.has(n.id)); return N.length ? { nodes: N, wires: Flow.wires.filter(w => S.has(w.a) && S.has(w.b)) } : null },
  paste(c, dx = 40, dy = 40) { if (!c) return; const M = {}; for (const n of c.nodes) { const q = Flow.add(n.t, n.x + dx, n.y + dy, structuredClone(n.p)); M[n.id] = q.id; this.card(q) } for (const w of c.wires) Flow.link(M[w.a], w.ap, M[w.b], w.bp); this.pick(Object.values(M)); this.changed() },
  /* เรียงตามลำดับการไหลของข้อมูล ซ้ายไปขวา */
  tidy() { const N = Flow.nodes.filter(n => n.t !== 'frame'), L = new Map(N.map(n => [n.id, 0])); for (let i = 0; i < Flow.nodes.length; i++) { let ch = 0; for (const w of Flow.wires) if (L.get(w.b) < L.get(w.a) + 1 && L.get(w.a) + 1 < Flow.nodes.length) { L.set(w.b, L.get(w.a) + 1); ch = 1 } if (!ch) break } const C = []; for (const n of N) (C[L.get(n.id)] ??= []).push(n); for (const c of C) c?.sort((a, b) => a.y - b.y);
    /* คอลัมน์ที่สูงเกินแบ่งเป็นสองคอลัมน์ เลือกแบบที่ผังออกมาใหญ่ที่สุดบนจอนี้ */
    const R = this.room(), lay = m => { const P = []; let x = 0, hi = 0; for (const c of C.filter(Boolean)) { let y = 0; for (const n of c) { const H = this.cards.get(n.id).el.offsetHeight; if (y && y + H > m) { x += 320; y = 0 } P.push([n, x, y]); hi = Math.max(hi, y + H); y += H + (BLOCKS[n.t].ui === V.img ? 70 : 44) } x += 320 } return { P, k: Math.min(1.1, R.w / (x - 88), R.h / hi) } }, best = [1e9, 900, 640, 460].map(lay).reduce((a, b) => b.k > a.k + .02 ? b : a);
    for (const [n, x, y] of best.P) { n.x = x; n.y = y; const e = this.cards.get(n.id).el; e.style.left = x + 'px'; e.style.top = y + 'px' } this.wires(); this.fit(); this.commit() },

  /* ---- แผงตั้งค่า ---- */
  side() { const S = $('side'), id = this.sel.size === 1 ? [...this.sel][0] : null, n = id && Flow.node(id); if (this.open === id && id && !S.hidden) return; this.open = id; S.hidden = !n; if (n) this.form(n) },
  set(n, k, v) { n.p[k] = v; this.touch(n); this.later(); const d = BLOCKS[n.t]; if (d.opt.some(o => o.when)) this.form(n); if (k === '_n') { this.cards.get(n.id).el.querySelector('.nh span').textContent = nameOf(n); return } if (Run.on && d.start && !d.ctl) { clearTimeout(n.rs); n.rs = setTimeout(() => Flow.node(n.id) && Run.restart(n), 500) } },
  form(n) {
    const S = $('side'), d = BLOCKS[n.t], top = S.scrollTop; S.replaceChildren(h('button', { class: 'ib x', 'aria-label': 'ปิด', onclick: () => this.pick([]) }, '×'), h('h2', {}, d.name), h('p', {}, d.desc));
    for (const o of d.opt) if (!o.when || o.when(n.p)) S.append(this.field(n, o));
    S.append(this.field(n, { k: '_n', l: 'ชื่อที่แสดง', t: 'text', ph: d.name })); if (d.ui && !['note', 'frame'].includes(n.t)) S.append(this.field(n, { k: '_d', l: 'แสดงบนแดชบอร์ด', t: 'bool', now: n.p._d ?? !!d.dash }), this.field(n, { k: '_p', l: 'อยู่หน้าไหนของแดชบอร์ด', t: 'text', ph: 'หน้าหลัก' }));
    S.append(h('div', { class: 'row' }, h('button', { onclick: () => this.paste(this.clip()) }, 'ทำสำเนา'), h('button', { class: 'dan', onclick: () => this.remove() }, 'ลบบล็อก'))); S.scrollTop = top;
  },
  field(n, o) {
    const v = n.p[o.k], F = (...k) => h('label', { class: 'fd' }, h('span', {}, o.l), ...k), put = x => this.set(n, o.k, x);
    switch (o.t) {
      case 'note': return h('div', { class: 'nt', html: o.html });
      case 'num': return F(h('input', { type: 'number', value: v, min: o.min, max: o.max, step: o.step ?? 'any', oninput(e) { const x = parseFloat(e.target.value); if (!isNaN(x)) put(clamp(x, o.min ?? -1e12, o.max ?? 1e12)) } }));
      case 'range': { const q = h('output', {}, toText(v)); const f = F(h('input', { type: 'range', min: o.min, max: o.max, step: o.step, oninput(e) { q.textContent = e.target.value; put(+e.target.value) } })); f.querySelector('input').value = v; f.firstChild.append(q); return f }
      case 'text': return F(h('input', { type: 'text', value: v ?? '', placeholder: o.ph, oninput: e => put(e.target.value) }));
      case 'secret': return F(h('input', { type: 'password', value: v ?? '', autocomplete: 'off', oninput: e => put(e.target.value) }));
      case 'area': case 'code': { const a = h('textarea', { class: o.t === 'code' ? 'js' : '', spellcheck: 'false', oninput: e => put(e.target.value), onkeydown(e) { if (o.t === 'code' && e.key === 'Tab') { e.preventDefault(); a.setRangeText('  ', a.selectionStart, a.selectionEnd, 'end'); put(a.value) } } }); a.value = v ?? ''; return F(a) }
      case 'sel': { const s = h('select', { onchange: e => put(e.target.value) }, o.o.map(([a, b]) => h('option', { value: a }, b))); s.value = v; return F(s) }
      case 'color': return F(h('input', { type: 'color', value: v, oninput: e => put(e.target.value) }));
      case 'bool': { const i = h('input', { type: 'checkbox', onchange: e => put(e.target.checked) }); i.checked = o.now ?? !!v; return h('label', { class: 'fd ck' }, h('span', {}, o.l), i) }
      case 'images': { const i = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async e => { const L = [...(n.p.src || [])]; for (const f of [...e.target.files].slice(0, 12 - L.length)) try { const m = await Img.blob(f); L.push(Img.fit(m, m.width, m.height, 800).toDataURL('image/jpeg', .82)) } catch { this.toast('เปิดรูป ' + f.name + ' ไม่ได้') } this.set(n, 'src', L); this.form(n) } }); return h('div', { class: 'fd' }, h('span', {}, o.l), h('div', { class: 'th' }, (v || []).map((u, k) => h('button', { title: 'แตะเพื่อลบรูปนี้', 'aria-label': `ลบรูปที่ ${k + 1}`, onclick: () => { this.set(n, 'src', v.filter((_, j) => j !== k)); this.form(n) } }, h('img', { src: u, alt: '' })))), h('button', { onclick: () => i.click() }, 'เลือกรูป'), i) }
      case 'video': { const i = h('input', { type: 'file', accept: 'video/*', hidden: true, onchange: e => { const f = e.target.files[0]; if (!f) return; this.files.set(n.id, f); this.form(n); if (Run.on) Run.restart(n) } }); return h('div', { class: 'fd' }, h('span', {}, o.l), h('button', { onclick: () => i.click() }, this.files.get(n.id)?.name.slice(0, 26) || 'เลือกวิดีโอ'), i) }
      case 'onnx': { const i = h('input', { type: 'file', accept: '.onnx', hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f) return; try { await DB.put('onnx:' + f.name, await f.arrayBuffer()); delete AI.c['yolo:' + f.name]; this.set(n, 'f', f.name); this.form(n); this.toast('เก็บโมเดลในเครื่องนี้แล้ว') } catch { this.toast('เก็บไฟล์ไม่ได้ พื้นที่ในเครื่องอาจไม่พอ') } } }); return h('div', { class: 'fd' }, h('span', {}, o.l), h('button', { onclick: () => i.click() }, v ? v.slice(0, 28) : 'เลือกไฟล์ .onnx'), i) }
      case 'own': return o.make(n);
      case 'file': { const i = h('input', { type: 'file', accept: o.accept, hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 60e6) { this.toast('ไฟล์ใหญ่เกิน 60 MB'); return } try { await DB.put('file:' + f.name, { data: await f.arrayBuffer(), type: f.type }); this.set(n, o.k, f.name); this.form(n); if (Run.on) Run.restart(n) } catch { this.toast('เก็บไฟล์ไม่ได้ พื้นที่ในเครื่องอาจไม่พอ') } } }); return h('div', { class: 'fd' }, h('span', {}, o.l), h('div', { class: 'row', style: 'margin:0' }, h('button', { onclick: () => i.click() }, v ? v.slice(0, 24) : 'เลือกไฟล์'), v && h('button', { onclick: () => { this.set(n, o.k, ''); this.form(n) } }, 'ไม่ใช้'), i)) }
      case 'train': return this.trainer(n);
      case 'gas': return h('div', { class: 'nt' }, h('p', { style: 'margin:0 0 8px' }, 'วางสคริปต์นี้ใน Google ชีตของครู แล้วทำให้ใช้งานได้เป็นเว็บแอป'), h('button', { onclick: async () => { try { this.copy(await (await fetch('Code.gs.txt')).text(), 'คัดลอกสคริปต์แล้ว') } catch { this.toast('โหลดสคริปต์ไม่ได้') } } }, 'คัดลอกสคริปต์'));
      case 'bench': return h('div', { class: 'row' }, h('button', { onclick: () => Dlg.bench() }, 'วัดความแม่นกับรูปของเรา'));
      case 'board': return h('div', { class: 'row' }, h('button', { class: 'pri', onclick: () => this.maker() }, 'เปิดใน Maker Lab'), h('button', { onclick: () => Dlg.code() }, 'โค้ด ESP32'));
    }
    return h('span');
  },
  trainer(n) {
    const box = h('div', { class: 'fd' }, h('span', {}, 'คลาสและตัวอย่าง')), stop = () => { n.s.grab = null; box.querySelectorAll('.on').forEach(b => b.classList.remove('on')) };
    n.p.cls.forEach((k, i) => { const go = e => { e.preventDefault(); if (!Run.on) { this.toast('กดรันก่อน แล้วค่อยเก็บภาพ'); return } n.s.grab = i; e.currentTarget.classList.add('on') }; box.append(h('div', { class: 'cl' }, h('input', { type: 'text', value: k.n, 'aria-label': 'ชื่อคลาส', maxlength: 40, oninput: e => { k.n = e.target.value; this.saved() } }), h('b', { 'data-k': i }, `${k.v.length} ภาพ`), h('button', { class: 'pri', onpointerdown: go, onpointerup: stop, onpointerleave: stop, onpointercancel: stop, oncontextmenu: e => e.preventDefault(), onkeydown: e => e.key === ' ' && !e.repeat && go(e), onkeyup: stop }, 'เก็บภาพ (กดค้าง)'), h('button', { onclick: () => { if (k.v.length) k.v = []; else if (n.p.cls.length > 2) n.p.cls.splice(i, 1); this.later(); this.form(n) } }, k.v.length || n.p.cls.length < 3 ? 'ล้าง' : 'ลบ'))) });
    box.append(h('button', { onclick: () => { if (n.p.cls.length < 8) n.p.cls.push({ n: 'แบบที่ ' + (n.p.cls.length + 1), v: [] }); this.later(); this.form(n) } }, 'เพิ่มคลาส')); return box;
  },
  trained(n) { if (this.open === n.id) n.p.cls.forEach((k, i) => { const b = $('side').querySelector(`[data-k="${i}"]`); if (b) b.textContent = k.v.length + ' ภาพ' }); this.saved() },
  zone(el, n) { const c = el.firstChild; let a = null; const P = e => { const r = c.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 100, 0, 100), clamp((e.clientY - r.top) / r.height * 100, 0, 100)] }; c.addEventListener('pointerdown', e => { e.stopPropagation(); a = P(e); c.setPointerCapture(e.pointerId) }); c.addEventListener('pointerup', e => { if (!a) return; const b = P(e), w = Math.abs(a[0] - b[0]), H = Math.abs(a[1] - b[1]); if (w > 4 && H > 4) { Object.assign(n.p, { zx: Math.round(Math.min(a[0], b[0])), zy: Math.round(Math.min(a[1], b[1])), zw: Math.max(5, Math.round(w)), zh: Math.max(5, Math.round(H)) }); this.later(); if (this.open === n.id) this.form(n) } a = null }) },

  /* ---- แดชบอร์ด ---- */
  board() {
    const D = $('dash'); this.dash.clear(); const pg = n => (n.p._p || '').trim(), A = Flow.nodes.filter(n => BLOCKS[n.t].ui && (n.p._d ?? BLOCKS[n.t].dash)), P = [...new Set(['', ...A.map(pg)])]; if (!P.includes(this.pg)) this.pg = ''; const L = A.filter(n => pg(n) === this.pg).sort((a, b) => (a.p._o ?? 1e6 + a.x + a.y / 1e4) - (b.p._o ?? 1e6 + b.x + b.y / 1e4)); L.forEach((n, i) => n.p._o = i);
    const g = h('div', { class: 'dg' }), mv = (i, d) => { const j = i + d; if (j < 0 || j >= L.length) return; L[i].p._o = j; L[j].p._o = i; this.later(); this.board() };
    L.forEach((n, i) => { const d = BLOCKS[n.t], vw = h('div', { class: 'vw' }), ms = h('div', { class: 'ms' }), w2 = n.p._w ?? (d.wide ? 2 : 1); d.ui.make(vw, n); g.append(h('div', { class: 'dc' + (w2 > 1 ? ' w2' : '') }, h('h3', {}, nameOf(n)), vw, ms, this.edit && h('div', { class: 'row' }, h('button', { onclick: () => mv(i, -1) }, 'เลื่อนขึ้น'), h('button', { onclick: () => mv(i, 1) }, 'เลื่อนลง'), h('button', { onclick: () => { n.p._w = w2 > 1 ? 1 : 2; this.later(); this.board() } }, w2 > 1 ? 'ย่อ' : 'ขยาย'), h('button', { onclick: () => { n.p._d = false; this.later(); this.board() } }, 'ซ่อน')))); this.dash.set(n.id, { vw, ms }) });
    D.replaceChildren(h('div', { class: 'dbar' }, h('h2', {}, Flow.name), P.length > 1 && h('nav', { class: 'pgs', 'aria-label': 'หน้าแดชบอร์ด' }, P.map(p => h('button', { 'aria-pressed': String(p === this.pg), onclick: () => { this.pg = p; this.board() } }, p || 'หน้าหลัก'))), L.length && h('button', { onclick: () => { this.edit = !this.edit; this.board() } }, this.edit ? 'เสร็จแล้ว' : 'จัดหน้า'), h('button', { onclick: () => D.requestFullscreen?.().catch(() => { }) }, 'เต็มจอ')), L.length ? g : h('p', {}, 'ยังไม่มีอะไรบนแดชบอร์ด วางบล็อกหมวดแสดงผล สวิตช์ หรือแถบเลื่อนในผัง แล้วจะขึ้นที่นี่เอง')); for (const n of L) this.paint(n);
  },
  go(m) { this.mode = m; document.body.dataset.mode = m; $('dash').hidden = m !== 'dash'; $('home').hidden = m !== 'home'; if (m === 'home') { this.flush(); Home.draw(); return } for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === m); if (m === 'dash') this.board(); else { for (const n of Flow.nodes) this.paint(n); this.wires() } },

  /* ---- Maker Lab ข้างผัง ---- */
  async maker() {
    const { list, err } = Board.parts(); if (!list.length) { Dlg.noBoard(); return } if (err.length) { this.toast(err[0]); return } if (!Board.near) { Dlg.code(); return }
    $('ml').hidden = false; $('b-ml').setAttribute('aria-pressed', 'true'); $('mlf').replaceChildren(h('p', {}, 'กำลังเปิดบอร์ดจำลอง...')); setTimeout(() => this.fit(), 0);
    try { await Board.open($('mlf')); this.toast('บอร์ดต่อกับผังแล้ว กด “รัน” ครั้งเดียว ทำงานพร้อมกันทั้งสองฝั่ง'); if (Run.on) Board.play(true) } catch (e) { $('mlf').replaceChildren(h('p', {}, e.message)) }
  },
  unmake() { Board.close(); $('ml').hidden = true; $('b-ml').setAttribute('aria-pressed', 'false') },
  load(o, msg) { Run.stop(); this.unmake(); this.flush(); let k = 0; try { k = Flow.load(o) } catch (e) { this.toast(e.message); return false } this.undo = []; this.redo = []; this.cur = JSON.stringify(Flow.json()); this.sel.clear(); this.wire = null; this.open = null; this.pg = ''; this.files.clear(); this.lastAdd = null; this.all(); this.go('flow'); this.fit(); this.store(); Lesson.show(); if (msg || k) this.toast(k ? `ข้าม ${k} บล็อกที่รุ่นนี้ไม่รู้จัก` : msg); return true },
  blank(name = 'งานไม่มีชื่อ', lesson = null) { this.load({ nodes: [], wires: [], name, lesson, id: uid(8) }) }
};

/* ---------- กล่องต่าง ๆ ---------- */
const Dlg = {
  show(t, ...k) { const d = $('dlg'); d.replaceChildren(h('div', { class: 'dh' }, h('h2', {}, t), h('button', { onclick: () => d.close() }, 'ปิด')), h('div', { class: 'db' }, ...k)); if (!d.open) d.showModal() },
  close() { $('dlg').close() },
  lessons() { const R = h('div'); if (Acct.api) this.rooms(R); const D = LS.get('ben2aiot:done', {}), S = Acct.best(); this.show('บทเรียน', h('p', {}, `ผ่านแล้ว ${LESSONS.filter(l => D[l.id]).length} จาก ${LESSONS.length} บท ระบบตรวจให้ทีละขั้นขณะทำ (7 คะแนน) และมีคำถามท้ายบท 3 ข้อ (3 คะแนน) งานเดิมถูกเก็บไว้ใน “งานของฉัน”`), R, h('div', { class: 'ls' }, LESSONS.map((l, i) => h('button', { class: 'li' + (D[l.id] ? ' ok' : ''), onclick: () => { this.close(); Lesson.start(l) } }, h('b', {}, `${i + 1}. ${l.t}`), h('small', {}, l.d), h('small', {}, `${l.lv} · ราว ${l.min} นาที${S[i + 1] !== undefined ? ` · ได้ ${S[i + 1]}/10` : ''}`))))) },
  examples() { const G = [...new Set(EXAMPLES.map(e => e.g))]; this.show('ตัวอย่าง', ...G.flatMap(g => [h('h3', {}, g), h('div', { class: 'ls' }, EXAMPLES.filter(e => e.g === g).map(e => h('button', { class: 'li', onclick: () => { this.close(); UI.load({ ...structuredClone(e.f), id: uid(8) }, 'เปิดตัวอย่างแล้ว กดรันได้เลย') && UI.tidy() } }, h('b', {}, e.f.name), h('small', {}, e.d), e.need && h('small', {}, 'ใช้: ' + e.need))))])) },
  works() {
    UI.flush(); const L = Store.list(), f = h('input', { type: 'file', accept: '.json', hidden: true, onchange: async e => { const x = e.target.files[0]; if (!x) return; try { const o = JSON.parse(await x.text()); this.close(); UI.load({ ...o, id: uid(8) }, 'เปิดไฟล์แล้ว') } catch { UI.toast('ไฟล์นี้เปิดไม่ได้') } } });
    Acct.works = null; Acct.err = ''; this.show('งานของฉัน', Acct.box(), h('h3', {}, 'งานในเครื่องนี้'), h('div', { class: 'row' }, h('button', { class: 'pri', onclick: () => { this.close(); UI.blank() } }, 'งานใหม่'), h('button', { onclick: () => f.click() }, 'เปิดไฟล์'), h('button', { onclick: () => UI.download(Flow.name + '.json', JSON.stringify(Flow.json(true))) }, 'ส่งออกไฟล์'), h('button', { onclick: async () => { const s = await Link.enc(Flow.json(true)), u = location.href.split('#')[0] + '#p=' + s; if (u.length > 30000) UI.toast('งานนี้มีรูปหรือโมเดลอยู่ ลิงก์จะยาวเกินไป ให้ส่งออกเป็นไฟล์แทน'); else UI.copy(u, 'คัดลอกลิงก์แล้ว ส่งใน Classroom ได้เลย') } }, 'คัดลอกลิงก์แชร์'), f), h('p', {}, 'งานเก็บอยู่ในเบราว์เซอร์เครื่องนี้ ถ้าใช้คอมห้องเรียนให้ส่งออกไฟล์หรือเก็บลิงก์ไว้ รหัสลับ เช่น โทเคนบอต จะไม่ติดไปด้วย'), h('div', { class: 'ls' }, L.map(w => h('div', { class: 'wk' }, h('button', { class: 'li', onclick: () => { const o = Store.read(w.id); if (o) { this.close(); UI.load(o) } } }, h('b', {}, w.name + (w.id === Flow.id ? ' (เปิดอยู่)' : '')), h('small', {}, `${w.n} บล็อก · ${new Date(w.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}`)), w.id !== Flow.id && h('button', { class: 'dan', onclick: e => { const b = e.currentTarget; if (b.textContent === 'ลบ') { b.textContent = 'ยืนยันลบ'; return } Store.del(w.id); this.works() } }, 'ลบ')))), h('h3', {}, 'สำหรับครู'), h('div', { class: 'row' }, h('button', { onclick: () => this.teacher() }, 'คะแนนและตรวจซ้ำ'), h('button', { onclick: () => this.build() }, 'สร้างโจทย์จากผังนี้'))); Acct.list();
  },
  net() {
    const st = () => !Bus.real ? 'อยู่ในหน้านี้ ไม่ใช้อินเทอร์เน็ต' : Bus.st === 2 ? `ต่อ ${Bus.host} แล้ว` : Bus.err || 'กำลังต่อ...', p = h('p', {}, st()); Bus.onState = () => { p.textContent = st(); net() };
    const g = h('input', { type: 'text', value: Bus.group, maxlength: 12, 'aria-label': 'รหัสกลุ่ม' });
    this.show('เชื่อมต่อ', h('h3', {}, 'ช่องทางข้อความ MQTT'), h('div', { class: 'row' }, h('button', { class: Bus.real ? '' : 'pri', onclick: () => { Bus.mode(false); this.net() } }, 'ในหน้านี้'), h('button', { class: Bus.real ? 'pri' : '', onclick: () => { if (ONCLAUDE) { UI.toast('ใช้ broker จริงได้เมื่อเปิดจากเว็บโรงเรียน'); return } Bus.mode(true); this.net() } }, 'ผ่านอินเทอร์เน็ต (broker จริง)')), p,
      h('p', {}, '“ในหน้านี้” พอสำหรับบอร์ดจำลองที่เปิดข้างผัง เลือก “ผ่านอินเทอร์เน็ต” เมื่อใช้ ESP32 จริง มือถือ หรือคอมหลายเครื่อง'),
      h('label', { class: 'fd' }, h('span', {}, 'broker'), (() => { const s = h('select', { onchange: e => { Bus.host = e.target.value; Bus.save(); if (Bus.real) Bus.mode(true) } }, Object.keys(BROKERS).map(k => h('option', { value: k }, k))); s.value = Bus.host; return s })()), h('label', { class: 'fd' }, h('span', {}, 'รหัสกลุ่ม (ใช้ชุดเดียวกับ Maker Lab)'), g), h('button', { onclick: () => { const v = g.value.trim().toLowerCase(); if (!/^[a-z0-9]{3,12}$/.test(v)) { UI.toast('รหัสกลุ่มใช้ a-z และ 0-9 ยาว 3–12 ตัว'); return } Run.stop(); Bus.group = v; Bus.save(); if (Bus.real) Bus.mode(true); UI.toast('ใช้รหัสกลุ่ม ' + v) } }, 'ใช้รหัสนี้'),
      h('div', { class: 'nt', style: 'margin-top:12px' }, 'broker สาธารณะใครก็อ่านและส่งข้อความได้ ห้ามส่งชื่อ รหัสผ่าน หรือภาพนักเรียน และห้ามใช้สั่งอุปกรณ์ไฟบ้าน'),
      h('h3', {}, 'บอร์ดจริงทางสาย USB'), h('div', { class: 'row' }, h('button', { class: Usb.port ? '' : 'pri', onclick: async () => { try { Usb.port ? await Usb.close() : await Usb.open() } catch (e) { if (e.name !== 'NotFoundError') UI.toast(e.name === 'Error' ? e.message : 'เปิดพอร์ตไม่ได้ ปิด Serial Monitor ของ Arduino IDE ก่อน') } this.net() } }, Usb.port ? 'เลิกต่อ' : 'ต่อสาย USB')), h('p', {}, Usb.port ? 'ต่ออยู่ที่ 115200 baud' : 'ใช้ Chrome หรือ Edge บนคอมพิวเตอร์ อัปโหลดโค้ดแบบ USB จากปุ่ม “โค้ด ESP32” ก่อน'));
  },
  noBoard() { this.show('ใช้คู่กับ BEN2 Maker Lab', h('p', {}, 'ผังนี้ยังไม่มีบล็อกของบอร์ด ESP32 วาง “อ่านเซนเซอร์จากบอร์ด” (หมวดรับเข้า) หรือ “สั่งอุปกรณ์บนบอร์ด” (หมวดส่งออก) แล้วกดปุ่มนี้อีกครั้ง ระบบจะต่อวงจรและเขียนโค้ดให้ แล้วเปิดบอร์ดจำลองข้างผัง'), h('div', { class: 'row' }, h('button', { class: 'pri', onclick: () => { this.close(); const e = EXAMPLES.find(e => e.f.name.startsWith('สมาร์ทฟาร์ม')); UI.load({ ...structuredClone(e.f), id: uid(8) }, 'เปิดตัวอย่างแล้ว กดปุ่ม Maker Lab ได้เลย') && UI.tidy() } }, 'เปิดตัวอย่างสมาร์ทฟาร์ม'), h('button', { onclick: () => { this.close(); Pal.show('board') } }, 'ดูบล็อกบอร์ด'))) },
  async code(via = 'sim') {
    const { list, err } = Board.parts(); if (!list.length) { this.noBoard(); return } const c = Board.code(via === 'usb' ? 'usb' : 'wifi', via !== 'sim'), url = await Board.link(), tab = (k, n) => h('button', { class: via === k ? 'pri' : '', onclick: () => this.code(k) }, n);
    this.show('โค้ด ESP32 จากผังนี้', h('div', { class: 'row' }, tab('sim', 'บอร์ดจำลอง'), tab('wifi', 'บอร์ดจริงผ่าน WiFi'), tab('usb', 'บอร์ดจริงผ่านสาย USB')), err.length ? h('div', { class: 'nt' }, err.join(' · ')) : null,
      h('p', {}, { sim: 'กดเปิดใน Maker Lab จะได้ทั้งวงจรและโค้ด จากนั้นเปิดแท็บ IoT เลือก “MQTT จริง” แล้วกดรัน ส่วนหน้านี้เลือก “ผ่านอินเทอร์เน็ต” ในเมนูเชื่อมต่อ', wifi: 'แก้ชื่อและรหัส WiFi สองบรรทัดบน แล้วอัปโหลดด้วย Arduino IDE ต้องติดตั้งไลบรารี PubSubClient และไลบรารีของอุปกรณ์ที่ใช้ หน้านี้ต้องเลือก “ผ่านอินเทอร์เน็ต” ในเมนูเชื่อมต่อ', usb: 'อัปโหลดโค้ดนี้ แล้วกด “ต่อสาย USB” ในเมนูเชื่อมต่อ ไม่ต้องใช้ WiFi' }[via]),
      h('pre', {}, c), h('div', { class: 'row' }, h('button', { class: 'pri', onclick: () => UI.copy(c, 'คัดลอกโค้ดแล้ว') }, 'คัดลอกโค้ด'), via === 'sim' && h('a', { href: url, target: '_blank', rel: 'noopener', class: 'lk' }, 'เปิดใน Maker Lab (แท็บใหม่ งานเดิมที่ค้างใน Maker Lab จะถูกแทนที่)')), h('h3', {}, 'ขาที่ใช้'), h('p', {}, list.map(p => `${p.D.n} → ${p.D.part === 'lcd' ? 'SDA 21, SCL 22' : p.D.part === 'hcsr04' ? `TRIG ${TRIG}, ECHO ${p.pin}` : 'GPIO ' + p.pin}`).join(' · ')));
  },
  help() { this.show('วิธีใช้', h('h3', {}, 'สามขั้นตอน'), h('p', {}, '1) แตะหรือลากบล็อกจากถาดด้านล่างมาวาง 2) ลากจากจุดขวาของบล็อกหนึ่งไปจุดซ้ายของอีกบล็อก หรือแตะทีละจุด 3) กดรัน'), h('h3', {}, 'สีของจุดต่อ'), h('p', {}, 'สีบอกชนิดข้อมูล จุดที่ต่อกันได้จะเด่นขึ้นตอนลากสาย ส่วนสายเป็นสีเหลืองเมื่อมีค่าไหลอยู่'), h('p', {}, Object.values(TYPES).map(t => h('span', { style: `display:inline-flex;align-items:center;gap:6px;margin-right:16px` }, h('i', { style: `width:13px;height:13px;border-radius:50%;background:${t.c}` }), t.n))), h('h3', {}, 'ปุ่มลัด'), h('p', {}, 'Ctrl+Z เลิกทำ · Ctrl+C และ Ctrl+V คัดลอกวาง · Ctrl+A เลือกทั้งหมด · Delete ลบ · Shift+ลาก เลือกหลายบล็อก · ล้อเมาส์ ย่อขยาย'), h('h3', {}, 'ความเป็นส่วนตัว'), h('p', {}, 'AI ภาพและการจำแนกเสียงทำงานในเครื่องนี้ ภาพจากกล้องไม่ถูกส่งไปไหน เว้นแต่ต่อบล็อกส่งออกเอง และเราปิดการส่งสถิติการใช้งานของไลบรารี AI ไปที่ Google แล้ว บล็อก “ฟังคำพูด” ใช้บริการของเบราว์เซอร์ เสียงจึงถูกส่งออก'), h('h3', {}, 'ครั้งแรกที่ใช้ AI'), h('p', {}, 'ต้องมีอินเทอร์เน็ตเพื่อโหลดโมเดลขนาด 1–20 MB ผล AI ผิดพลาดได้ อย่าใช้ตัดสินเรื่องสำคัญโดยไม่มีคนตรวจ'), h('p', { class: 'nt' }, `${Object.keys(BLOCKS).length} บล็อก · MediaPipe, ONNX Runtime, Tesseract.js, PP-OCRv5, open-image-models, jsQR, face-api (vladmandic), Silero VAD, Pyodide, hls.js, Leaflet, three.js แผนที่ © OpenStreetMap`), h('button', { onclick: () => Ready.show() }, 'ตรวจความพร้อมของเครื่อง')) }
};

/* ---------- บทเรียน ---------- */
const Lesson = {
  cur: null, ok: [], qz: [],
  start(l) { l.st ? UI.load({ ...structuredClone(l.st), name: l.t, lesson: l.id, id: uid(8) }) : UI.blank((l.task ? '' : 'บทเรียน: ') + l.t, l.id) },
  show() { this.cur = lessonOf(Flow.lesson); this.ok = this.cur ? LS.get('ben2aiot:st:' + Flow.id, []) : []; this.qz = this.cur ? LS.get('ben2aiot:qz:' + Flow.id, []) : []; this.draw() },
  draw() {
    const e = $('lesson'), l = this.cur; e.hidden = !l; if (!l) return; const i = LESSONS.indexOf(l), all = l.s.every((_, k) => this.ok[k]);
    e.innerHTML = `<details open><summary>${l.task ? '' : i + 1 + '. '}${esc(l.t)}</summary><p>${esc(l.d)}</p><ol>${l.s.map((s, k) => `<li class="${this.ok[k] ? 'ok' : ''}">${esc(s[0])}</li>`).join('')}</ol></details>`;
    e.append(h('div', {}, Acct.api && l.q?.length && h('button', { class: all && !this.qz.length ? 'pri' : '', onclick: () => Dlg.quiz() }, this.qz.length ? 'ดูเฉลยคำถาม' : `คำถาม ${l.q.length} ข้อ`), Acct.api && h('button', { class: all && (this.qz.length || !l.q?.length) ? 'pri' : '', onclick: () => Dlg.submit() }, `ส่งงาน ${Acct.score(l, this.ok)}/10`), all && !l.task && LESSONS[i + 1] && h('button', { onclick: () => this.start(LESSONS[i + 1]) }, 'บทต่อไป'), h('button', { onclick: () => { Flow.lesson = null; UI.commit(); this.show() } }, 'เลิกบทเรียน')));
  },
  tick() { const l = this.cur; if (!l || UI.quiet) return; let ch = 0; l.s.forEach((s, k) => { if (!this.ok[k] && (l.task || k === 0 || this.ok[k - 1])) { let r = false; try { r = s[1]() } catch { } if (r) { this.ok[k] = true; ch = 1 } } }); if (!ch) return; LS.set('ben2aiot:st:' + Flow.id, this.ok); Acct.mark(l, this.ok, this.qz); this.draw(); if (l.s.every((_, k) => this.ok[k])) { const D = LS.get('ben2aiot:done', {}); D[l.id] = true; LS.set('ben2aiot:done', D); UI.toast(`ผ่านครบทุกขั้นแล้ว${l.q?.length && !this.qz.length ? ' ต่อไปตอบคำถาม' : ''}`) } }
};

/* ---------- ถาดบล็อก ---------- */
const Pal = {
  f: 'in', full: false, shut: false,
  tile(b) { const f = famOf(b.type); return h('button', { class: 'tl', 'data-t': b.type, title: b.desc, style: `--c:${f.color}`, html: iconOf(b.type) + `<span>${esc(b.name)}</span>` }) },
  item(b) { const f = famOf(b.type); return h('button', { class: 'pb', 'data-t': b.type, style: `--c:${f.color}`, html: `<i class="ci">${iconOf(b.type)}</i><span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></span>` }) },
  draw() {
    const A = Object.values(BLOCKS), q = $('q').value.trim().toLowerCase(), big = this.full || !!q, L = $('plist'), T = $('tiles'), F = FAMS.find(f => f.id === this.f), I = A.filter(b => famId(b) === F.id);
    $('pal').classList.toggle('full', big); L.hidden = !big; T.hidden = big || this.shut; $('t-pal').textContent = big ? 'ย่อถาด' : this.shut ? 'เปิดถาด' : 'ซ่อนถาด'; $('t-pal').setAttribute('aria-expanded', String(big || !this.shut));
    $('fams').replaceChildren(...FAMS.map(f => h('button', { 'data-f': f.id, 'aria-pressed': String(f === F && !q && !T.hidden || f === F && this.full && !q), style: `--c:${f.color}`, onclick: () => { this.f = f.id; this.shut = false; $('q').value = ''; L.scrollTop = T.scrollLeft = 0; this.draw() } }, h('i', { class: 'ci', html: svg(f.icon) }), f.name, h('small', {}, A.filter(b => famId(b) === f.id).length))));
    if (q) { const R = A.filter(b => (b.name + b.desc + b.type + b.cat + catOf(b.type).name + famOf(b.type).name).toLowerCase().includes(q)); L.replaceChildren(R.length ? h('div', { class: 'pg' }, R.map(b => this.item(b))) : h('p', {}, 'ไม่พบบล็อกนี้ ลองคำที่สั้นลง')) }
    else if (big) L.replaceChildren(...CATS.flatMap(c => { const K = I.filter(b => b.cat === c.id); return K.length ? [h('h3', {}, c.name), h('div', { class: 'pg' }, K.map(b => this.item(b)))] : [] }));
    else if (!this.shut) T.replaceChildren(...F.top.map(t => this.tile(BLOCKS[t])), h('button', { class: 'all', onclick: () => { this.full = true; this.draw() } }, 'ดูทั้งหมด', h('br'), `${I.length} บล็อก`));
  },
  show(c) { this.f = c === 'board' ? 'in' : famId(Object.values(BLOCKS).find(b => b.cat === c)); this.shut = false; $('q').value = ''; this.draw() },
  fold() { if (!this.full && !$('q').value) return; this.full = false; $('q').value = ''; this.draw() },
  init() {
    const L = $('pal'); let g = null; this.shut = LS.get('ben2aiot:tray', innerHeight < 560) === true;
    L.addEventListener('pointerdown', e => { const b = e.target.closest('[data-t]'); if (!b || e.pointerType !== 'mouse' || e.button) return; const t = b.dataset.t, x = e.clientX, y = e.clientY; const mv = e => { if (!g && Math.hypot(e.clientX - x, e.clientY - y) > 6) { g = h('div', { id: 'ghost', style: `--c:${famOf(t).color}`, html: iconOf(t) + esc(BLOCKS[t].name) }); document.body.append(g); this.fold() } if (g) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px' } }, up = e => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (!g) return; g.remove(); g = null; this.skip = true; setTimeout(() => this.skip = false, 0); if (document.elementFromPoint(e.clientX, e.clientY)?.closest('#stage,#side')) { const [X, Y] = UI.at(e.clientX, e.clientY); UI.lastAdd = UI.add(t, Math.round((X - 116) / 10) * 10, Math.round((Y - 24) / 10) * 10).id; UI.reveal() } }; addEventListener('pointermove', mv); addEventListener('pointerup', up) });
    L.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b || this.skip) return; this.fold(); UI.addMid(b.dataset.t) });
    $('q').oninput = () => this.draw(); $('q').placeholder = `ค้นหา ${Object.keys(BLOCKS).length} บล็อก`; $('pal').addEventListener('keydown', e => { if (e.key === 'Escape') this.fold() });
    $('t-pal').onclick = () => { if (this.full || $('q').value) this.fold(); else { this.shut = !this.shut; LS.set('ben2aiot:tray', this.shut); this.draw() } }; this.draw();
  }
};

/* ---------- เมาส์ นิ้ว และแป้นพิมพ์บนผัง ---------- */
const Hand = {
  P: new Map(), a: null, pend: null,
  init() {
    const S = $('stage'); S.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', e => this.move(e)); addEventListener('pointerup', e => this.up(e)); addEventListener('pointercancel', e => { this.P.delete(e.pointerId); this.a = null; $('side').classList.remove('away'); this.hint(null) });
    S.addEventListener('wheel', e => { if (e.target.closest('#lesson,.scr')) return; e.preventDefault(); if (e.ctrlKey || (!e.deltaX && Math.abs(e.deltaY) >= 50)) UI.zoom(Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? .01 : .0015)), e.clientX, e.clientY); else { UI.view.x -= e.deltaX; UI.view.y -= e.deltaY; UI.xf() } }, { passive: false });
    addEventListener('keydown', e => this.key(e));
  },
  hint(p) { const S = $('stage'); S.classList.toggle('link', !!p); document.querySelectorAll('.pt.go').forEach(x => x.classList.remove('go')); if (!p) { $('tmp')?.setAttribute('d', ''); return } const me = Flow.port(p.id, p.side, p.p).t; for (const n of Flow.nodes) for (const q of BLOCKS[n.t][p.side === 'out' ? 'in' : 'out']) if (n.id !== p.id && (p.side === 'out' ? fits(me, q.t) : fits(q.t, me))) UI.cards.get(n.id).el.querySelector(`.pt[data-s=${p.side === 'out' ? 'in' : 'out'}][data-p="${q.id}"]`).classList.add('go'); UI.cards.get(p.id).el.querySelector(`.pt[data-s=${p.side}][data-p="${p.p}"]`).classList.add('go') },
  port(el) { const t = el?.closest?.('.pt'); return t && { id: t.closest('.nd').dataset.id, side: t.dataset.s, p: t.dataset.p } },
  join(a, b) { if (a.side === b.side) { UI.toast('ต่อจากช่องออก (ขวา) ไปช่องเข้า (ซ้าย)'); return } const [o, i] = a.side === 'out' ? [a, b] : [b, a], e = Flow.link(o.id, o.p, i.id, i.p); if (e) UI.toast(e); else { UI.changed(); const c = Run.C.get(o.id), v = Flow.node(o.id).s.o?.[o.p]; if (Run.on && c && v !== undefined) Run.emit(c.n, o.p, v) } },
  down(e) {
    if (e.target.closest('#tools,#zoom,#lesson,#empty button') || e.button > 1) return; this.P.set(e.pointerId, [e.clientX, e.clientY]);
    if (this.P.size === 2) { const [a, b] = [...this.P.values()]; this.a = { k: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; this.hint(null); return }
    document.activeElement?.blur?.(); const p = this.port(e.target), nd = e.target.closest('.nd'), g = e.target.closest('#wires g');
    if (p && e.button === 0) { if (this.pend) { const q = this.pend; this.pend = null; this.hint(null); if (q.id !== p.id) this.join(q, p); return } this.a = { k: 'wire', p, x: e.clientX, y: e.clientY }; this.hint(p); return }
    if (this.pend) { this.pend = null; this.hint(null) }
    if (nd && e.button === 0) { const id = nd.dataset.id; if (e.shiftKey) UI.pick([id], true, true); else if (!UI.sel.has(id)) UI.pick([id], false, true); if (e.target.closest('input,button,textarea,select,.scr')) { this.P.delete(e.pointerId); return } if (!nd.classList.contains('frame')) $('nodes').append(nd); this.a = { k: 'node', x: e.clientX, y: e.clientY, o: UI.withIn([...UI.sel]).map(i => { const n = Flow.node(i); return [n, n.x, n.y] }) }; return }
    if (g) { UI.pick([]); UI.wire = Flow.wires[g.dataset.i]; UI.wires(); UI.bar(); const w = UI.wire, v = Flow.node(w.a).s.o?.[w.ap]; if (v !== undefined) UI.toast('ค่าล่าสุด: ' + toText(v).slice(0, 120)); this.P.delete(e.pointerId); return }
    if (e.shiftKey && e.button === 0) { this.a = { k: 'box', x: e.clientX, y: e.clientY }; return } this.a = { k: 'pan', x: e.clientX, y: e.clientY, v: { ...UI.view } }; $('stage').classList.add('pan'); Pal.fold();
  },
  move(e) {
    if (this.P.has(e.pointerId)) this.P.set(e.pointerId, [e.clientX, e.clientY]); const a = this.a; if (this.pend && !a) { this.tmp(this.pend, e); return } if (!a || !this.P.has(e.pointerId)) return;
    if (a.k === 'pinch') { if (this.P.size < 2) return; const [p, q] = [...this.P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; UI.view.x += m[0] - a.m[0]; UI.view.y += m[1] - a.m[1]; UI.zoom(d / a.d, ...m); a.d = d; a.m = m; return }
    const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.mv && Math.hypot(dx, dy) < 4) return; if (!a.mv && a.k === 'node') $('side').classList.add('away'); a.mv = true;
    if (a.k === 'pan') { UI.view.x = a.v.x + dx; UI.view.y = a.v.y + dy; UI.xf() }
    else if (a.k === 'node') { for (const [n, x, y] of a.o) { n.x = Math.round((x + dx / UI.view.k) / 10) * 10; n.y = Math.round((y + dy / UI.view.k) / 10) * 10; const s = UI.cards.get(n.id).el.style; s.left = n.x + 'px'; s.top = n.y + 'px' } UI.wires() }
    else if (a.k === 'wire') this.tmp(a.p, e);
    else if (a.k === 'box') { const r = $('stage').getBoundingClientRect(), b = $('lasso'); b.hidden = false; Object.assign(b.style, { left: Math.min(a.x, e.clientX) - r.left + 'px', top: Math.min(a.y, e.clientY) - r.top + 'px', width: Math.abs(dx) + 'px', height: Math.abs(dy) + 'px' }) }
  },
  tmp(p, e) { const d = UI.dot(p.id, p.side, p.p), m = UI.at(e.clientX, e.clientY); $('tmp').setAttribute('d', p.side === 'out' ? UI.curve(d, m) : UI.curve(m, d)) },
  up(e) {
    if (!this.P.delete(e.pointerId)) return; const a = this.a; this.a = null; $('stage').classList.remove('pan'); $('side').classList.remove('away'); if (!a) return;
    if (a.k === 'wire') { if (!a.mv) { this.pend = a.p; this.hint(a.p); return } this.hint(null); const el = document.elementFromPoint(e.clientX, e.clientY); let q = this.port(el); const nd = el?.closest?.('.nd'); if (!q && nd && nd.dataset.id !== a.p.id) { const s = a.p.side === 'out' ? 'in' : 'out', me = Flow.port(a.p.id, a.p.side, a.p.p).t, L = BLOCKS[Flow.node(nd.dataset.id).t][s].filter(x => s === 'in' ? fits(me, x.t) : fits(x.t, me)), x = L.find(x => !Flow.wires.some(w => s === 'in' && w.b === nd.dataset.id && w.bp === x.id)) || L[0]; if (x) q = { id: nd.dataset.id, side: s, p: x.id } } if (q && q.id !== a.p.id) this.join(a.p, q) }
    else if (a.k === 'node') { if (a.mv) UI.commit(); else UI.side(); UI.reveal() } else if (a.k === 'pan' && !a.mv) UI.pick([]);
    else if (a.k === 'box') { $('lasso').hidden = true; const [x0, y0] = UI.at(Math.min(a.x, e.clientX), Math.min(a.y, e.clientY)), [x1, y1] = UI.at(Math.max(a.x, e.clientX), Math.max(a.y, e.clientY)); UI.pick(Flow.nodes.filter(n => { const el = UI.cards.get(n.id).el; return n.x < x1 && n.x + el.offsetWidth > x0 && n.y < y1 && n.y + el.offsetHeight > y0 }).map(n => n.id)) }
  },
  key(e) {
    if ($('dlg').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || UI.mode !== 'flow') return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), go = f => { e.preventDefault(); f() };
    if (c && k === 'z') go(() => e.shiftKey ? UI.back('redo', 'undo') : UI.back('undo', 'redo')); else if (c && k === 'y') go(() => UI.back('redo', 'undo')); else if (c && k === 'a') go(() => UI.pick(Flow.nodes.map(n => n.id))); else if (c && k === 'c' && UI.sel.size) go(() => { this.cb = UI.clip(); UI.toast(`คัดลอก ${UI.sel.size} บล็อก`) }); else if (c && k === 'v' && this.cb) go(() => UI.paste(this.cb)); else if (c && k === 'd' && UI.sel.size) go(() => UI.paste(UI.clip())); else if ((k === 'delete' || k === 'backspace') && (UI.sel.size || UI.wire)) go(() => UI.remove()); else if (k === 'escape') { this.pend = null; this.hint(null); UI.pick([]) }
    else if (k.startsWith('arrow') && UI.sel.size) go(() => { const d = { arrowleft: [-10, 0], arrowright: [10, 0], arrowup: [0, -10], arrowdown: [0, 10] }[k]; for (const i of UI.sel) { const n = Flow.node(i), s = UI.cards.get(i).el.style; n.x += d[0]; n.y += d[1]; s.left = n.x + 'px'; s.top = n.y + 'px' } UI.wires(); UI.later() });
  }
};
