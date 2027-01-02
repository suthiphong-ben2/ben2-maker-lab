/* BEN2 AIoT Lab · ต่อกับบอร์ด ESP32: สร้างโค้ดและวงจรจากผังงาน แล้วเปิดใน BEN2 Maker Lab ข้างผังได้ทันที */
'use strict';

/* อุปกรณ์ที่ผังงานอ่านได้ (ส่งที่ s/ชื่อ) และสั่งได้ (รับที่ c/ชื่อ) */
const DEV_IN = {
  temp: { n: 'อุณหภูมิ (DHT11)', u: '°C', pin: 14, part: 'dht' }, hum: { n: 'ความชื้นอากาศ (DHT11)', u: '%', pin: 14, part: 'dht' },
  light: { n: 'แสง (LDR)', u: '%', pin: 34, part: 'ldr', adc: 1 }, soil: { n: 'ความชื้นดิน', u: '%', pin: 32, part: 'soil', adc: 1 },
  water: { n: 'ระดับน้ำ', u: '%', pin: 33, part: 'water', adc: 1 }, pot: { n: 'ปุ่มหมุน', u: '%', pin: 35, part: 'pot', adc: 1 },
  btn: { n: 'ปุ่มกด', u: '', pin: 13, part: 'button' }, pir: { n: 'จับความเคลื่อนไหว (PIR)', u: '', pin: 27, part: 'pir' },
  dist: { n: 'วัดระยะ (HC-SR04)', u: 'ซม.', pin: 18, part: 'hcsr04' }
};
const DEV_OUT = {
  led: { n: 'หลอด LED', pin: 4, t: 'bool', part: 'led' }, relay: { n: 'รีเลย์ (ปั๊ม พัดลม)', pin: 23, t: 'bool', part: 'relay' },
  buzzer: { n: 'บัซเซอร์', pin: 17, t: 'bool', part: 'buzzer' }, servo: { n: 'เซอร์โว 0–180°', pin: 19, t: 'num', part: 'servo' },
  lcd: { n: 'จอ LCD 16×2', pin: 21, t: 'text', part: 'lcd' }
};
const PINS_ADC = [32, 33, 34, 35, 36, 39], PINS_IO = [4, 5, 13, 14, 16, 17, 18, 19, 23, 25, 26, 27, 32, 33], TRIG = 5;
const clean = s => String(s || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16);
const devName = n => clean(n.p.nm) || n.p.dev + (n.p.dev === 'lcd' ? n.p.ln : '');
const devPin = (n, D) => D.part === 'lcd' ? 21 : D.part === 'hcsr04' ? 18 : Number(n.p.pin) || D.pin;
const pinOpt = O.sel('pin', 'ขา GPIO', '0', [['0', 'ตามที่แนะนำ'], ...[...new Set([...PINS_IO, ...PINS_ADC])].sort((a, b) => a - b).map(p => [String(p), 'GPIO ' + p])]);

