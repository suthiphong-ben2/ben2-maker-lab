/* BEN2 AIoT Lab · โจทย์ที่ครูสร้างเอง และหน้าครู (ดูคะแนน ตรวจซ้ำ หางานที่ต้นทางเดียวกัน) */
'use strict';

/* ---------- โจทย์ของครู: เก็บในชีต “ภารกิจของครู” ร่วมกับ Maker Lab ชื่อขึ้นต้นด้วย “AIoT · ” ---------- */
const Mission = {
  get all() { return LS.get('ben2aiot:ms', {}) },
  /* เกณฑ์แต่ละข้อ → [ข้อความ, ตัวตรวจ, ตัวตรวจจากผังอย่างเดียว (ไม่ใส่ = ตัวเดียวกัน, null = ต้องรันจึงรู้), น้ำหนัก] */
  step(c) {
    const B_ = t => BLOCKS[t]?.name || t, num = (a, op, b) => OPS[op] ? OPS[op](a, b) : false;
    if (c.k === 'has') { const f = () => K.n(c.t).length >= (c.n || 1); return [`มีบล็อก “${B_(c.t)}”${c.n > 1 ? ` อย่างน้อย ${c.n} ตัว` : ''}`, f, undefined, c.p] }
    if (c.k === 'wire') { const f = () => K.wired(c.a, c.b); return [`ต่อ “${B_(c.a)}” เข้า “${B_(c.b)}”`, f, undefined, c.p] }
    if (c.k === 'opt') { const o = BLOCKS[c.t]?.opt.find(x => x.k === c.o), f = () => K.n(c.t).some(n => String(n.p[c.o]) === String(c.v)); return [`ตั้ง “${B_(c.t)}” ช่อง “${o?.l || c.o}” เป็น ${o?.o?.find(x => x[0] === c.v)?.[1] || toText(c.v)}`, f, undefined, c.p] }
    if (c.k === 'run') return [c.t === 'lamp' ? 'เมื่อรัน “ไฟสถานะ” ติด' : `เมื่อรัน “${B_(c.t)}” ได้ค่า ${{ '>': 'มากกว่า', '>=': 'อย่างน้อย', '<': 'น้อยกว่า', '<=': 'ไม่เกิน', '==': 'เท่ากับ' }[c.op]} ${c.v}`, () => K.got(c.t, s => c.t === 'lamp' ? s.v === true : num(toNum(s.v), c.op, c.v)), null, c.p];
    return ['เกณฑ์ที่รุ่นนี้ไม่รู้จัก', () => false, null, c.p];
  },
  make(id, j) { const d = j.d || j; return { id: 't-' + id, task: id, t: j.t.startsWith(TAG) ? j.t.slice(TAG.length) : j.t, d: d.g || '', s: (d.c || []).slice(0, 20).map(c => this.step(c)), q: (d.q || []).slice(0, 5), st: d.st || null, due: j.due || 0, lv: 'โจทย์จากครู', min: 0 } },
  get(id) { const m = this.all[id]; return m ? this.make(id, m) : null },
  async load(id) { if (!/^\w{4,20}$/.test(id)) throw new Error('รหัสโจทย์ไม่ถูกต้อง'); try { const j = await Acct.call({ a: 'task_get', id }), d = await Link.dec(j.data); if (!d?.aiot) throw new Error('โจทย์นี้เป็นของ Maker Lab'); const A = this.all; A[id] = { t: j.t, due: j.due, on: j.on, d }; for (const k of Object.keys(A).slice(0, -30)) delete A[k]; LS.set('ben2aiot:ms', A) } catch (e) { if (!e.net || !this.all[id]) throw e } return this.get(id) },
  async open(id) { try { const l = await this.load(id), old = Store.list().find(w => Store.read(w.id)?.lesson === l.id); Dlg.close(); if (old) UI.load(Store.read(old.id), 'ทำต่อจากงานเดิม'); else Lesson.start(l) } catch (e) { UI.toast(e.message) } },
  link: id => location.href.split('#')[0].split('?')[0] + '#t=' + id,
  /* อ่านผังที่เปิดอยู่ แล้วเสนอเกณฑ์ที่ตรวจได้ */
  ideas() {
    const C = [], seen = new Set(), add = (c, on) => { const k = JSON.stringify(c); if (!seen.has(k)) { seen.add(k); C.push({ ...c, p: 1, on }) } }, N = Flow.nodes.filter(n => n.t !== 'note');
    for (const t of new Set(N.map(n => n.t))) { const n = N.filter(x => x.t === t).length; add({ k: 'has', t, ...(n > 1 ? { n } : {}) }, !Flow.wires.some(w => [w.a, w.b].some(i => Flow.node(i).t === t))) }
    for (const w of Flow.wires) add({ k: 'wire', a: Flow.node(w.a).t, b: Flow.node(w.b).t }, true);
    for (const n of N) { const d = defaults(n.t); for (const o of BLOCKS[n.t].opt) if (o.k && ['num', 'range', 'sel', 'bool', 'text'].includes(o.t) && !(BLOCKS[n.t].ctl && o.k === 'v') && String(n.p[o.k]) !== String(d[o.k])) add({ k: 'opt', t: n.t, o: o.k, v: n.p[o.k] }, o.t !== 'text') }
    for (const t of ['lamp', 'value', 'gauge', 'count']) if (N.some(n => n.t === t)) add(t === 'lamp' ? { k: 'run', t } : { k: 'run', t, op: '>=', v: 1 }, t === 'lamp');
    return C;
  }
};
const lessonOf = id => LESSONS.find(l => l.id === id) || (/^t-\w+$/.test(id || '') ? Mission.get(id.slice(2)) : null);

