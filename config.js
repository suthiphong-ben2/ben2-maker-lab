/* ตั้งค่า BEN2 Maker Lab: แก้ไฟล์นี้ไฟล์เดียว */
window.BEN2_CONFIG = {
  // วาง URL ของ Apps Script ที่ลงท้ายด้วย /exec ระหว่างเครื่องหมายคำพูด
  api: "https://script.google.com/macros/s/AKfycbw8rGj_9r1D3li-Q9Pn8XzgOJwcnNmc1gXjiui5OggfED8Beh-nTpcxXeXyATLDg8d5Tw/exec",
  // เข้าสู่ระบบด้วย Google: วาง OAuth Client ID (ลงท้าย .apps.googleusercontent.com) เว้นว่างไว้ = ไม่แสดงปุ่ม
  clientId: "146725262044-tj4b5copnegdvdqmr32563c3frk1eg1o.apps.googleusercontent.com",
  // รายชื่อห้องที่ให้นักเรียนเลือกตอนส่งงาน
  rooms: ["ม.4/วิทย์", "ม.4/1", "ม.4/2", "ม.4/3", "ม.4/8", "ม.4/10"]
};

/* ปุ่มไปหน้า BEN2 AIoT Lab (ผังงาน AI + IoT) บนแถบโหมด ลบส่วนนี้ออกได้ถ้าไม่ต้องการ */
addEventListener('DOMContentLoaded', function () {
  if (window.top !== window || /claude|anthropic/.test(location.hostname)) return;
  var nav = document.getElementById('modes'); if (!nav) return;
  var b = document.createElement('button');
  b.type = 'button'; b.id = 'aiot'; b.textContent = 'AI + IoT'; b.title = 'เปิด BEN2 AIoT Lab';
  b.addEventListener('click', function (e) { e.stopPropagation(); location.href = 'aiot/'; });
  nav.append(b);
});
