/* BEN2 AIoT Lab · บัญชี Google การเก็บงานข้ามเครื่อง และการส่งคะแนน
   ใช้ระบบรับงานชุดเดียวกับ BEN2 Maker Lab (ค่าอยู่ใน ../config.js) โดยไม่ต้องแก้ Apps Script
   - งานในบัญชีขึ้นต้นชื่อด้วย “AIoT · ”  - บทเรียนส่งเป็นบทที่ 81–92 เพื่อไม่ปนกับบทของ Maker Lab */
'use strict';

const TAG = 'AIoT · ', BASE = 80;
const Acct = {
  cfg: window.BEN2_CONFIG || {}, u: null, cl: { acct: '', w: {} }, works: null, busy: null, err: '', cf: null, t: 0,
  get api() { return /^https:\/\/script\.google\.com\/|^http:\/\/localhost/.test(this.cfg.api || '') && !ONCLAUDE ? this.cfg.api : '' },
  get on() { return !!(this.api && /\.apps\.googleusercontent\.com$/.test(this.cfg.clientId || '')) },
  get rooms() { return (Array.isArray(this.cfg.rooms) ? this.cfg.rooms : []).map(String) },
  get home() { return new URL('../', location.href.split('#')[0].split('?')[0]).href },

  async call(q) {
    let j; try { j = await (await fetch(this.api, { method: 'POST', body: JSON.stringify(q), signal: AbortSignal.timeout(45000) })).json() } catch { throw Object.assign(new Error('ติดต่อระบบรับงานไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'), { net: true }) }
    if (!j.ok) { if (j.code === 'login' && this.u) { this.u = null; this.ses(null); this.draw(); UI.toast('หมดเวลาเข้าสู่ระบบ งานยังอยู่ในเครื่องนี้ เข้าสู่ระบบใหม่เพื่อบันทึกต่อ') } throw Object.assign(new Error(j.error || 'ไม่ทราบสาเหตุ'), { code: j.code, at: j.at }) }
    return j;
  },
  mine(q) { return this.call({ ...q, s: this.u?.s }) },
  ses(v) { try { if (v === null) for (const s of [sessionStorage, localStorage]) s.removeItem('ben2iot:ses'); return JSON.parse(sessionStorage.getItem('ben2iot:ses') || localStorage.getItem('ben2iot:ses')) } catch { return null } },

  /* ใช้การเข้าสู่ระบบเดียวกับ Maker Lab ถ้าเปลี่ยนคนหรือออกจากระบบที่นั่นแล้ว งานของคนก่อนที่เก็บในบัญชีแล้วจะถูกล้างจากเครื่องนี้ */
  init() {
    if (!this.on) return; const c = LS.get('ben2aiot:cl', null); if (c?.w) this.cl = c;
    const s = this.ses(); if (s?.s && s.exp > Date.now()) this.u = s;
    const was = this.cl.acct, now = this.u ? this.u.email : LS.get('ben2iot:cl', {})?.acct || '';
    if (was && was !== now) { this.sweep(); this.cl = { acct: '', w: {} }; LS.del('ben2aiot:best'); LS.del('ben2aiot:done') }
    if (this.u) { this.cl.acct = this.u.email; this.keep() } else if (was && was !== now) this.keep();
  },
  sweep() { for (const w of Store.list()) { const L = this.cl.w[w.id], o = L && Store.read(w.id); if (L && (!o || this.sig(o) === L.sig)) Store.del(w.id) } },
  keep() { LS.set('ben2aiot:cl', this.cl) },
  login(stay) {
    UI.flush(); const n = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem('ben2iot:go', JSON.stringify({ n, keep: !!stay })); sessionStorage.setItem('ben2aiot:back', String(Date.now())) } catch { UI.toast('เบราว์เซอร์นี้ปิดการเก็บข้อมูลของเว็บ จึงเข้าสู่ระบบไม่ได้'); return }
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: this.cfg.clientId, redirect_uri: this.home, response_type: 'id_token', scope: 'openid email profile', nonce: n, state: n, prompt: 'select_account', hl: 'th' }));
  },

  /* ---- งานในบัญชี ---- */
  bare(o) { const q = structuredClone(o); for (const n of q.nodes) for (const p of BLOCKS[n.t]?.opt || []) if (p.t === 'secret') delete n.p[p.k]; return q },
  sig(o) { const s = JSON.stringify([o.name, o.lesson, this.bare(o).nodes, o.wires]); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length },
  get link() { return this.cl.w[Flow.id] },
  get dirty() { return Flow.nodes.length > 0 && this.link?.sig !== this.sig(Flow.json()) },
  async save(asNew) {
    while (this.busy) await this.busy.catch(() => { }); if (!this.u) return false; if (!Flow.nodes.length) { UI.toast('ยังไม่มีบล็อกให้บันทึก'); return false }
    clearTimeout(this.t); this.err = ''; const o = Flow.json(), lid = Flow.id, L = asNew ? null : this.cl.w[lid], sig = this.sig(o), me = this.u.email;
    const run = this.busy = (async () => {
      const j = await this.mine({ a: 'my_save', kind: 'sim', name: TAG + o.name.slice(0, 70), project: await Link.enc({ aiot: 1, flow: this.bare(o), ok: LS.get('ben2aiot:st:' + lid, []) }), ...(L ? { id: L.id, rev: L.rev } : {}) });
      if (this.u?.email !== me) return; this.cl.w[lid] = { id: j.id, rev: j.rev, sig, at: j.at }; this.keep();
    })(); this.draw();
    try { await run; this.cf = null; return true } catch (e) {
      if (e.code === 'conflict') this.cf = { lid, at: e.at }; else if (e.code === 'gone') { delete this.cl.w[lid]; this.keep(); this.busy = null; return this.save(true) } else { this.err = e.code === 'big' ? 'งานใหญ่เกินไป ลดจำนวนรูปหรือภาพตัวอย่าง หรือส่งออกเป็นไฟล์' : e.message; if (e.net && L) this.t = setTimeout(() => this.auto(), 30000) } return false
    } finally { if (this.busy === run) this.busy = null; this.draw() }
  },
  /* งานที่เคยบันทึกลงบัญชีแล้ว บันทึกต่อเองเมื่อหยุดแก้ 10 วินาที ห่างกันอย่างน้อย 45 วินาที */
  touch() { this.head(); if (!this.u || !this.link || this.cf) return; clearTimeout(this.t); this.t = setTimeout(() => this.auto(), Math.max(10000, 45000 - (Date.now() - (this.link.at || 0)))) },
  auto() { if (this.u && this.link && !this.cf && this.dirty) this.save().then(ok => { if (!ok && this.cf) UI.toast('งานนี้ถูกแก้จากอีกเครื่อง เปิด “งานของฉัน” เพื่อเลือกฉบับ') }) },
  async list() { if (!this.u) return; try { this.works = (await this.mine({ a: 'my_list' })).works.filter(w => w.name.startsWith(TAG)).map(w => ({ ...w, name: w.name.slice(TAG.length) })) } catch (e) { this.works = []; this.err = e.message } this.draw() },
  async open(id, force) {
    if (this.link && this.dirty && !this.cf && !force && !await this.save()) { UI.toast(this.err || 'งานที่เปิดอยู่ยังบันทึกไม่สำเร็จ'); return }
    const j = await this.mine({ a: 'my_open', id }), o = await Link.dec(j.project); if (!o?.aiot || !o.flow) throw new Error('งานนี้ไม่ใช่ผังงาน AIoT');
    let lid = Object.keys(this.cl.w).find(k => this.cl.w[k].id === id); const old = lid && Store.read(lid);
    if (old && this.sig(old) !== this.cl.w[lid].sig) { /* ฉบับในเครื่องมีของที่ยังไม่ได้บันทึก เก็บแยกไว้ก่อน */ const c = { ...old, id: uid(8), name: old.name + ' (ฉบับเครื่องนี้)' }; LS.set('ben2aiot:w:' + c.id, c); LS.set('ben2aiot:list', [{ id: c.id, name: c.name, n: c.nodes.length, at: Date.now() }, ...Store.list()]) }
    lid ||= uid(8); const same = old && this.cl.w[lid].rev === j.rev && this.sig(old) === this.cl.w[lid].sig; this.cf = null;
    LS.set('ben2aiot:st:' + lid, Array.isArray(o.ok) ? o.ok : []); if (!UI.load(same ? old : { ...o.flow, id: lid }, 'เปิดงานจากบัญชีแล้ว')) return;
    this.cl.w[lid] = { id, rev: j.rev, sig: this.sig(Flow.json()), at: Date.now() }; this.keep(); Dlg.close(); this.draw();
  },
  async del(id) { await this.mine({ a: 'my_del', id }); for (const k in this.cl.w) if (this.cl.w[k].id === id) delete this.cl.w[k]; this.keep(); await this.list() },
  unsaved() { UI.flush(); return Store.list().filter(w => { const o = Store.read(w.id); return o?.nodes.length && this.cl.w[w.id]?.sig !== this.sig(o) }) },
  /* ล้างงาน AIoT ในเครื่อง แล้วให้ Maker Lab ออกจากระบบตามขั้นตอนของมันเอง (ถามก่อนถ้ามีวงจรที่ยังไม่บันทึก) */
  logout() { Run.stop(); Board.close(); clearTimeout(this.t); clearTimeout(UI.sv); clearTimeout(UI.cm); UI.gone = true; for (const k of Object.keys(localStorage)) if (k.startsWith('ben2aiot:') && k !== 'ben2aiot:net') LS.del(k); try { sessionStorage.setItem('ben2aiot:out', String(Date.now())); sessionStorage.removeItem('ben2iot:who') } catch { } location.assign(this.home) },

  /* ---- คะแนนบทเรียน: ขั้นที่ผ่าน ÷ ขั้นทั้งหมด × 10 ---- */
  best() { return LS.get('ben2aiot:best', {}) },
  score(l, ok) { return Math.floor(l.s.filter((_, k) => ok[k]).length / l.s.length * 10) },
  mark(l, ok) { const b = this.best(), i = LESSONS.indexOf(l) + 1, s = this.score(l, ok); if (s > (b[i] ?? -1)) { b[i] = s; LS.set('ben2aiot:best', b); if (s === 10) this.prog() } },
  async prog() {
    if (!this.u) return; const b = this.best(); try { const r = (await this.mine({ a: 'my_prog', best: Object.fromEntries(Object.entries(b).map(([k, v]) => [BASE + +k, v])) })).best, D = LS.get('ben2aiot:done', {}); LESSONS.forEach((l, i) => { const v = r[BASE + i + 1]; if (v > (b[i + 1] ?? -1)) b[i + 1] = v; if (b[i + 1] === 10) D[l.id] = true }); LS.set('ben2aiot:best', b); LS.set('ben2aiot:done', D) } catch { }
  },
  async submit(l, who) {
    const ok = Lesson.ok, i = LESSONS.indexOf(l) + 1, o = this.bare(Flow.json()); let p = await Link.enc({ aiot: 1, flow: o, ok });
    if (p.length > 45000) { for (const n of o.nodes) { if (n.p.src) n.p.src = []; if (n.p.cls?.forEach) n.p.cls = n.p.cls.map(k => ({ n: k.n, v: [], c: k.v?.length || k.c })) } p = await Link.enc({ aiot: 1, flow: o, ok, cut: 1 }) }
    const sg = JSON.stringify([i, who, ok, this.sig(Flow.json())]); if (this.sub?.sg !== sg) this.sub = { sg, cid: uid(16) };
    const r = await this.call({ a: 'submit', cid: this.sub.cid, ...who, lesson: BASE + i, title: `AIoT ${i}. ${l.t}`, score: this.score(l, ok), detail: l.s.map((s, k) => (ok[k] ? 'ผ่าน: ' : 'ไม่ผ่าน: ') + s[0]).join(' | '), project: p, ...(this.u ? { s: this.u.s } : {}) }); this.sub = null; return r;
  },

  head() { const b = $('b-acct'); b.hidden = !this.on; if (this.on) b.textContent = this.u ? (this.u.name.replace(/^(นาย|นางสาว|นาง|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.)\s*/, '').split(' ')[0].slice(0, 12) || 'บัญชี') + (this.link && this.dirty ? ' •' : '') : 'เข้าสู่ระบบ' },
  draw() { this.head(); if ($('dlg').open && $('acbox')) $('acbox').replaceWith(this.box()) },
  when: t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }),
  box() {
    const B_ = h('div', { id: 'acbox' }); if (!this.on) return B_; const say = e => UI.toast(e.message);
    if (!this.u) { const k = h('input', { type: 'checkbox', id: 'ackeep' }); B_.append(h('h3', {}, 'เก็บงานในบัญชี'), h('p', {}, 'เข้าสู่ระบบแล้วเปิดงานต่อจากเครื่องไหนก็ได้ ใช้บัญชีเดียวกับ Maker Lab งานในเครื่องนี้ยังอยู่ครบ'), h('p', { class: 'nt' }, 'งานที่บันทึกรวมถึงรูปที่ใส่ในผังจะเก็บในชีตของครู จึงไม่ควรใส่รูปเพื่อนหรือข้อมูลส่วนตัว ', h('a', { href: '../privacy.html', target: '_blank', rel: 'noopener', style: 'color:inherit' }, 'นโยบายความเป็นส่วนตัว')), h('label', { class: 'fd ck' }, h('span', {}, 'จำไว้ในเครื่องนี้ (เฉพาะเครื่องของตัวเอง)'), k), h('div', { class: 'row' }, h('button', { class: 'pri', onclick: () => this.login(k.checked) }, 'เข้าสู่ระบบด้วย Google'))); return B_ }
    const L = this.link, W = this.works;
    B_.append(h('h3', {}, 'งานในบัญชี'), h('p', {}, `${this.u.name} · ${this.u.email}`), h('p', {}, this.busy ? 'กำลังบันทึก...' : this.cf ? '' : this.err ? this.err : !Flow.nodes.length ? 'ยังไม่ได้เปิดงาน' : L ? this.dirty ? `“${Flow.name}” มีการแก้ไขที่ยังไม่ได้บันทึก` : `“${Flow.name}” บันทึกแล้ว ${this.when(L.at)} ต่อไประบบบันทึกให้เอง` : `“${Flow.name}” ยังอยู่แค่ในเครื่องนี้`));
    if (this.cf) B_.append(h('div', { class: 'nt' }, h('p', {}, `งานนี้ถูกบันทึกจากอีกเครื่องเมื่อ ${this.when(this.cf.at)} ต้องการใช้ฉบับไหน`), h('div', { class: 'row', style: 'margin:0' }, h('button', { onclick: () => this.open(L.id, true).catch(say) }, 'ใช้ฉบับจากอีกเครื่อง'), h('button', { onclick: () => { this.cf = null; this.save(true).then(k => k && this.list()) } }, 'เก็บฉบับนี้เป็นงานใหม่'))));
    else B_.append(h('div', { class: 'row' }, h('button', { class: 'pri', disabled: !!this.busy || !Flow.nodes.length, onclick: () => this.save().then(k => { if (k) { UI.toast('บันทึกลงบัญชีแล้ว'); this.list() } }) }, 'บันทึกลงบัญชี'), h('button', { onclick: e => { const n = this.unsaved().length, b = e.currentTarget; if (n && !b.dataset.y) { b.dataset.y = 1; b.textContent = `มี ${n} งานที่ยังไม่อยู่ในบัญชี ออกแล้วจะถูกลบ แตะอีกครั้งเพื่อออก`; b.classList.add('dan'); b.style.whiteSpace = 'normal'; return } this.logout() } }, 'ออกจากระบบ')));
    B_.append(!W ? h('p', {}, 'กำลังโหลดรายการ...') : W.length ? h('div', { class: 'ls' }, W.map(w => h('div', { class: 'wk' }, h('button', { class: 'li', onclick: e => { e.currentTarget.disabled = true; const b = e.currentTarget; this.open(w.id).catch(say).finally(() => b.disabled = false) } }, h('b', {}, w.name + (L?.id === w.id ? ' (เปิดอยู่)' : '')), h('small', {}, this.when(w.at))), h('button', { class: 'dan', 'aria-label': 'ลบ ' + w.name, onclick: e => { const b = e.currentTarget; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'ยืนยันลบ'; return } b.disabled = true; this.del(w.id).catch(say) } }, 'ลบ')))) : h('p', {}, 'ยังไม่มีผังงานในบัญชี'));
    return B_;
  }
};