Dlg.rooms = async function (box) {
  const r = h('select', { 'aria-label': 'ห้อง', onchange: () => load() }, Acct.rooms.map(x => h('option', { value: x }, x))), L = h('div', { class: 'ls' }); try { const v = sessionStorage.getItem('ben2iot:rm'); if (Acct.rooms.includes(v)) r.value = v } catch { }
  const load = async () => { try { sessionStorage.setItem('ben2iot:rm', r.value) } catch { } L.textContent = 'กำลังโหลด...'; try { const T = (await Acct.call({ a: 'task_room', room: r.value })).tasks.filter(x => x.t.startsWith(TAG)).sort((a, b) => (a.due || 9e15) - (b.due || 9e15)); L.replaceChildren(...(T.length ? T.map(x => h('button', { class: 'li', onclick: () => Mission.open(x.id) }, h('b', {}, x.t.slice(TAG.length)), h('small', {}, x.due ? (Date.now() > x.due ? 'เลยกำหนดแล้ว ' : 'ส่งภายใน ') + Acct.when(x.due) : 'ไม่กำหนดวันส่ง'))) : [h('p', {}, 'ห้องนี้ยังไม่มีโจทย์จากครู')])) } catch (e) { L.textContent = e.message } };
  box.append(h('h3', {}, 'โจทย์จากครู'), h('label', { class: 'fd' }, h('span', {}, 'ห้องของฉัน'), r), L); load();
};