block('bin', 'board', 'อ่านเซนเซอร์จากบอร์ด', 'ค่าจาก ESP32 จำลองใน Maker Lab หรือบอร์ดจริง', {
  out: [['o', 'ค่า', 'num'], ['b', 'จริง/เท็จ', 'bool']], ui: V.value, dash: true,
  opt: [O.sel('dev', 'เซนเซอร์', 'temp', Object.entries(DEV_IN).map(([k, d]) => [k, d.n])), pinOpt, O.text('nm', 'ชื่อ (อังกฤษ) ใส่เมื่อมีหลายตัว', ''), { t: 'board' }],
  start(c) {
    const k = devName(c.n), D = DEV_IN[c.p.dev], got = s => { const v = toNum(s); if (isNaN(v)) return; c.st.at = Date.now(); c.say(`${toText(v)} ${D.u}`); c.show({ v, u: D.u }); c.out('o', v); c.out('b', v > 0) };
    c.say('รอค่าจากบอร์ด', 'wait');
    c.off(Bus.sub(Bus.base + 's/' + k, (t, s) => got(s)));
    c.off(Usb.on(s => { const m = /^(\w+)=(.*)$/.exec(s); if (m && m[1] === k) got(m[2]) }));
    c.every(3000, () => { if (c.st.at && Date.now() - c.st.at > 8000) { c.st.at = 0; c.say('บอร์ดเงียบไป', 'wait') } });
  }
});
block('bout', 'board', 'สั่งอุปกรณ์บนบอร์ด', 'สั่งไฟ รีเลย์ เซอร์โว หรือจอบน ESP32', {
  in: [['i', 'คำสั่ง', 'any']],
  opt: [O.sel('dev', 'อุปกรณ์', 'led', Object.entries(DEV_OUT).map(([k, d]) => [k, d.n])), O.sel('ln', 'บรรทัดบนจอ', '1', [['1', 'บรรทัดบน'], ['2', 'บรรทัดล่าง']], { when: p => p.dev === 'lcd' }), O.sel('col', 'สีหลอด', 'red', [['red', 'แดง'], ['green', 'เขียว'], ['blue', 'น้ำเงิน'], ['yellow', 'เหลือง'], ['white', 'ขาว']], { when: p => p.dev === 'led' }), pinOpt, O.text('nm', 'ชื่อ (อังกฤษ) ใส่เมื่อมีหลายตัว', ''), { t: 'board' }],
  start(c) {
    const k = devName(c.n); c.st.send = s => { c.st.last = s; c.st.at = Date.now(); Bus.pub(Bus.base + 'c/' + k, s); if (Usb.port) Usb.send(k + '=' + s).catch(() => { }) };
    /* ส่งค่าเดิมซ้ำเป็นระยะ เผื่อบอร์ดเพิ่งเปิดหรือเพิ่งต่อใหม่ */
    c.every(3000, () => { if (c.st.last !== undefined && Date.now() - c.st.at > 2900) c.st.send(c.st.last) }); c.say('รอคำสั่ง', 'idle');
  },
  on(c, _, v) {
    const D = DEV_OUT[c.p.dev]; let s;
    if (D.t === 'bool') s = toBool(v) ? '1' : '0';
    else if (D.t === 'num') { const q = toNum(v); if (isNaN(q)) return; s = String(Math.round(clamp(typeof v === 'boolean' ? q * 90 : q, 0, 180))) }
    else { s = toText(v).replace(/°/g, ' ').replace(/[^\x20-\x7e]/g, '').trim().slice(0, 16); if (!s && toText(v).trim()) throw new Error('จอ LCD แสดงได้เฉพาะตัวอังกฤษและตัวเลข') }
    c.say(D.t === 'bool' ? s === '1' ? 'เปิด' : 'ปิด' : s, s === '0' ? 'idle' : 'ok');
    if (s === c.st.last) return;
    /* ไม่เกิน 5 ครั้งต่อวินาทีต่ออุปกรณ์ */
    const w = 200 - (Date.now() - (c.st.at || 0)); c.st.want = s;
    if (w <= 0) c.st.send(s); else if (!c.st.q) c.st.q = c.after(w, () => { c.st.q = 0; if (c.st.want !== c.st.last) c.st.send(c.st.want) });
  }
});