/* ---------- กล่องส่งงานและหน้าครู ---------- */
Dlg.submit = function () {
  const l = Lesson.cur; if (!l) return; if (!Acct.api) { UI.toast('ส่งงานได้เมื่อเปิดจากเว็บโรงเรียน'); return }
  let w = {}; try { w = JSON.parse(sessionStorage.getItem('ben2iot:who')) || {} } catch { }
  const sc = Acct.score(l, Lesson.ok), r = h('select', { id: 'sb-r' }, Acct.rooms.map(x => h('option', { value: x }, x))), no = h('input', { id: 'sb-n', type: 'number', min: 1, max: 99, inputmode: 'numeric', value: w.no || '' }), nm = h('input', { id: 'sb-m', type: 'text', maxlength: 80, value: w.name || Acct.u?.name || '' }), m = h('p', { role: 'status' }), go = h('button', { class: 'pri' }, `ส่งงาน ${sc}/10`); if (Acct.rooms.includes(w.room)) r.value = w.room;
  const F = (t, e) => h('label', { class: 'fd' }, h('span', {}, t), e);
  this.show('ส่งงานให้ครู', h('h3', {}, `${LESSONS.indexOf(l) + 1}. ${l.t} · ${sc}/10 คะแนน`), h('ol', { class: 'chk' }, l.s.map((s, k) => h('li', { class: Lesson.ok[k] ? 'ok' : '' }, s[0]))), sc < 10 ? h('p', {}, 'ยังทำไม่ครบ ส่งได้ และกลับมาทำต่อแล้วส่งใหม่ได้ ระบบใช้คะแนนสูงสุด') : null, F('ห้อง', r), F('เลขที่', no), F('ชื่อ-สกุล', nm), Acct.on && !Acct.u ? h('p', { class: 'nt' }, 'เข้าสู่ระบบก่อนส่ง ครูจะเห็นว่าเป็นบัญชีของคุณจริง') : null, h('div', { class: 'row' }, go), m);
  go.onclick = async () => {
    const who = { room: r.value, no: +no.value, name: nm.value.trim() }; if (!who.name || !(who.no >= 1 && who.no <= 99)) { m.textContent = 'กรอกเลขที่และชื่อ-สกุลให้ครบ'; return }
    try { sessionStorage.setItem('ben2iot:who', JSON.stringify(who)) } catch { } go.disabled = true; m.textContent = 'กำลังส่ง...';
    try { const j = await Acct.submit(l, who); m.textContent = `ส่งแล้ว ได้ ${sc}/10 รหัสงาน ${j.id}`; go.textContent = 'ส่งแล้ว' } catch (e) { m.textContent = (e.net ? '' : 'ส่งไม่สำเร็จ: ') + e.message; go.disabled = false }
  };
};
Dlg.teacher = function () {
  if (!Acct.api) { UI.toast('หน้าครูใช้ได้เมื่อเปิดจากเว็บโรงเรียน'); return }
  const k = h('input', { id: 'tc-k', type: 'password', autocomplete: 'off' }), r = h('select', { id: 'tc-r' }, Acct.rooms.map(x => h('option', { value: x }, x))), m = h('p', { role: 'status' }), box = h('div', { class: 'tsc' }); let P = [];
  const load = async () => {
    m.textContent = 'กำลังโหลด...'; box.replaceChildren(); try {
      const R = (await Acct.call({ a: 'list', key: k.value, room: r.value })).rows.filter(x => x.lesson > BASE && x.lesson <= BASE + LESSONS.length), M = new Map(); for (const x of R) { const q = M.get(x.no) || { no: x.no, name: x.name, em: '', s: {} }; q.em ||= x.em; q.s[x.lesson - BASE] = x; M.set(x.no, q) } P = [...M.values()].sort((a, b) => a.no - b.no); m.textContent = P.length ? `${P.length} คน แตะคะแนนเพื่อเปิดงาน · ✓ = ส่งขณะเข้าสู่ระบบ` : 'ห้องนี้ยังไม่มีใครส่งบทเรียน AIoT';
      if (P.length) box.append(h('table', {}, h('tr', {}, h('th', {}, 'เลขที่'), h('th', {}, 'ชื่อ'), LESSONS.map((l, i) => h('th', { title: l.t }, i + 1)), h('th', {}, 'รวม')), P.map(p => h('tr', {}, h('td', {}, p.no), h('td', { title: p.em }, p.name + (p.em ? ' ✓' : '')), LESSONS.map((_, i) => { const x = p.s[i + 1]; return h('td', {}, x ? h('button', { 'aria-label': `เปิดงานบทที่ ${i + 1} ของ ${p.name}`, onclick: () => see(x, p) }, x.score) : '') }), h('td', {}, Object.values(p.s).reduce((a, x) => a + x.score, 0))))));
    } catch (e) { m.textContent = e.message }
  }, see = async (x, p) => { m.textContent = 'กำลังเปิดงาน...'; try { const j = await Acct.call({ a: 'open', key: k.value, id: x.id }), o = await Link.dec(j.project); if (!o?.aiot) throw new Error('งานนี้เปิดไม่ได้'); this.close(); const id = uid(8); LS.set('ben2aiot:st:' + id, o.ok || []); UI.load({ ...o.flow, id, name: `งานของ ${p.name} เลขที่ ${p.no}` }, o.cut ? 'เปิดแล้ว รูปหรือภาพตัวอย่างถูกตัดออกเพราะไฟล์ใหญ่' : 'เปิดงานของนักเรียนแล้ว') } catch (e) { m.textContent = e.message } };
  this.show('หน้าครู: คะแนนบทเรียน AIoT', h('p', {}, 'ใช้รหัสครูเดียวกับ Maker Lab ข้อมูลอยู่ในชีต “ส่งงาน” เดิม บทที่ 81–92 คือ AIoT บทที่ 1–12'), h('div', { class: 'tf' }, h('label', { class: 'fd' }, h('span', {}, 'รหัสครู'), k), h('label', { class: 'fd' }, h('span', {}, 'ห้อง'), r), h('button', { class: 'pri', onclick: load }, 'ดูคะแนน'), h('button', { onclick: () => P.length ? UI.copy([['เลขที่', 'ชื่อ', ...LESSONS.map((_, i) => 'บท ' + (i + 1)), 'รวม'], ...P.map(p => [p.no, p.name.replace(/^([=+\-@])/, "'$1"), ...LESSONS.map((_, i) => p.s[i + 1]?.score ?? ''), Object.values(p.s).reduce((a, x) => a + x.score, 0)])].map(r => r.join('\t')).join('\n'), 'คัดลอกตารางแล้ว วางใน Google ชีตได้เลย') : UI.toast('ยังไม่มีข้อมูล') }, 'คัดลอกตาราง')), m, box, h('p', { class: 'nt' }, 'คะแนนคำนวณในเครื่องนักเรียน จึงปลอมได้ ให้แตะคะแนนเพื่อเปิดผังดูก่อนใช้ตัดเกรด'));
  k.onkeydown = e => e.key === 'Enter' && load();
};