/* ---------- สร้างโจทย์ ---------- */
Dlg.build = function (key) {
  if (!Acct.api) { UI.toast('สร้างโจทย์ได้เมื่อเปิดจากเว็บโรงเรียน'); return } if (!Flow.nodes.length) { UI.toast('ทำผังเฉลยบนหน้าจอก่อน แล้วค่อยสร้างโจทย์จากผังนั้น'); return }
  const C = Mission.ideas(), t = h('input', { type: 'text', maxlength: 70, value: Flow.name }), g = h('textarea', { rows: 3, placeholder: 'อธิบายสิ่งที่นักเรียนต้องทำ' }), due = h('input', { type: 'datetime-local' }), k = h('input', { type: 'password', autocomplete: 'off', value: key || '' }), m = h('p', { role: 'status' }), st = h('select', {}, [['', 'ผังว่าง'], ['loose', 'มีบล็อกให้ แต่ต้องต่อสายเอง'], ['full', 'ผังนี้ทั้งหมด (ให้แก้หรือต่อยอด)']].map(([a, b]) => h('option', { value: a }, b)));
  const F = (n, e) => h('label', { class: 'fd' }, h('span', {}, n), e), R = h('div', { class: 'rms' }, Acct.rooms.map(r => h('label', {}, h('input', { type: 'checkbox', value: r }), r))), CL = h('div', { class: 'cr' }), QL = h('div', {});
  C.forEach((c, i) => { const on = h('input', { type: 'checkbox', onchange: () => c.on = on.checked, 'aria-label': 'ใช้เกณฑ์นี้' }); on.checked = c.on; const p = h('input', { type: 'number', min: 1, max: 10, value: 1, 'aria-label': 'น้ำหนัก', oninput: () => c.p = clamp(Math.round(+p.value) || 1, 1, 10) }), x = c.k === 'run' && c.t !== 'lamp' ? h('span', { class: 'rn' }, h('select', { 'aria-label': 'เงื่อนไข', onchange: e => { c.op = e.target.value; tx() } }, [['>=', 'อย่างน้อย'], ['>', 'มากกว่า'], ['<', 'น้อยกว่า'], ['<=', 'ไม่เกิน'], ['==', 'เท่ากับ']].map(([a, b]) => h('option', { value: a }, b))), h('input', { type: 'number', value: 1, step: 'any', 'aria-label': 'ค่า', oninput: e => { c.v = +e.target.value || 0; tx() } })) : null, s = h('span'), tx = () => s.textContent = Mission.step(c)[0]; tx(); CL.append(h('div', {}, on, h('div', {}, s, x), p)) });
  const addQ = () => { if (QL.children.length >= 5) return; const i = QL.children.length; QL.append(h('fieldset', { class: 'qb' }, h('legend', {}, `คำถามข้อ ${i + 1}`), h('input', { type: 'text', class: 'qq', placeholder: 'คำถาม', maxlength: 200 }), [0, 1, 2, 3].map(j => h('div', {}, h('input', { type: 'radio', name: 'qr' + i, value: j, checked: j === 0, 'aria-label': 'ข้อถูก' }), h('input', { type: 'text', class: 'qo', placeholder: `ตัวเลือก ${j + 1}`, maxlength: 120 }))), h('input', { type: 'text', class: 'qe', placeholder: 'คำอธิบายเฉลย (ไม่ใส่ก็ได้)', maxlength: 200 }))) };
  const go = h('button', { class: 'pri' }, 'บันทึกและสร้างลิงก์'), out = h('div'); let sure = false;
  go.onclick = async () => {
    try {
      const cs = C.filter(c => c.on).map(({ on, ...c }) => c), qs = [...QL.children].map(f => { const o = [...f.querySelectorAll('.qo')].map(e => e.value.trim()), q = f.querySelector('.qq').value.trim(), a = +f.querySelector('input[type=radio]:checked').value; if (!q) return null; const keep = o.map((x, i) => [x, i]).filter(([x]) => x); if (keep.length < 2 || !o[a]) throw new Error('คำถามต้องมีอย่างน้อย 2 ตัวเลือก และข้อถูกห้ามว่าง'); return [q, keep.map(x => x[0]), keep.findIndex(x => x[1] === a), f.querySelector('.qe').value.trim()] }).filter(Boolean);
      if (!t.value.trim()) throw new Error('ใส่ชื่อโจทย์ก่อน'); if (!cs.length && !qs.length) throw new Error('เลือกเกณฑ์อย่างน้อยหนึ่งข้อ'); if (!k.value) throw new Error('ใส่รหัสครูก่อน');
      let s = null; if (st.value) { s = Acct.bare(Flow.json()); s.name = t.value; s.lesson = null; if (st.value === 'loose') s.wires = [] }
      if (st.value === 'full' && cs.every(c => c.k !== 'run' && Mission.step(c)[1]()) && !qs.length && !sure) { sure = true; throw new Error('ผังเริ่มต้นผ่านเกณฑ์ทุกข้ออยู่แล้ว นักเรียนจะได้ 10 ทันที ให้เปลี่ยนจุดเริ่ม หรือกดบันทึกอีกครั้งถ้าตั้งใจ') }
      const data = await Link.enc({ aiot: 1, g: g.value.trim().slice(0, 1000), c: cs, q: qs, st: s }); if (data.length > 45000) throw new Error('ผังเริ่มต้นใหญ่เกินไป เอารูปหรือภาพตัวอย่างออกก่อน'); go.disabled = true; m.textContent = 'กำลังบันทึก...';
      const j = await Acct.call({ a: 'task_save', key: k.value, t: TAG + t.value.trim(), rooms: [...R.querySelectorAll('input:checked')].map(x => x.value), due: due.value ? new Date(due.value).getTime() : 0, data }); m.textContent = 'บันทึกแล้ว'; out.replaceChildren(h('div', { class: 'nt' }, h('p', { style: 'margin:0 0 8px;overflow-wrap:anywhere' }, Mission.link(j.id)), h('button', { onclick: () => UI.copy(Mission.link(j.id), 'คัดลอกลิงก์แล้ว วางใน Classroom ได้เลย') }, 'คัดลอกลิงก์')));
    } catch (e) { m.textContent = e.message; go.disabled = false }
  };
  this.show('สร้างโจทย์จากผังนี้', h('p', {}, 'ใช้ผังที่เปิดอยู่เป็นเฉลย ระบบเสนอเกณฑ์ตรวจให้จากผัง เลือกข้อที่ต้องการและตั้งน้ำหนัก คะแนนรวมจะปรับเป็นเต็ม 10'), F('ชื่อโจทย์', t), F('คำสั่ง', g), h('div', { class: 'fd' }, h('span', {}, 'ห้อง (ไม่เลือก = ทุกห้อง)'), R), F('กำหนดส่ง (ไม่ใส่ก็ได้)', due), F('นักเรียนเริ่มจาก', st), h('h3', {}, 'เกณฑ์ตรวจ'), CL, h('h3', {}, 'คำถามวัดความเข้าใจ'), QL, h('button', { onclick: addQ }, 'เพิ่มคำถาม'), h('h3', {}, 'บันทึก'), F('รหัสครู', k), h('div', { class: 'row' }, go), m, out, h('p', { class: 'nt' }, 'เกณฑ์และคำตอบส่งไปตรวจในเครื่องนักเรียน คนที่เก่งคอมอาจเปิดดูได้ จึงไม่ควรใช้เป็นข้อสอบเก็บคะแนนหลัก'));
};

