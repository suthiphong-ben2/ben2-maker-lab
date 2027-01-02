/* BEN2 AIoT Lab · หน้าเริ่มต้น */
'use strict';
const Home = {
  /* ผังตัวอย่างบนหน้านี้ใช้ได้จริง: กำมือ = 0 นิ้ว ไฟดับ / แบมือ = 5 นิ้ว ไฟติด */
  demo: graph('แบมือเปิดไฟ', { a: ['camera', 0, 0, { mir: true }], b: ['hand', 320, 60], c: ['lamp', 640, 0] }, 'a.o>b.i', 'b.f>c.i'),
  card: (c, t, name, x, ...k) => h('div', { class: 'hc ' + x, style: `--c:${FAMS.find(f => f.id === c).color}` }, h('div', { class: 'nh', html: `<i class="ci">${iconOf(t)}</i><span>${name}</span>` }), ...k),
  pic: {
    hand: '<svg role="img" aria-label="มือแบอยู่ มีจุดข้อนิ้วที่ AI หาเจอ" viewBox="0 0 202 176"><g fill="none" stroke="#e8a77c" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"><path d="M78 100L66 46M95 94L92 30M112 96L118 36M126 104L144 56M80 128L48 98"/></g><path d="M70 96Q100 82 134 100L128 142Q124 160 120 176H82Q82 156 72 138Z" fill="#e8a77c"/><g stroke="#14307f" stroke-width="3" fill="#ffcb05"><path d="M100 158L80 128L48 98M100 158L78 100L66 46M100 158L95 94L92 30M100 158L112 96L118 36M100 158L126 104L144 56" fill="none"/>' + [[100, 158], [48, 98], [66, 46], [92, 30], [118, 36], [144, 56], [78, 100], [95, 94], [112, 96], [126, 104]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5"/>`).join('') + '</g></svg>',
    lamp: '<svg role="img" aria-label="หลอดไฟติด" viewBox="0 0 138 112"><circle cx="69" cy="56" r="52" fill="#fff0b3"/><path d="M69 18a30 30 0 0 0-16 55v9h32v-9a30 30 0 0 0-16-55z" fill="#ffcb05"/><path d="M57 88h24M61 96h16" stroke="#101c3d" stroke-width="5" stroke-linecap="round"/></svg>'
  },
  when(t) { const d = new Date(t), n = new Date(), k = Math.round((new Date(n).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return k < 1 ? `วันนี้ ${d.toTimeString().slice(0, 5)} น.` : k === 1 ? 'เมื่อวาน' : d.toLocaleDateString('th-TH', { dateStyle: 'medium' }) },
  draw() {
    const D = LS.get('ben2aiot:done', {}), n = LESSONS.filter(l => D[l.id]).length, nx = LESSONS.find(l => !D[l.id]), W = Store.list().slice(0, 3);
    $('home').replaceChildren(h('div', { class: 'hero' },
      h('div', { class: 'ht' }, h('h2', { html: 'ต่อสาย<br>ให้ AI ทำงาน' }), h('p', { html: 'แบมือให้กล้องเห็น แล้วไฟติด<br>ผังนี้ใช้แค่สามบล็อก' }), h('div', {}, h('button', { class: 'y', onclick: () => UI.load({ ...structuredClone(this.demo), id: uid(8) }, 'กดรัน แล้วแบมือให้กล้องเห็น') }, 'ลองผังนี้'), h('button', { onclick: () => UI.blank() }, 'เริ่มผังเปล่า'))),
      h('div', { class: 'hp', html: '<svg class="hw" viewBox="0 0 742 320" aria-hidden="true"><path d="M230 80C290 80 256 202 316 202M504 202C554 202 526 60 576 60"/></svg>' }, this.card('in', 'camera', 'กล้อง', 'a', h('div', { html: this.pic.hand })), this.card('ai', 'hand', 'ท่ามือ', 'b', h('b', {}, '5 นิ้ว'), h('small', {}, 'แบมืออยู่')), this.card('show', 'lamp', 'ไฟสถานะ', 'c', h('div', { html: this.pic.lamp }), h('b', {}, 'เปิด')))),
      h('div', { class: 'hb' }, h('div', {}, h('div', { class: 'hh' }, h('h2', {}, `บทเรียน ${LESSONS.length} บท`), h('span', {}, n ? `ผ่านแล้ว ${n} บท` : 'เริ่มจากบทแรกได้เลย')),
        h('div', { class: 'hl' }, LESSONS.map((l, i) => h('button', { class: D[l.id] ? 'ok' : l === nx ? 'nx' : '', title: l.d, onclick: () => Lesson.start(l) }, h('i', {}, D[l.id] ? '✓' : i + 1), h('span', {}, l.t))))),
        h('div', {}, h('div', { class: 'hh' }, h('h2', {}, 'ทำต่อ')), h('div', { class: 'hk' }, W.map(w => h('button', { onclick: () => { if (w.id === Flow.id) { UI.go('flow'); return } const o = Store.read(w.id); o && UI.load(o) } }, h('b', {}, w.name), h('small', {}, `${this.when(w.at)} · ${w.n} บล็อก`))), W.length ? null : h('p', {}, 'งานที่ทำค้างไว้จะขึ้นที่นี่'), h('button', { class: 'lk', onclick: () => Dlg.examples() }, `ดูตัวอย่าง ${EXAMPLES.length} ผัง`)))));
  }
};
