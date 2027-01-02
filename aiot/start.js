/* BEN2 AIoT Lab · เปิดหน้าและผูกปุ่ม */
'use strict';

const net = () => { $('f-net').textContent = `กลุ่ม ${Bus.group} · ${!Bus.real ? 'ในหน้านี้' : Bus.st === 2 ? 'ต่อ broker แล้ว' : Bus.st === 1 ? 'กำลังต่อ broker' : 'ยังต่อ broker ไม่ได้'}${Usb.port ? ' · USB' : ''}` };
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches };
const theme = v => { if (v) document.documentElement.dataset.theme = v; $('b-thm').innerHTML = dark() ? IC.sun : IC.moon; for (const n of Flow.nodes) UI.touch(n) };
(async () => {
  const th = LS.get('ben2iot:theme'); theme(th === 'light' || th === 'dark' ? th : ''); $('t-undo').innerHTML = IC.undo; $('t-redo').innerHTML = IC.redo;
  Pal.init(); Hand.init(); Bus.onState = net; Usb.onState = net; Acct.init(); Bus.init(); net();
  const click = (i, f) => $(i).onclick = f;
  click('run', () => { if (Run.on) { Run.stop(); Board.play(false) } else if (!Flow.nodes.length) UI.toast('ยังไม่มีบล็อก เลือกบทเรียนหรือเปิดตัวอย่างก่อน'); else { Run.start(); Board.play(true) } });
  Run.onState = () => { const b = $('run'); b.textContent = Run.on ? 'หยุด' : 'รัน'; b.classList.toggle('on', Run.on); if (!Run.on) for (const n of Flow.nodes) { if (n.s.kind !== 'err') { n.s.msg = ''; n.s.kind = '' } n.s.grab = null; UI.touch(n) } };
  if (!Board.near) { $('b-home').href = Board.site; $('b-home').target = '_blank' }
  click('b-ml', () => UI.maker()); click('b-les', () => Dlg.lessons()); click('b-ex', () => Dlg.examples()); click('b-work', () => Dlg.works()); click('b-net', () => Dlg.net()); click('b-help', () => Dlg.help()); click('b-acct', () => Dlg.works()); click('b-thm', () => { const v = dark() ? 'light' : 'dark'; theme(v); LS.set('ben2iot:theme', v) });
  click('e-les', () => Lesson.start(LESSONS[0])); click('e-ex', () => Dlg.examples()); click('e-rdy', () => Ready.show()); click('t-pal', () => $('pal').classList.toggle('on')); click('t-undo', () => UI.back('undo', 'redo')); click('t-redo', () => UI.back('redo', 'undo')); click('t-tidy', () => UI.tidy()); click('t-dup', () => UI.paste(UI.clip())); click('t-del', () => UI.remove()); click('z-in', () => UI.zoom(1.25)); click('z-out', () => UI.zoom(.8)); click('z-fit', () => UI.fit());
  click('ml-x', () => { Board.close(); $('ml').hidden = true }); click('ml-re', () => UI.maker()); Board.onState = () => $('mls').textContent = { load: 'กำลังเปิด...', ready: 'ต่อกับผังแล้ว', off: '' }[Board.state];
  $('modes').onclick = e => e.target.dataset.m && UI.go(e.target.dataset.m); $('pname').oninput = e => { Flow.name = e.target.value.trim() || 'งานไม่มีชื่อ'; UI.later() };
  const logs = () => { const L = $('logs'); if (L.hidden) return; L.innerHTML = Log.rows.slice(-200).map(r => `<div class="${r.kind}"><time>${r.at.toTimeString().slice(0, 8)}</time> ${esc(r.who)}: ${esc(r.text)}</div>`).join('') || 'ยังไม่มีบันทึก'; L.scrollTop = 1e9 }; let lt = 0; Log.on = () => { lt ||= setTimeout(() => { lt = 0; logs(); const e = Log.rows.filter(r => r.kind === 'err').length; $('f-log').textContent = e ? `บันทึก (ผิดพลาด ${e})` : 'บันทึก' }, 150) };
  click('f-log', () => { $('logs').hidden = !$('logs').hidden; $('f-log').setAttribute('aria-expanded', !$('logs').hidden); logs() }); $('dlg').addEventListener('click', e => e.target === $('dlg') && Dlg.close());
  /* เส้นสายเคลื่อนไหวเมื่อมีข้อมูลไหลผ่านในครึ่งวินาทีล่าสุด */
  const fl = new Map(); Run.onOut = (n, p) => fl.set(n.id + '.' + p, Date.now()); let pm = []; setInterval(() => { const t = Date.now(); if (UI.mode === 'flow') for (const g of $('wires').querySelectorAll('g')) { const w = Flow.wires[g.dataset.i]; w && g.classList.toggle('live', Run.on && t - (fl.get(w.a + '.' + w.ap) || 0) < 700) } Lesson.tick(); $('f-st').textContent = Run.on ? `กำลังรัน · ${Math.round((Run.msgs - (pm[0] ?? 0)) / Math.max(.5, pm.length / 2))} ข้อความ/วินาที` : `${Flow.nodes.length} บล็อก ${Flow.wires.length} สาย`; if (Run.on) { pm.push(Run.msgs); if (pm.length > 6) pm.shift() } else pm = [] }, 500);
  new ResizeObserver(() => UI.mode === 'flow' && UI.wires()).observe($('stage')); document.fonts?.ready.then(() => UI.wires()); addEventListener('beforeunload', () => UI.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { UI.flush(); Acct.auto() } });
  let o = null; const m = /^#p=([\w-]+)$/.exec(location.hash); if (m) { try { o = await Link.dec(m[1]); o.id = uid(8) } catch { UI.toast('ลิงก์งานไม่สมบูรณ์') } history.replaceState(null, '', location.pathname + location.search) }
  if (!o) { const id = LS.get('ben2aiot:last'); o = id && Store.read(id) } if (o) UI.load(o, m ? 'เปิดงานจากลิงก์แล้ว' : ''); else { UI.cur = JSON.stringify(Flow.json()); UI.all(); UI.fit() }
  Acct.head(); Acct.prog(); const go = () => { const t = /^#t=(\w+)$/.exec(location.hash); if (t) { history.replaceState(null, '', location.pathname); Mission.open(t[1]) } else if (location.hash === '#teacher') Dlg.teacher(); else if (location.hash === '#ready') Ready.show() }; go(); addEventListener('hashchange', go)
})();