/* ---------- ตรวจซ้ำในเครื่องครู ---------- */
const Recheck = {
  /* บล็อกที่รันซ้ำได้โดยไม่แตะกล้อง เน็ต หรือส่งอะไรออก */
  safe: t => { const b = BLOCKS[t]; return b && !['py', 'cast', 'listen', 'geo', 'embed', 'model3d'].includes(t) && (['logic', 'show', 'image', 'track', 'dash'].includes(b.cat) || (b.cat === 'flow' && t !== 'halt') || ['slider', 'switch', 'button', 'entry', 'const', 'fake', 'image'].includes(t)) },
  async one(l, o, run) {
    const back = JSON.stringify(Flow.json()), un = Flow.lesson, r = []; Run.stop(); UI.quiet = true;
    try {
      Flow.load(structuredClone(o.flow)); const cl = o.ok || []; l.s.forEach((s, k) => { if (!cl[k]) { r[k] = null; return } const f = s[2] === undefined ? s[1] : s[2]; if (f === null || (o.cut && /\.cls/.test(String(f)))) { r[k] = '?'; return } let v = false; try { v = !!f() } catch { } r[k] = v ? s[2] === undefined || '?' : false });
      if (run && r.includes('?')) {
        const all = Flow.nodes.every(n => this.safe(n.t)); Flow.remove(Flow.nodes.filter(n => !this.safe(n.t)).map(n => n.id)); for (const n of Flow.nodes) { if (n.t === 'fake') { n.p.per = Math.min(n.p.per, 4); n.p.s = .1 } if (['throttle', 'delay', 'timer'].includes(n.t)) n.p.s = Math.min(n.p.s, .2) }
        await Run.start(); const t = Date.now(); let i = 0; while (Date.now() - t < 5200 && r.includes('?')) { await sleep(200); i++; for (const n of Flow.nodes) { if (n.t === 'slider') { const v = n.p.min + (n.p.max - n.p.min) * (i % 11) / 10; n.p.v = v; Run.act(n, v) } if (['switch', 'button'].includes(n.t)) Run.act(n, i % 4 < 2) } l.s.forEach((s, k) => { if (r[k] === '?') try { if (s[1]()) r[k] = true } catch { } }) } Run.stop();
        if (all) l.s.forEach((s, k) => { if (r[k] === '?' && !/UI\.mode/.test(String(s[1]))) r[k] = '~' });
      }
    } finally { Run.stop(); Flow.load(JSON.parse(back)); Flow.lesson = un; UI.quiet = false; UI.all() }
    return r;
  },
  /* รหัสบล็อกสุ่มตอนวาง ถ้าสองงานมีรหัสตรงกัน แปลว่ามาจากไฟล์หรือลิงก์เดียวกัน */
  twins(L) { const out = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.col !== b.col || a.no === b.no) continue; const n = [...a.ids].filter(x => b.ids.has(x)).length; if (n >= 2 && n >= Math.min(a.ids.size, b.ids.size) * .5) out.push([a, b, n]) } return out }
};

