/* ตั้งค่า BEN2 Maker Lab: แก้ไฟล์นี้ไฟล์เดียว */
window.BEN2_CONFIG = {
  // วาง URL ของ Apps Script ที่ลงท้ายด้วย /exec ระหว่างเครื่องหมายคำพูด
  api: "https://script.google.com/macros/s/AKfycbw8rGj_9r1D3li-Q9Pn8XzgOJwcnNmc1gXjiui5OggfED8Beh-nTpcxXeXyATLDg8d5Tw/exec",
  // เข้าสู่ระบบด้วย Google: วาง OAuth Client ID (ลงท้าย .apps.googleusercontent.com) เว้นว่างไว้ = ไม่แสดงปุ่ม
  clientId: "146725262044-tj4b5copnegdvdqmr32563c3frk1eg1o.apps.googleusercontent.com",
  // รายชื่อห้องที่ให้นักเรียนเลือกตอนส่งงาน
  rooms: ["ม.4/วิทย์", "ม.4/1", "ม.4/2", "ม.4/3", "ม.4/8", "ม.4/10"]
};

/* ===== เชื่อมกับ BEN2 AIoT Lab (โฟลเดอร์ aiot) ลบส่วนนี้ออกได้ถ้าไม่ใช้ ===== */
(function () {
  if (/\/aiot\//.test(location.pathname) || /claude|anthropic/.test(location.hostname)) return;
  var api = window.BEN2_CONFIG.api, real = window.fetch, hash = location.hash;   // Maker Lab ล้าง hash ทันทีที่อ่านเสร็จ จึงจำไว้ก่อน
  /* ชีตและบัญชีใช้ร่วมกัน: บทที่ 81-92 งานและโจทย์ที่ชื่อขึ้นต้น “AIoT · ” เป็นของ AIoT Lab จึงไม่แสดงใน Maker Lab */
  window.fetch = function (u, o) {
    var p = real.apply(window, arguments), a = '';
    if (u !== api || !o || typeof o.body !== 'string') return p;
    try { a = JSON.parse(o.body).a; } catch (e) {}
    if (a !== 'list' && a !== 'my_list' && a !== 'task_list' && a !== 'task_room') return p;
    var mine = function (s) { return String(s).indexOf('AIoT · ') === 0; }, key = JSON.parse(o.body).key;
    /* คะแนนของโจทย์ AIoT ไม่มีชื่อโจทย์ในแถว จึงต้องขอรายชื่อโจทย์มาเทียบ */
    var ids = a !== 'list' ? Promise.resolve({}) : real.call(window, api, { method: 'POST', body: JSON.stringify({ a: 'task_list', key: key }) }).then(function (r) { return r.json(); }).then(function (j) { var m = {}; (j.tasks || []).forEach(function (t) { if (mine(t.t)) m[t.id] = 1; }); return m; }).catch(function () { return {}; });
    return Promise.all([p.then(function (r) { return r.json(); }), ids]).then(function (v) {
      var j = v[0], m = v[1];
      if (j.rows) j.rows = j.rows.filter(function (x) { return x.task ? !m[x.task] : !(x.lesson > 80 && x.lesson < 93); });
      if (j.works) j.works = j.works.filter(function (x) { return !mine(x.name); });
      if (j.tasks) j.tasks = j.tasks.filter(function (x) { return !mine(x.t); });
      return new Response(JSON.stringify(j));
    });
  };
  if (window.top !== window) return;
  addEventListener('DOMContentLoaded', function () {
    var nav = document.getElementById('modes'), S = sessionStorage, $ = function (i) { return document.getElementById(i); };
    if (nav) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'aiot'; b.textContent = 'AI + IoT'; b.title = 'เปิด BEN2 AIoT Lab';
      b.addEventListener('click', function (e) { e.stopPropagation(); location.href = 'aiot/'; });
      nav.append(b);
    }
    try {
      /* เข้าสู่ระบบจาก AIoT Lab: Google พากลับมาหน้านี้ก่อน เมื่อสำเร็จแล้วพากลับไป */
      var back = +S.getItem('ben2aiot:back'), out = +S.getItem('ben2aiot:out');
      S.removeItem('ben2aiot:out');
      if (Date.now() - back < 6e5 && /(^#|&)state=/.test(hash) && !/(^#|&)error=/.test(hash)) {
        var n = 0, t = setInterval(function () {
          var v = null; try { v = JSON.parse(S.getItem('ben2iot:ses') || localStorage.getItem('ben2iot:ses')); } catch (e) {}
          if (v && v.exp > Date.now()) { clearInterval(t); S.removeItem('ben2aiot:back'); location.replace('aiot/'); }
          else if (++n > 1200) clearInterval(t);
        }, 250);
      } else S.removeItem('ben2aiot:back');
      /* ออกจากระบบจาก AIoT Lab: เปิดกล่องบัญชีแล้วกดออกให้ ถ้ามีวงจรค้างระบบจะถามก่อน */
      if (Date.now() - out < 6e4) { var k = 0, q = setInterval(function () { if ($('acb') && !$('acb').hidden && $('alo')) { clearInterval(q); $('acb').click(); if (!$('a1').hidden) $('alo').click(); } else if (++k > 40) clearInterval(q); }, 250); }
    } catch (e) {}
  });
})();