const Board = {
  /* รวมบล็อกบอร์ดในผัง และตรวจขาชนกัน */
  parts() {
    const P = new Map(), pins = new Map(), err = [];
    const use = (pin, key, who) => { const o = pins.get(pin); if (o && o.key !== key) err.push(`GPIO ${pin} ถูกใช้ทั้ง “${o.who}” และ “${who}”`); else pins.set(pin, { key, who }) };
    for (const n of Flow.nodes) {
      const inn = n.t === 'bin', D = inn ? DEV_IN[n.p.dev] : n.t === 'bout' ? DEV_OUT[n.p.dev] : null; if (!D) continue;
      const name = devName(n), pin = devPin(n, D), k = (inn ? 's' : 'c') + '/' + name, old = P.get(k);
      if (old) { if (old.dev !== n.p.dev || old.pin !== pin) err.push(`มีสองบล็อกใช้ชื่อ “${name}” แต่ตั้งค่าไม่เหมือนกัน`); continue }
      if (D.adc && !PINS_ADC.includes(pin)) err.push(`“${D.n}” ต้องใช้ขาอ่านแอนะล็อก ${PINS_ADC.join(', ')}`);
      if (!inn && [34, 35, 36, 39].includes(pin)) err.push(`GPIO ${pin} รับเข้าได้อย่างเดียว ใช้สั่ง “${D.n}” ไม่ได้`);
      const key = D.part === 'dht' ? 'dht' + pin : D.part === 'lcd' ? 'lcd' : k; use(pin, key, D.n); if (D.part === 'hcsr04') use(TRIG, key, D.n + ' (TRIG)'); if (D.part === 'lcd') use(22, key, D.n);
      P.set(k, { k, name, dev: n.p.dev, D, pin, inn, key, col: n.p.col });
    }
    return { list: [...P.values()], err: [...new Set(err)] };
  },

  /* โค้ด Arduino สำหรับ ESP32 (Core 3) · via: 'wifi' หรือ 'usb' */
  code(via = 'wifi', real = false) {
    const { list: L } = this.parts(), I = L.filter(p => p.inn), Q = L.filter(p => !p.inn), has = d => L.some(p => p.D.part === d), U = (p, s = '') => (p.name + s).toUpperCase(), wifi = via === 'wifi';
    const dhts = [...new Set(I.filter(p => p.D.part === 'dht').map(p => p.pin))], sv = Q.filter(p => p.dev === 'servo'), o = [], w = s => o.push(s);
    w(`// สร้างจากผังงาน "${Flow.name.replace(/["\\\n]/g, '')}" ใน BEN2 AIoT Lab`);
    if (wifi) w('#include <WiFi.h>\n#include <PubSubClient.h>');
    if (dhts.length) w('#include <DHT.h>'); if (sv.length) w('#include <ESP32Servo.h>'); if (has('lcd')) w('#include <Wire.h>\n#include <LiquidCrystal_I2C.h>');
    w('');
    if (wifi) { w(`const char* ssid = "${real ? 'ชื่อ WiFi' : 'BEN2-Lab'}";`); w(`const char* password = "${real ? 'รหัส WiFi' : 'ben2iot2'}";${real ? '   // แก้สองบรรทัดนี้' : '       // WiFi ของตัวจำลอง'}`); w(`const char* broker = "${Bus.host}";`); w(`const String BASE = "${Bus.base}";   // รหัสกลุ่ม ต้องตรงกับหน้าเว็บ`); w('') }
    for (const p of L) if (p.D.part !== 'dht' && p.D.part !== 'lcd') w(`const int ${U(p, '_PIN')} = ${p.pin};`);
    if (has('hcsr04')) w(`const int TRIG_PIN = ${TRIG};`);
    w(''); for (const d of dhts) w(`DHT dht${d}(${d}, DHT11);`); for (const p of sv) w(`Servo ${p.name}Motor;`); if (has('lcd')) w('LiquidCrystal_I2C lcd(0x27, 16, 2);');
    if (wifi) w('WiFiClient net;\nPubSubClient client(net);'); w('unsigned long lastSend = 0;'); if (!wifi && Q.length) w('String line = "";');
    if (has('hcsr04')) w(`\nfloat readCm(int echo) {\n  digitalWrite(TRIG_PIN, LOW);\n  delayMicroseconds(2);\n  digitalWrite(TRIG_PIN, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(TRIG_PIN, LOW);\n  return pulseIn(echo, HIGH, 30000) * 0.0343 / 2;\n}`);
    if (Q.length) {
      w('\n// ทำตามคำสั่งจากผังงาน\nvoid command(String name, String value) {');
      w('  int v = value.toInt();');
      Q.forEach((p, i) => { w(`  ${i ? 'else ' : ''}if (name == "${p.name}") {`); if (p.dev === 'servo') w(`    ${p.name}Motor.write(constrain(v, 0, 180));`); else if (p.dev === 'lcd') { w('    while (value.length() < 16) value += " ";'); w(`    lcd.setCursor(0, ${p.name.endsWith('2') ? 1 : 0});\n    lcd.print(value);`) } else if (p.dev === 'buzzer') w(`    if (v) tone(${U(p, '_PIN')}, 1000); else noTone(${U(p, '_PIN')});`); else w(`    digitalWrite(${U(p, '_PIN')}, v ? HIGH : LOW);`); w('  }') });
      w('}');
      if (wifi) w('\nvoid onMessage(char* topic, byte* payload, unsigned int length) {\n  String value = "";\n  for (unsigned int i = 0; i < length; i++) value += (char)payload[i];\n  String name = String(topic).substring(BASE.length() + 2);   // ตัด "c/" ออก\n  command(name, value);\n}');
    }
    if (I.length) { w('\nvoid send(String name, String value) {'); if (wifi) w('  client.publish((BASE + "s/" + name).c_str(), value.c_str());'); w('  Serial.println(name + "=" + value);\n}') }
    if (wifi) w(`\nvoid connectMQTT() {\n  while (!client.connected()) {\n    String id = "ben2-" + String(random(100000));\n    if (client.connect(id.c_str())) {\n      Serial.println("MQTT OK");${Q.length ? '\n      client.subscribe((BASE + "c/#").c_str());' : ''}\n    } else {\n      delay(1000);\n    }\n  }\n}`);
    w('\nvoid setup() {\n  Serial.begin(115200);');
    for (const p of I) { if (p.dev === 'btn') w(`  pinMode(${U(p, '_PIN')}, INPUT_PULLUP);`); else if (p.dev === 'pir' || p.dev === 'dist') w(`  pinMode(${U(p, '_PIN')}, INPUT);`) } if (has('hcsr04')) w('  pinMode(TRIG_PIN, OUTPUT);');
    for (const p of Q) { if (p.dev === 'servo') w(`  ${p.name}Motor.attach(${U(p, '_PIN')});`); else if (p.dev !== 'lcd') w(`  pinMode(${U(p, '_PIN')}, OUTPUT);`) }
    for (const d of dhts) w(`  dht${d}.begin();`); if (has('lcd')) w('  lcd.init();\n  lcd.backlight();');
    if (wifi) { w('  WiFi.begin(ssid, password);\n  while (WiFi.status() != WL_CONNECTED) delay(300);\n  Serial.println("WiFi OK");\n  client.setServer(broker, 1883);'); if (Q.length) w('  client.setCallback(onMessage);') }
    w('}\n\nvoid loop() {'); if (wifi) w('  if (!client.connected()) connectMQTT();\n  client.loop();');
    else if (Q.length) w('  while (Serial.available()) {\n    char c = Serial.read();\n    if (c == \'\\n\') {\n      int i = line.indexOf(\'=\');\n      if (i > 0) command(line.substring(0, i), line.substring(i + 1));\n      line = "";\n    } else if (c != \'\\r\') line += c;\n  }');
    if (I.length) {
      w('\n  if (millis() - lastSend >= 1000) {        // ส่งค่าทุก 1 วินาที\n    lastSend = millis();');
      for (const p of I) {
        const P = U(p, '_PIN'), v = p.name + 'Value';
        if (p.D.part === 'dht') { w(`    float ${v} = dht${p.pin}.read${p.dev === 'temp' ? 'Temperature' : 'Humidity'}();\n    if (!isnan(${v})) send("${p.name}", String(${v}, 1));`); continue }
        const e = { light: `map(analogRead(${P}), 0, 4095, 0, 100)`, pot: `map(analogRead(${P}), 0, 4095, 0, 100)`, soil: `constrain(map(analogRead(${P}), 3972, 1188, 0, 100), 0, 100)`, water: `constrain(map(analogRead(${P}), 0, 2457, 0, 100), 0, 100)`, btn: `digitalRead(${P}) == LOW ? 1 : 0`, pir: `digitalRead(${P})`, dist: null }[p.dev];
        if (p.dev === 'dist') w(`    float ${v} = readCm(${P});\n    if (${v} > 0) send("${p.name}", String(${v}, 1));`); else w(`    int ${v} = ${e};\n    send("${p.name}", String(${v}));`);
      }
      w('  }');
    }
    w('  delay(10);\n}\n'); return o.join('\n').replace(/\n{3,}/g, '\n\n');
  },

  /* วงจรสำหรับ Maker Lab: เซนเซอร์อยู่ซ้าย อุปกรณ์อยู่ขวา */
  project() {
    const { list: L } = this.parts(), C = [{ id: 'esp', type: 'esp32', x: 160, y: 60 }], W = [], w = (...a) => a.forEach(s => { const [x, y] = s.split('>'); W.push({ a: x, b: y }) }), seen = new Set();
    let ly = 20, ry = 20, k = 0; const pin = p => p === 36 ? 'VP' : p === 39 ? 'VN' : String(p);
    const left = (type, h, p) => { const id = 'a' + ++k; C.push({ id, type, x: -120 - (k % 2) * 110, y: ly, ...(p ? { p } : {}) }); ly += h; return id }, right = (type, dx, dy, h, p) => { const id = 'b' + ++k; C.push({ id, type, x: 420 + dx, y: ry + dy, ...(p ? { p } : {}) }); if (h) ry += h + 36; return id };
    for (const p of L.filter(p => p.inn)) {
      if (seen.has(p.key)) continue; seen.add(p.key); const g = pin(p.pin);
      if (p.D.part === 'dht') { const i = left('dht', 140, { model: 11, t: 28, h: 60 }); w(`${i}.VCC>esp.3V3`, `${i}.DATA>esp.${g}`, `${i}.GND>esp.GND`) }
      else if (p.D.part === 'button') { const i = left('button', 100); w(`${i}.1>esp.${g}`, `${i}.2>esp.GND`) }
      else if (p.D.part === 'pir') { const i = left('pir', 120); w(`${i}.VCC>esp.VIN`, `${i}.OUT>esp.${g}`, `${i}.GND>esp.GND`) }
      else if (p.D.part === 'hcsr04') { const i = right('hcsr04', 120, 0, 0), a = right('resistor', 40, 110, 0, { r: 1000 }), b = right('resistor', 150, 150, 210, { r: 2000 }); w(`${i}.VCC>esp.VIN`, `${i}.GND>esp.GND2`, `${i}.TRIG>esp.${TRIG}`, `${i}.ECHO>${a}.2`, `${a}.1>esp.${g}`, `${b}.1>${a}.1`, `${b}.2>esp.GND2`) }
      else { const i = left(p.D.part, 120); w(`${i}.VCC>esp.3V3`, `${i}.GND>esp.GND`, `${i}.${p.D.part === 'pot' ? 'OUT' : 'AO'}>esp.${g}`) }
    }
    for (const p of L.filter(p => !p.inn)) {
      if (seen.has(p.key)) continue; seen.add(p.key); const g = pin(p.pin);
      if (p.dev === 'led') { const r = right('resistor', 0, 70, 0, { r: 220 }), i = right('led', 130, 0, 110, { color: p.col }); w(`esp.${g}>${r}.1`, `${r}.2>${i}.A`, `${i}.K>esp.GND2`) }
      else if (p.dev === 'relay') { const i = right('relay', 60, 0, 170, { trig: 'H' }); w(`${i}.VCC>esp.VIN`, `${i}.GND>esp.GND2`, `${i}.IN>esp.${g}`) }
      else if (p.dev === 'servo') { const i = right('servo', 60, 0, 130); w(`${i}.GND>esp.GND2`, `${i}.VCC>esp.VIN`, `${i}.SIG>esp.${g}`) }
      else if (p.dev === 'buzzer') { const i = right('buzzer', 60, 0, 100); w(`${i}.+>esp.${g}`, `${i}.−>esp.GND2`) }
      else if (p.dev === 'lcd') { const i = right('lcd', 40, 0, 140, { ad: 0x27 }); w(`${i}.GND>esp.GND2`, `${i}.VCC>esp.VIN`, `${i}.SDA>esp.21`, `${i}.SCL>esp.22`) }
    }
    return { v: 1, name: Flow.name.slice(0, 80), lesson: -1, comps: C, wires: W, dash: [], code: this.code('wifi') };
  },

  /* ---------- หน้าต่าง Maker Lab ข้างผัง ---------- */
  site: 'https://suthiphong-ben2.github.io/ben2-maker-lab/', frame: null, state: 'off', onState: null,
  /* ใช้หน้าต่างข้างผังได้เฉพาะเมื่อสองเว็บอยู่ที่อยู่เดียวกัน */
  get near() { return window.__makerlab || (/\/ben2-maker-lab\/aiot\//.test(location.pathname) ? new URL('../', location.href.split('#')[0]).href : location.host === 'suthiphong-ben2.github.io' ? this.site : null) },
  async link() { return this.site + '#p=' + await Link.enc(this.project()) },
  async open(box) {
    const { list, err } = this.parts(); if (!list.length) throw new Error('ยังไม่มีบล็อกหมวด “บอร์ด ESP32” ในผัง'); if (err.length) throw new Error(err[0]);
    const u = this.near; if (!u) return false; this.close(); this.state = 'load'; this.onState?.();
    /* งานที่นักเรียนทำค้างใน Maker Lab ต้องไม่ถูกทับ: หน้าต่างนี้เก็บงานแยกอีกช่อง */
    const keep = (() => { try { return localStorage.getItem('ben2iot:v1') } catch { return null } })(), back = () => { try { keep === null ? localStorage.removeItem('ben2iot:v1') : localStorage.setItem('ben2iot:v1', keep) } catch { } };
    const f = this.frame = h('iframe', { title: 'BEN2 Maker Lab', allow: 'serial; bluetooth' });
    const guard = () => { try { const w = f.contentWindow; if (!w || w.__aiot || w.location.href === 'about:blank') return !!w?.__aiot; const P = w.Storage.prototype, s = P.setItem, g = P.getItem, m = k => k === 'ben2iot:v1' ? 'ben2aiot:ml' : k; P.setItem = function (k, v) { return s.call(this, m(k), v) }; P.getItem = function (k) { return g.call(this, m(k)) }; w.__aiot = true; w.WebSocket = localSocket(); return true } catch { return false } };
    f.src = u + '?aiot#p=' + await Link.enc(this.project()); box.replaceChildren(f);
    const t = setInterval(() => guard() && clearInterval(t), 1);
    return new Promise((ok, no) => {
      const dead = setTimeout(() => { clearInterval(t); no(new Error('เปิด Maker Lab ไม่สำเร็จ ลองใหม่อีกครั้ง')) }, 30000);
      f.onload = async () => {
        clearInterval(t); guard(); back(); const d = f.contentDocument; let i = 0; while (!d?.getElementById('mq1') && i++ < 50) await sleep(100);
        clearTimeout(dead); if (!d?.getElementById('mq1')) { no(new Error('หน้า Maker Lab ไม่ตรงรุ่น')); return }
        await sleep(400); d.getElementById('mq1').click(); this.state = 'ready'; this.onState?.(); ok(true);
      };
    });
  },
  get btn() { return this.frame?.contentDocument?.getElementById('run') },
  get running() { return /หยุด/.test(this.btn?.textContent || '') },
  play(on) { if (this.state === 'ready' && this.btn && this.running !== on) this.btn.click() },
  close() { if (!this.frame) return; try { this.play(false) } catch { } this.frame.remove(); this.frame = null; this.state = 'off'; this.onState?.() }
};