/* ---------- หน้าครู ---------- */
Dlg.teacher = function () {
  if (!Acct.api) { UI.toast('หน้าครูใช้ได้เมื่อเปิดจากเว็บโรงเรียน'); return }
  const k = h('input', { id: 'tc-k', type: 'password', autocomplete: 'off' }), r = h('select', { id: 'tc-r' }, Acct.rooms.map(x => h('option', { value: x }, x))), m = h('p', { role: 'status' }), box = h('div', { class: 'tsc' }), tw = h('div'), ms = h('div', { class: 'ls' }); let P = [], C = [], T = [], mode = 'l', rows = [], stop = false;
  const rc = h('button', { onclick: () => recheck() }, 'ตรวจซ้ำทั้งห้อง'), tab = (id, n) => h('button', { 'data-t': id, 'aria-pressed': String(id === mode), onclick: e => { mode = id; tw.replaceChildren(); e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === id)); draw() } }, n);
  const load = async () => {
    m.textContent = 'กำลังโหลด...'; box.replaceChildren(); tw.replaceChildren(); ms.replaceChildren(); try {
      const key = k.value, [a, b] = await Promise.all([Acct.call({ a: 'list', key, room: r.value }), Acct.call({ a: 'task_list', key })]); T = b.tasks.filter(x => x.t.startsWith(TAG)).sort((x, y) => y.at - x.at); const ids = new Set(T.map(x => x.id)); rows = a.rows.filter(x => x.task ? ids.has(x.task) : x.lesson > BASE && x.lesson <= BASE + LESSONS.length).map(x => ({ ...x, col: x.task ? 't' + x.task : x.lesson - BASE })); draw();
    } catch (e) { m.textContent = e.message }
  };
  const draw = () => {
    C = mode === 'l' ? LESSONS.map((l, i) => ({ k: i + 1, n: String(i + 1), t: l.t })) : T.filter(x => !x.rooms.length || x.rooms.includes(r.value)).map((x, i) => ({ k: 't' + x.id, n: String.fromCharCode(65 + i % 26), t: x.t.slice(TAG.length) })); const ks = new Set(C.map(c => c.k)), M = new Map();
    for (const x of rows) if (ks.has(x.col)) { const q = M.get(x.no) || { no: x.no, name: x.name, em: '', s: {} }; q.em ||= x.em; q.s[x.col] = x; M.set(x.no, q) } P = [...M.values()].sort((a, b) => a.no - b.no);
    m.textContent = P.length ? `${P.length} คน แตะคะแนนเพื่อเปิดงาน · ✓ หลังชื่อ = ส่งขณะเข้าสู่ระบบ` : mode === 'l' ? 'ห้องนี้ยังไม่มีใครส่งบทเรียน AIoT' : T.length ? 'ห้องนี้ยังไม่มีใครส่งโจทย์' : 'ยังไม่มีโจทย์ ทำผังเฉลยแล้วกด “สร้างโจทย์จากผังนี้”'; rc.hidden = !P.length; const val = x => x.re ?? x.score;
    box.replaceChildren(...(P.length ? [h('table', {}, h('tr', {}, h('th', {}, 'เลขที่'), h('th', {}, 'ชื่อ'), C.map(c => h('th', { title: c.t }, c.n)), h('th', {}, 'รวม')), P.map(p => h('tr', {}, h('td', {}, p.no), h('td', { title: p.em }, p.name + (p.em ? ' ✓' : '')), C.map(c => { const x = p.s[c.k]; return h('td', { class: x?.st || '' }, x ? h('button', { title: x.why || '', 'aria-label': `เปิดงาน ${c.t} ของ ${p.name}`, onclick: () => see(x, p) }, x.re !== undefined && x.re !== x.score ? `${x.score}→${x.re}` : x.score) : '') }), h('td', {}, Object.values(p.s).reduce((a, x) => a + val(x), 0)))))] : []));
    ms.replaceChildren(...(mode === 't' ? T.map((x, i) => h('div', { class: 'li' }, h('b', {}, x.t.slice(TAG.length)), h('small', {}, `${x.rooms.join(', ') || 'ทุกห้อง'} · ${x.due ? 'ส่งภายใน ' + Acct.when(x.due) : 'ไม่กำหนดวันส่ง'}${x.on ? '' : ' · ปิดรับแล้ว'}`), h('div', { class: 'row', style: 'margin:8px 0 0' }, h('button', { onclick: () => UI.copy(Mission.link(x.id), 'คัดลอกลิงก์แล้ว') }, 'คัดลอกลิงก์'), h('button', { onclick: () => set(x, { on: !x.on }) }, x.on ? 'ปิดรับ' : 'เปิดรับ'), h('button', { class: 'dan', onclick: e => { const b = e.currentTarget; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'ยืนยันลบ'; return } set(x, { del: true }) } }, 'ลบ')))) : []));
  };
  const set = async (x, o) => { try { await Acct.call({ a: 'task_set', key: k.value, id: x.id, ...o }); await load() } catch (e) { m.textContent = e.message } };
  const fetch1 = async x => Link.dec((await Acct.call({ a: 'open', key: k.value, id: x.id })).project);
  const see = async (x, p) => { m.textContent = 'กำลังเปิดงาน...'; try { const o = await fetch1(x); if (!o?.aiot) throw new Error('งานนี้เปิดไม่ได้'); if (x.task) await Mission.load(x.task); this.close(); const id = uid(8); LS.set('ben2aiot:st:' + id, o.ok || []); LS.set('ben2aiot:qz:' + id, o.qz || []); UI.load({ ...o.flow, id, name: `งานของ ${p.name} เลขที่ ${p.no}` }, o.cut ? 'เปิดแล้ว รูปหรือภาพตัวอย่างถูกตัดออกเพราะไฟล์ใหญ่' : 'เปิดงานของนักเรียนแล้ว') } catch (e) { m.textContent = e.message } };
  const recheck = async () => {
    if (rc.dataset.b) { stop = true; return } rc.dataset.b = 1; rc.textContent = 'หยุดตรวจ'; stop = false; UI.flush(); const L = P.flatMap(p => Object.values(p.s).map(x => [x, p])), W = []; let n = 0, bad = 0, part = 0;
    for (const [x, p] of L) {
      if (stop || !$('dlg').open) break; m.textContent = `ตรวจซ้ำ ${++n}/${L.length} · ${p.name}`;
      try {
        const o = await fetch1(x), l = x.task ? await Mission.load(x.task) : LESSONS[x.lesson - BASE - 1]; if (!o?.aiot || !o.flow) throw 0; const q = await Recheck.one(l, o, true), ok = q.map(v => !!v), old = !Array.isArray(o.qz); x.re = Math.min(x.score, Score.of(old ? { ...l, q: [] } : l, ok, o.qz || [])); const F = q.map((v, i) => v === false ? i + 1 : 0).filter(Boolean), U = q.map((v, i) => v === '?' ? i + 1 : 0).filter(Boolean), V = q.map((v, i) => v === '~' ? i + 1 : 0).filter(Boolean);
        x.st = x.re < x.score ? 'bad' : U.length || V.length || old ? 'part' : 'good'; x.why = [F.length && `ผังที่ส่งไม่มีสิ่งที่ขั้น ${F.join(', ')} ต้องการ (อาจแก้ผังหลังผ่านแล้ว)`, U.length && `ขั้น ${U.join(', ')} ต้องใช้กล้อง บอร์ด หรือคนทำ ตรวจอัตโนมัติไม่ได้`, V.length && `ขั้น ${V.join(', ')} ลองรันซ้ำแล้วยังไม่เห็นผล ควรเปิดดูเอง`, old && 'ส่งก่อนมีคำถามท้ายบท', o.qn > 1 && `ตอบคำถามบทนี้ครั้งที่ ${o.qn}`].filter(Boolean).join(' · ') || 'ตรวจซ้ำผ่านทุกขั้น'; if (x.re < x.score && !F.length) x.why = 'คะแนนที่ส่งมาไม่ตรงกับงาน'; x.st === 'bad' ? bad++ : x.st === 'part' ? part++ : 0;
        const st = new Set((l.st?.nodes || []).map(z => z.id)); W.push({ no: p.no, name: p.name, col: x.col, ids: new Set(o.flow.nodes.map(z => z.id).filter(i => i.length >= 5 && !st.has(i))) });
      } catch (e) { x.st = 'bad'; x.re = e?.net ? undefined : 0; x.why = e?.net ? 'โหลดงานไม่ได้' : 'ข้อมูลงานเสียหรือไม่ใช่งาน AIoT'; bad++ } draw(); rc.dataset.b = 1;
    }
    delete rc.dataset.b; rc.textContent = 'ตรวจซ้ำทั้งห้อง'; m.textContent = `ตรวจแล้ว ${n} งาน · ควรดู ${bad} · ยืนยันได้บางขั้น ${part} · คะแนนในชีตไม่ถูกแก้ ตารางที่คัดลอกใช้คะแนนที่ตรวจใหม่`;
    const D = Recheck.twins(W), Z = P.flatMap(p => Object.values(p.s).filter(x => x.st && x.st !== 'good').map(x => [p, x])).sort((a, b) => (a[1].st > b[1].st) - (a[1].st < b[1].st)), nm = c => typeof c === 'number' ? 'บทที่ ' + c : 'โจทย์ ' + (T.find(t => 't' + t.id === c)?.t.slice(TAG.length) || ''); tw.replaceChildren(h('h3', {}, 'งานที่ควรเปิดดู'), Z.length ? h('ul', {}, Z.map(([p, x]) => h('li', { class: x.st }, `${nm(x.col)} เลขที่ ${p.no} ${p.name}: ${x.why}`))) : h('p', {}, 'ไม่มี'), h('h3', {}, 'งานที่มาจากไฟล์หรือลิงก์เดียวกัน'), D.length ? h('ul', {}, D.map(([a, b, n]) => h('li', {}, `${nm(a.col)}: เลขที่ ${a.no} ${a.name} กับเลขที่ ${b.no} ${b.name} (บล็อกต้นทางเดียวกัน ${n} ตัว)`))) : h('p', {}, 'ไม่พบ'), D.length ? h('p', { class: 'nt' }, 'อาจเป็นงานกลุ่มหรือครูแจกไฟล์เริ่มต้นเอง ให้ถามนักเรียนก่อนตัดสิน') : null);
  };
  this.show('หน้าครู: AIoT Lab', h('p', {}, 'ใช้รหัสครูเดียวกับ Maker Lab ในชีต “ส่งงาน” บทที่ 81–92 คือ AIoT บทที่ 1–12'), h('div', { class: 'tf' }, h('label', { class: 'fd' }, h('span', {}, 'รหัสครู'), k), h('label', { class: 'fd' }, h('span', {}, 'ห้อง'), r), h('button', { class: 'pri', onclick: load }, 'ดูคะแนน')), h('div', { class: 'row tb' }, tab('l', 'บทเรียน'), tab('t', 'โจทย์ของครู')), m, box, h('div', { class: 'row' }, rc, h('button', { onclick: () => P.length ? UI.copy([['เลขที่', 'ชื่อ', ...C.map(c => c.t), 'รวม'], ...P.map(p => [p.no, p.name.replace(/^([=+\-@])/, "'$1"), ...C.map(c => p.s[c.k] ? p.s[c.k].re ?? p.s[c.k].score : ''), Object.values(p.s).reduce((a, x) => a + (x.re ?? x.score), 0)])].map(r => r.join('\t')).join('\n'), 'คัดลอกตารางแล้ว วางใน Google ชีตได้เลย') : UI.toast('ยังไม่มีข้อมูล') }, 'คัดลอกตาราง'), h('button', { onclick: () => this.build(k.value) }, 'สร้างโจทย์จากผังนี้')), tw, ms);
  rc.hidden = true; k.onkeydown = e => e.key === 'Enter' && load();
};

/* ---------- วัดความแม่นการอ่านป้ายกับรูปจริงของโรงเรียน ---------- */
Dlg.bench = function () {
  const L = h('div', { class: 'bn' }), m = h('p', { role: 'status' }), R = [], norm = s => s.replace(/[\s-]/g, ''), sum = () => { const A = R.filter(r => r.want.value.trim()), g = A.filter(r => norm(r.want.value) === norm(r.got.no)).length; for (const r of R) { const w = r.want.value.trim(); r.res.textContent = !w ? '' : norm(w) === norm(r.got.no) ? 'ถูก' : 'ผิด'; r.res.className = w ? norm(w) === norm(r.got.no) ? 'ok' : 'no' : '' } m.textContent = `อ่านแล้ว ${R.length} รูป พบป้าย ${R.filter(r => r.got.box).length}${A.length ? ` · ถูก ${g} จาก ${A.length} ที่ใส่เฉลย (${Math.round(g / A.length * 100)}%)` : ' · ใส่ทะเบียนจริงเพื่อคิดความแม่น'}` };
  const f = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async e => { const c = { say: t => m.textContent = t, p: {}, st: {} }; for (const x of [...e.target.files].slice(0, 100)) { m.textContent = 'กำลังอ่าน ' + x.name; try { const im = await Img.blob(x), d = await AI.findPlates(c, im), b = d.items[0], cut = b ? Img.crop(im, b.x, b.y, b.w, b.h) : Img.fit(im, im.width, im.height, 240), got = b ? { ...await AI.readThai(c, cut), box: b } : { no: '', pv: '', conf: 0 }, w = /(\d?[ก-ฮ]{1,3})[\s_-]*(\d{1,4})/.exec(x.name), want = h('input', { type: 'text', value: w ? `${w[1]} ${w[2]}` : '', placeholder: 'ทะเบียนจริง', 'aria-label': 'ทะเบียนจริง', oninput: sum }), res = h('span'); R.push({ name: x.name, got, want, res }); L.append(h('div', {}, h('img', { src: Img.fit(cut, cut.width, cut.height, 240).toDataURL('image/jpeg', .8), alt: '' }), h('div', {}, h('b', {}, got.box ? got.no || 'อ่านไม่ออก' : 'ไม่พบป้าย'), ` ${got.pv} ${got.conf ? got.conf + '%' : ''}`, want), res)) } catch (q) { m.textContent = q.message; return } sum() } } });
  this.show('วัดความแม่นกับรูปจริง', h('p', {}, 'เลือกรูปรถหลายรูปพร้อมกัน ใส่ทะเบียนจริงในช่อง หรือตั้งชื่อไฟล์เป็นทะเบียน เช่น 1กข 1234.jpg ระบบจะคิดเปอร์เซ็นต์ให้ รูปไม่ถูกส่งออกจากเครื่อง'), h('div', { class: 'row' }, h('button', { class: 'pri', onclick: () => f.click() }, 'เลือกรูป'), h('button', { onclick: () => R.length ? UI.copy([['ไฟล์', 'ทะเบียนจริง', 'อ่านได้', 'จังหวัด', 'มั่นใจ %'], ...R.map(r => [r.name, r.want.value, r.got.no, r.got.pv, r.got.conf])].map(x => x.join('\t')).join('\n'), 'คัดลอกผลแล้ว วางใน Google ชีตได้เลย') : UI.toast('ยังไม่มีผล') }, 'คัดลอกผล'), f), m, L);
};
