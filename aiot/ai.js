/* BEN2 AIoT Lab · AI ทั้งหมดทำงานในเบราว์เซอร์ ภาพและเสียงไม่ถูกส่งออกจากเครื่อง
   ไลบรารี: MediaPipe Tasks (Apache-2.0), ONNX Runtime Web (MIT), Tesseract.js (Apache-2.0), jsQR (Apache-2.0) */
'use strict';

/* MediaPipe ส่งสถิติการใช้งาน (ไม่มีภาพหรือเสียง) ไปที่ Google ผู้ใช้เว็บนี้เป็นนักเรียน จึงปิดไว้ */
{ const real = window.fetch; window.fetch = (u, o) => /^https:\/\/odml\.pa\.googleapis\.com\//.test(String(u?.url || u)) ? Promise.resolve(new Response(null, { status: 200 })) : real.call(window, u, o) }

const PLATE = { find: 'models/plate-v9t256.onnx', read: 'models/thai-rec-v5.onnx', dict: 'models/thai-rec-v5.json' };
const CDN = 'https://cdn.jsdelivr.net/npm/', MPM = 'https://storage.googleapis.com/mediapipe-models/';
const LIB = {
  vision: CDN + '@mediapipe/tasks-vision@1.5.0', audio: CDN + '@mediapipe/tasks-audio@1.5.0',
  ort: CDN + 'onnxruntime-web@1.31.1/dist/', tess: CDN + 'tesseract.js@7.0.0/dist/tesseract.min.js', jsqr: CDN + 'jsqr@1.4.0/dist/jsQR.js'
};
const MODELS = {
  object: ['object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite', 7],
  object2: ['object_detector/efficientdet_lite2/float16/1/efficientdet_lite2.tflite', 12],
  face: ['face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', .3],
  mesh: ['face_landmarker/face_landmarker/float16/1/face_landmarker.task', 4],
  hand: ['gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task', 8],
  pose: ['pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', 6],
  classify: ['image_classifier/efficientnet_lite0/float32/1/efficientnet_lite0.tflite', 18],
  embed: ['image_embedder/mobilenet_v3_small/float32/1/mobilenet_v3_small.tflite', 4],
  sound: ['audio_classifier/yamnet/float32/1/yamnet.tflite', 4]
};
const COCO = { person: 'คน', bicycle: 'จักรยาน', car: 'รถยนต์', motorcycle: 'มอเตอร์ไซค์', airplane: 'เครื่องบิน', bus: 'รถบัส', train: 'รถไฟ', truck: 'รถบรรทุก', boat: 'เรือ', 'traffic light': 'ไฟจราจร', 'fire hydrant': 'หัวดับเพลิง', 'stop sign': 'ป้ายหยุด', 'parking meter': 'มิเตอร์จอดรถ', bench: 'ม้านั่ง', bird: 'นก', cat: 'แมว', dog: 'สุนัข', horse: 'ม้า', sheep: 'แกะ', cow: 'วัว', elephant: 'ช้าง', bear: 'หมี', zebra: 'ม้าลาย', giraffe: 'ยีราฟ', backpack: 'เป้', umbrella: 'ร่ม', handbag: 'กระเป๋าถือ', tie: 'เนกไท', suitcase: 'กระเป๋าเดินทาง', frisbee: 'จานร่อน', skis: 'สกี', snowboard: 'สโนว์บอร์ด', 'sports ball': 'ลูกบอล', kite: 'ว่าว', 'baseball bat': 'ไม้เบสบอล', 'baseball glove': 'ถุงมือเบสบอล', skateboard: 'สเกตบอร์ด', surfboard: 'กระดานโต้คลื่น', 'tennis racket': 'ไม้เทนนิส', bottle: 'ขวด', 'wine glass': 'แก้วไวน์', cup: 'แก้วน้ำ', fork: 'ส้อม', knife: 'มีด', spoon: 'ช้อน', bowl: 'ชาม', banana: 'กล้วย', apple: 'แอปเปิล', sandwich: 'แซนด์วิช', orange: 'ส้ม', broccoli: 'บรอกโคลี', carrot: 'แครอต', 'hot dog': 'ฮอตดอก', pizza: 'พิซซา', donut: 'โดนัต', cake: 'เค้ก', chair: 'เก้าอี้', couch: 'โซฟา', 'potted plant': 'ต้นไม้กระถาง', bed: 'เตียง', 'dining table': 'โต๊ะ', toilet: 'โถส้วม', tv: 'จอทีวี', laptop: 'โน้ตบุ๊ก', mouse: 'เมาส์', remote: 'รีโมต', keyboard: 'คีย์บอร์ด', 'cell phone': 'มือถือ', microwave: 'ไมโครเวฟ', oven: 'เตาอบ', toaster: 'เครื่องปิ้งขนมปัง', sink: 'อ่างล้าง', refrigerator: 'ตู้เย็น', book: 'หนังสือ', clock: 'นาฬิกา', vase: 'แจกัน', scissors: 'กรรไกร', 'teddy bear': 'ตุ๊กตาหมี', 'hair drier': 'ไดร์เป่าผม', toothbrush: 'แปรงสีฟัน' };
const GEST = { None: 'ไม่มีท่า', Closed_Fist: 'กำมือ', Open_Palm: 'แบมือ', Pointing_Up: 'ชี้ขึ้น', Thumb_Down: 'นิ้วโป้งลง', Thumb_Up: 'นิ้วโป้งขึ้น', Victory: 'ชูสองนิ้ว', ILoveYou: 'ไอเลิฟยู' };
const PROV = 'กรุงเทพมหานคร กระบี่ กาญจนบุรี กาฬสินธุ์ กำแพงเพชร ขอนแก่น จันทบุรี ฉะเชิงเทรา ชลบุรี ชัยนาท ชัยภูมิ ชุมพร เชียงราย เชียงใหม่ ตรัง ตราด ตาก นครนายก นครปฐม นครพนม นครราชสีมา นครศรีธรรมราช นครสวรรค์ นนทบุรี นราธิวาส น่าน บึงกาฬ บุรีรัมย์ ปทุมธานี ประจวบคีรีขันธ์ ปราจีนบุรี ปัตตานี พระนครศรีอยุธยา พะเยา พังงา พัทลุง พิจิตร พิษณุโลก เพชรบุรี เพชรบูรณ์ แพร่ ภูเก็ต มหาสารคาม มุกดาหาร แม่ฮ่องสอน ยโสธร ยะลา ร้อยเอ็ด ระนอง ระยอง ราชบุรี ลพบุรี ลำปาง ลำพูน เลย ศรีสะเกษ สกลนคร สงขลา สตูล สมุทรปราการ สมุทรสงคราม สมุทรสาคร สระแก้ว สระบุรี สิงห์บุรี สุโขทัย สุพรรณบุรี สุราษฎร์ธานี สุรินทร์ หนองคาย หนองบัวลำภู อ่างทอง อำนาจเจริญ อุดรธานี อุตรดิตถ์ อุทัยธานี อุบลราชธานี เบตง'.split(' ');

/* ---------- งานภาพพื้นฐาน ---------- */
const Img = {
  make(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c },
  g(c) { return c.getContext('2d', { willReadFrequently: true }) },
  copy(s, w = s.width, h = s.height) { const c = this.make(w, h); this.g(c).drawImage(s, 0, 0, c.width, c.height); return c },
  fit(s, W, H, max) { const k = Math.min(1, max / Math.max(W, H)), c = this.make(W * k, H * k); this.g(c).drawImage(s, 0, 0, c.width, c.height); return c },
  async url(u) { const i = new Image(); i.src = u; await i.decode(); return i },
  async blob(b) { const u = URL.createObjectURL(b); try { const i = await this.url(u); return this.fit(i, i.naturalWidth, i.naturalHeight, 1280) } finally { URL.revokeObjectURL(u) } },
  toBlob(c, t = 'image/jpeg', q = .8) { return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('แปลงภาพไม่ได้')), t, q)) },
  crop(s, x, y, w, h) { x = clamp(Math.round(x), 0, s.width - 1); y = clamp(Math.round(y), 0, s.height - 1); w = clamp(Math.round(w), 1, s.width - x); h = clamp(Math.round(h), 1, s.height - y); const c = this.make(w, h); this.g(c).drawImage(s, x, y, w, h, 0, 0, w, h); return c },
  px(s, f) { const c = this.copy(s), g = this.g(c), d = g.getImageData(0, 0, c.width, c.height); f(d.data, c.width, c.height); g.putImageData(d, 0, 0); return c },
  label(g, t, x, y, col, k) {
    g.font = `600 ${Math.round(15 * k)}px "IBM Plex Sans Thai",sans-serif`; const w = g.measureText(t).width + 10 * k, H = 22 * k; y = y < H ? y + H : y;
    g.fillStyle = col; g.fillRect(x, y - H, w, H); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, x + 5 * k, y - H / 2 + k);
  },
  draw(src, det, names = true) {
    const c = this.copy(src), g = this.g(c), k = Math.max(.8, c.width / 480), P = ['#1d4ed8', '#c2410c', '#0e8f80', '#a21caf', '#15803d', '#b3180f'], seen = {};
    let n = 0; const sx = c.width / (det.w || c.width), sy = c.height / (det.h || c.height);
    for (const i of det.items) {
      const col = P[(seen[i.label] ??= n++) % P.length]; g.strokeStyle = col; g.lineWidth = 3 * k;
      if (i.w) { g.strokeRect(i.x * sx, i.y * sy, i.w * sx, i.h * sy) }
      if (i.pts) {
        g.lineWidth = 2.4 * k; for (const [a, b] of i.lines || []) if (i.pts[a] && i.pts[b]) { g.beginPath(); g.moveTo(i.pts[a][0] * sx, i.pts[a][1] * sy); g.lineTo(i.pts[b][0] * sx, i.pts[b][1] * sy); g.stroke() }
        g.fillStyle = '#ffcb05'; if (i.pts.length < 60) for (const q of i.pts) { g.beginPath(); g.arc(q[0] * sx, q[1] * sy, 2.8 * k, 0, 7); g.fill() }
      }
      if (names && i.w) this.label(g, (i.id ? `#${i.id} ` : '') + (i.th || i.label) + (i.score ? ' ' + Math.round(i.score * 100) + '%' : ''), i.x * sx, i.y * sy, col, k);
    }
    return c;
  }
};

/* ---------- โหลดไลบรารีและโมเดลครั้งเดียว ใช้ร่วมกันทุกบล็อก ---------- */
const AI = {
  c: {}, vc: new Map(), blocked: false,
  once(k, f) { return this.c[k] ??= f().catch(e => { delete this.c[k]; throw this.why(e) }) },
  why(e) {
    const t = String(e?.message || e);
    if (this.blocked) return new Error('AI ใช้ได้เมื่อเปิดจากเว็บโรงเรียน หน้าตัวอย่างนี้โหลดโมเดลไม่ได้');
    return new Error(/fetch|network|import|load/i.test(t) ? 'โหลดโมเดล AI ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดรันใหม่' : t.slice(0, 200));
  },
  script(u) { return this.once('js:' + u, () => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: u, onload: ok, onerror: () => no(new Error('load ' + u)) })))) },
  vision() { return this.once('vision', async () => { const m = await import(LIB.vision + '/vision_bundle.mjs'); return [m, await m.FilesetResolver.forVisionTasks(LIB.vision + '/wasm')] }) },
  /* GPU เร็วกว่า ถ้าเครื่องไม่รองรับจะใช้ CPU แทนเอง */
  task(key, cls, model, opt = {}) {
    return this.once('task:' + key, async () => {
      const [m, files] = await this.vision(), base = { modelAssetPath: MPM + MODELS[model][0] };
      const mk = d => m[cls].createFromOptions(files, { baseOptions: { ...base, delegate: d }, runningMode: 'IMAGE', ...opt });
      try { return await mk(this.cpu ? 'CPU' : 'GPU') } catch (e) { if (this.cpu) throw e; return mk('CPU') }
    });
  },
  async need(c, key, name, mb, f) {
    if (!this.c[key]) c.say(`กำลังโหลด ${name}${mb ? ` (ราว ${mb < 1 ? 1 : Math.round(mb)} MB)` : ''} ครั้งแรกอาจนาน`, 'wait');
    return f();
  },
  get(c, key, cls, model, opt, name) { return this.need(c, 'task:' + key, name, MODELS[model][1], () => this.task(key, cls, model, opt)) },
  /* ตัวรันแบบใช้การ์ดจอ แยกจากตัวปกติ เพราะสองแบบตั้งค่าร่วมกันไม่ได้ */
  async ortGpu() { return this.once('ortgpu', async () => { if (!await navigator.gpu?.requestAdapter()) throw new Error('เครื่องนี้ใช้การ์ดจอกับ YOLO ไม่ได้ เลือก “ตัวประมวลผลหลัก” แทน'); const keep = window.ort; await this.script(LIB.ort + 'ort.webgpu.min.js'); const g = window.ort; window.ort = keep; g.env.wasm.wasmPaths = LIB.ort; g.env.logLevel = 'error'; return g }) },
  async ort() { await this.script(LIB.ort + 'ort.min.js'); ort.env.wasm.wasmPaths = LIB.ort; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = true; /* คำนวณนอกหน้าจอหลัก หน้าเว็บจึงไม่ค้าง */ ort.env.logLevel = 'error'; return ort },
  tess() { return this.once('tess', async () => { await this.script(LIB.tess); return Tesseract.createWorker(['tha', 'eng']) }) },

  /* ---- ตรวจจับวัตถุ ---- */
  async objects(c, im) {
    const k = c.p.model === 'object2' ? 'object2' : 'object', T = await this.get(c, k, 'ObjectDetector', k, { scoreThreshold: .2, maxResults: 30 }, 'โมเดลตรวจจับวัตถุ');
    const r = T.detect(im);
    return { w: im.width, h: im.height, items: r.detections.map(d => { const b = d.boundingBox, q = d.categories[0]; return { label: q.categoryName, th: COCO[q.categoryName] || q.categoryName, score: q.score, x: b.originX, y: b.originY, w: b.width, h: b.height } }) };
  },
  async faces(c, im) {
    const T = await this.get(c, 'face', 'FaceDetector', 'face', { minDetectionConfidence: .3 }, 'โมเดลหาใบหน้า');
    return { w: im.width, h: im.height, items: T.detect(im).detections.map(d => { const b = d.boundingBox; return { label: 'face', th: 'ใบหน้า', score: d.categories[0].score, x: b.originX, y: b.originY, w: b.width, h: b.height } }) };
  },
  box(pts, W, H, pad = .04) { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.min(...X) - W * pad), y = Math.max(0, Math.min(...Y) - H * pad); return { x, y, w: Math.min(W, Math.max(...X) + W * pad) - x, h: Math.min(H, Math.max(...Y) + H * pad) - y } },
  async mesh(c, im) {
    const T = await this.get(c, 'mesh', 'FaceLandmarker', 'mesh', { outputFaceBlendshapes: true, numFaces: 1 }, 'โมเดลสีหน้า'), r = T.detect(im), L = r.faceLandmarks[0];
    if (!L) return null;
    const pts = L.map(p => [p.x * im.width, p.y * im.height]), B = Object.fromEntries((r.faceBlendshapes[0]?.categories || []).map(q => [q.categoryName, q.score]));
    const nose = L[1], l = L[234], R = L[454], top = L[10], chin = L[152];
    return { B, det: { w: im.width, h: im.height, items: [{ label: "face", th: "ใบหน้า", score: 0, pts, ...this.box(pts, im.width, im.height, .01) }] }, blink: Math.round(50 * ((B.eyeBlinkLeft || 0) + (B.eyeBlinkRight || 0))), mouth: Math.round(100 * (B.jawOpen || 0)), smile: Math.round(50 * ((B.mouthSmileLeft || 0) + (B.mouthSmileRight || 0))), turn: Math.round(clamp(((nose.x - l.x) / (R.x - l.x || 1) - .5) * 200, -100, 100)), nod: Math.round(clamp(((nose.y - top.y) / (chin.y - top.y || 1) - .55) * 300, -100, 100)) };
  },
  HL: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]],
  async hands(c, im) {
    const T = await this.get(c, 'hand', 'GestureRecognizer', 'hand', { numHands: 2 }, 'โมเดลท่ามือ'), r = T.recognize(im);
    return {
      w: im.width, h: im.height, items: r.landmarks.map((L, i) => {
        const pts = L.map(p => [p.x * im.width, p.y * im.height]), g = r.gestures[i]?.[0], D = (a, b) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
        let up = [8, 12, 16, 20].filter(t => D(t, 0) > D(t - 2, 0) * 1.08).length; if (D(4, 17) > D(3, 17) * 1.08 && D(4, 5) > D(0, 5) * .35) up++;
        const nm = g?.categoryName || 'None'; return { label: nm, th: GEST[nm] || nm, score: g?.score || 0, fingers: up, pinch: Math.round(clamp(D(4, 8) / (D(0, 9) || 1) * 80, 0, 100)), pts, lines: this.HL, ...this.box(pts, im.width, im.height) };
      })
    };
  },
  PL: [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]],
  async pose(c, im) {
    const T = await this.get(c, 'pose', 'PoseLandmarker', 'pose', { numPoses: 2 }, 'โมเดลท่าทาง'), r = T.detect(im);
    const ang = (p, a, b, q) => { const u = Math.atan2(p[a][1] - p[b][1], p[a][0] - p[b][0]) - Math.atan2(p[q][1] - p[b][1], p[q][0] - p[b][0]), d = Math.abs(u * 180 / Math.PI); return Math.round(d > 180 ? 360 - d : d) };
    return {
      w: im.width, h: im.height, items: r.landmarks.map(L => {
        const pts = L.map(p => [p.x * im.width, p.y * im.height]), rU = pts[16][1] < pts[12][1], lU = pts[15][1] < pts[11][1];
        return { label: 'person', th: 'คน', score: 0, pts, lines: this.PL, up: rU && lU ? 'ยกสองมือ' : rU ? 'ยกมือขวา' : lU ? 'ยกมือซ้าย' : 'ไม่ยกมือ', elbowL: ang(pts, 11, 13, 15), elbowR: ang(pts, 12, 14, 16), kneeL: ang(pts, 23, 25, 27), kneeR: ang(pts, 24, 26, 28), ...this.box(pts.slice(0, 29), im.width, im.height) };
      })
    };
  },
  async classify(c, im) { const T = await this.get(c, 'classify', 'ImageClassifier', 'classify', { maxResults: 3 }, 'โมเดลจำแนกภาพ'); return T.classify(im).classifications[0]?.categories.map(q => ({ label: q.categoryName || q.displayName, score: q.score })) || [] },

  /* ---- เทรนเอง: ภาพ → เวกเตอร์ → เทียบตัวอย่างที่ใกล้ที่สุด (kNN) ---- */
  async embed(c, im) {
    const T = await this.get(c, 'embed', 'ImageEmbedder', 'embed', { l2Normalize: true }, 'โมเดลแปลงภาพเป็นตัวเลข'), s = Math.min(im.width, im.height);
    const v = T.embed(Img.copy(Img.crop(im, (im.width - s) / 2, (im.height - s) / 2, s, s), 224, 224)).embeddings[0].floatEmbedding;
    let m = 1e-9; for (const x of v) m = Math.max(m, Math.abs(x)); return Int8Array.from(v, x => Math.round(x / m * 127));
  },
  pack: a => btoa(String.fromCharCode(...new Uint8Array(a.buffer, a.byteOffset, a.length))),
  unpack: s => Int8Array.from(atob(s), c => c.charCodeAt(0) << 24 >> 24),
  cos(a, b) { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i] } return d / Math.sqrt(x * y || 1) },
  knn(cls, v) {
    const all = []; cls.forEach((k, i) => { for (const s of k.v || []) { let u = this.vc.get(s); if (!u) this.vc.set(s, u = this.unpack(s)); all.push([this.cos(v, u), i]) } });
    if (!all.length) return null; all.sort((a, b) => b[0] - a[0]);
    const K = all.slice(0, Math.min(7, Math.max(1, Math.min(...cls.filter(k => k.v?.length).map(k => k.v.length))))), sum = cls.map(() => 0); let t = 0;
    for (const [s, i] of K) { const w = Math.exp((s - K[0][0]) * 12); sum[i] += w; t += w }
    const i = sum.indexOf(Math.max(...sum)); return { i, score: sum[i] / t, near: K[0][0], all: sum.map(x => x / t) };
  },

  /* ---- ป้ายทะเบียนไทย: หาป้าย (YOLOv9-t 256) แล้วอ่านทีละบรรทัด (PP-OCRv5 ภาษาไทย) ---- */
  plateKit(c) {
    return this.need(c, 'plate', 'ชุดอ่านป้ายทะเบียน', 16, () => this.once('plate', async () => {
      const o = await this.ort(), buf = async u => { const r = await fetch(new URL(u, location.href)); if (!r.ok) throw new Error('load ' + u); return r.arrayBuffer() }, S = b => o.InferenceSession.create(b, { executionProviders: ['wasm'] });
      const [a, b, d] = await Promise.all([buf(PLATE.find), buf(PLATE.read), fetch(new URL(PLATE.dict, location.href)).then(r => r.json())]); return { o, find: await S(a), read: await S(b), ch: ['', ...d, ' '] };
    }));
  },
  /* รูปที่ครอปมาแค่ป้ายจนเต็มกรอบ โมเดลจะหาไม่เจอ จึงเติมขอบแล้วหาอีกรอบ เฉพาะรูปที่สัดส่วนเป็นแผ่นป้าย (ภาพกล้องไม่เข้าเงื่อนไข) */
  async findPlates(c, im, conf = .3) {
    const d = await this.scanPlates(c, im, conf), r = im.width / im.height; if (d.items.length || r < 1.9 || r > 3) return d;
    const W = im.width * 2, H = im.height * 2, k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'); g.fillStyle = '#556'; g.fillRect(0, 0, W, H); g.drawImage(im, W / 4, H / 4); const e = await this.scanPlates(c, k, conf);
    return { ...d, items: e.items.map(b => { const x = clamp(b.x - W / 4, 0, im.width), y = clamp(b.y - H / 4, 0, im.height); return { ...b, x, y, w: clamp(b.x + b.w - W / 4, 0, im.width) - x, h: clamp(b.y + b.h - H / 4, 0, im.height) - y } }).filter(b => b.w > 20 && b.h > 10) };
  },
  async scanPlates(c, im, conf) {
    const K = await this.plateKit(c), N = 256, k = Math.min(N / im.width, N / im.height), w = Math.round(im.width * k), H = Math.round(im.height * k), ox = (N - w) >> 1, oy = (N - H) >> 1, cv = Img.make(N, N), g = Img.g(cv); g.fillStyle = '#727272'; g.fillRect(0, 0, N, N); g.drawImage(im, ox, oy, w, H);
    const d = g.getImageData(0, 0, N, N).data, f = new Float32Array(3 * N * N), n = N * N; for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) f[q * n + i] = d[i * 4 + q] / 255;
    const r = (await K.find.run({ images: new K.o.Tensor('float32', f, [1, 3, N, N]) })).output0, L = []; for (let i = 0; i < r.dims[0]; i++) { const v = r.data.slice(i * 7, i * 7 + 7); if (v[6] >= conf) L.push({ label: 'plate', th: 'ป้าย', score: v[6], x: (v[1] - ox) / k, y: (v[2] - oy) / k, w: (v[3] - v[1]) / k, h: (v[4] - v[2]) / k }) }
    return { w: im.width, h: im.height, items: L.sort((a, b) => b.w * b.h - a.w * a.h) };
  },
  /* only = ยอมรับเฉพาะตัวอักษรที่มีบนป้ายไทย กันการอ่าน ท เป็น n */
  async readLine(c, im, only) {
    const K = await this.plateKit(c), w = clamp(Math.round(im.width * 48 / im.height), 32, 960), m = Img.copy(im, w, 48), d = Img.g(m).getImageData(0, 0, w, 48).data, n = w * 48, f = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) f[q * n + i] = d[i * 4 + 2 - q] / 127.5 - 1;
    const r = Object.values(await K.read.run({ x: new K.o.Tensor('float32', f, [1, 3, 48, w]) }))[0], [, T, C] = r.dims; const ok = only && (K.only ??= K.ch.map((x, j) => !j || /^[ก-ฮ0-9๐-๙]$/.test(x))); let s = '', last = 0, p = 0, k = 0; for (let t = 0; t < T; t++) { let b = 0, v = -1e9; for (let j = 0; j < C; j++) { if (ok && !ok[j]) continue; const x = r.data[t * C + j]; if (x > v) { v = x; b = j } } if (b && b !== last) { s += K.ch[b]; p += v; k++ } last = b } return { text: s, conf: k ? p / k : 0 };
  },
  async readThai(c, im) {
    const w = im.width, h_ = im.height, cut = (a, b) => Img.crop(im, 0, h_ * a, w, h_ * (b - a)), moto = h_ / w > .68, A = await this.readLine(c, moto ? cut(0, .42) : cut(0, .66), this.strict !== false), B_ = await this.readLine(c, moto ? cut(.36, .64) : cut(.6, 1)), D = moto ? await this.readLine(c, cut(.56, 1), this.strict !== false) : null;
    const t = (A.text + (D ? ' ' + D.text : '')).replace(/[๐-๙]/g, x => x.charCodeAt(0) - 3664).replace(/[^ก-ฮ0-9]/g, ''), m = /^(\d?[ก-ฮ]{2,3})(\d{1,4})$/.exec(t), q = B_.text.replace(/[^ก-ฮะ-์]/g, ''); let pv = '', best = .5; for (const p of PROV) { const d = this.lev(q, p) / Math.max(q.length, p.length, 1); if (d < best) { best = d; pv = p } }
    return { no: m ? m[1] + ' ' + m[2] : '', pv, raw: `${A.text}${D ? ' / ' + D.text : ''} | ${B_.text}`, conf: Math.round(Math.min(A.conf, D ? D.conf : 1) * 100) };
  },

  /* ---- โมเดล YOLO ของตัวเอง (ไฟล์ .onnx) ---- */
  async yolo(c, im, file, names, conf, iou, gpu) {
    const key = 'yolo:' + file + (gpu ? ':gpu' : ''), S = await this.need(c, key, 'โมเดล ' + file, 0, () => this.once(key, async () => {
      const b = await DB.get('onnx:' + file); if (!b) throw new Error('ยังไม่มีไฟล์โมเดลในเครื่องนี้ กด “เลือกไฟล์ .onnx”');
      const o = await (gpu ? this.ortGpu() : this.ort()), s = await o.InferenceSession.create(b, { executionProviders: [gpu ? 'webgpu' : 'wasm'] });
      const meta = s.inputMetadata?.[0]?.shape || s.inputMetadata?.[s.inputNames[0]]?.shape || []; return { o, s, size: Number(meta[2]) || 640, half: (s.inputMetadata?.[0]?.type || '') === 'float16' };
    }));
    const N = S.size, k = Math.min(N / im.width, N / im.height), ox = (N - im.width * k) / 2, oy = (N - im.height * k) / 2, cv = Img.make(N, N), g = Img.g(cv);
    g.fillStyle = '#727272'; g.fillRect(0, 0, N, N); g.drawImage(im, ox, oy, im.width * k, im.height * k);
    const d = g.getImageData(0, 0, N, N).data, f = new Float32Array(3 * N * N); for (let i = 0, n = N * N; i < n; i++) { f[i] = d[i * 4] / 255; f[n + i] = d[i * 4 + 1] / 255; f[2 * n + i] = d[i * 4 + 2] / 255 }
    const r = await S.s.run({ [S.s.inputNames[0]]: S.half ? new S.o.Tensor('float16', this.half(f), [1, 3, N, N]) : new S.o.Tensor('float32', f, [1, 3, N, N]) }), out = r[S.s.outputNames[0]];
    return { w: im.width, h: im.height, items: this.decode(out.type === 'float16' ? this.full(out.data) : out.data, out.dims, conf, iou).map(q => ({ label: names[q.c] || 'class ' + q.c, th: names[q.c] || 'คลาส ' + q.c, score: q.s, x: (q.x - ox) / k, y: (q.y - oy) / k, w: q.w / k, h: q.h / k })) };
  },
  /* โมเดลแบบ half precision (float16) */
  half(f) { if (globalThis.Float16Array) return new Float16Array(f); const o = new Uint16Array(f.length), F = new Float32Array(1), I = new Uint32Array(F.buffer); for (let i = 0; i < f.length; i++) { F[0] = f[i]; const x = I[0], e = (x >> 23 & 255) - 112; o[i] = e <= 0 ? 0 : x >> 16 & 0x8000 | e << 10 | x >> 13 & 0x3ff } return o },
  full(a) { if (!(a instanceof Uint16Array)) return a; const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { const h = a[i], s = h & 0x8000 ? -1 : 1, e = h >> 10 & 31, m = h & 0x3ff; o[i] = e ? s * 2 ** (e - 15) * (1 + m / 1024) : s * 2 ** -14 * m / 1024 } return o },
  /* รองรับผลแบบ YOLOv8/11 [1, 4+คลาส, จุด], YOLOv5 [1, จุด, 5+คลาส] และแบบไม่ต้อง NMS [1, N, 6] */
  decode(D, dims, conf, iou) {
    const [, a, b] = dims, B = [];
    if (b === 6 && a <= 1000) { for (let i = 0; i < a; i++) { const o = i * 6, s = D[o + 4]; if (s >= conf) B.push({ x: D[o], y: D[o + 1], w: D[o + 2] - D[o], h: D[o + 3] - D[o + 1], s, c: Math.round(D[o + 5]) }) } return B }
    const flip = a < b, n = flip ? b : a, m = flip ? a : b, at = flip ? (i, j) => D[j * n + i] : (i, j) => D[i * m + j], from = flip ? 4 : 5;
    for (let i = 0; i < n; i++) { const ob = flip ? 1 : at(i, 4); if (ob < conf) continue; let s = 0, c = 0; for (let j = from; j < m; j++) { const v = at(i, j) * ob; if (v > s) { s = v; c = j - from } } if (s >= conf) { const w = at(i, 2), h = at(i, 3); B.push({ x: at(i, 0) - w / 2, y: at(i, 1) - h / 2, w, h, s, c }) } }
    B.sort((p, q) => q.s - p.s); const K = [];
    for (const p of B) { if (K.length >= 100) break; if (!K.some(q => q.c === p.c && this.iou(p, q) > iou)) K.push(p) } return K;
  },
  iou(p, q) { const w = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), h = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); if (w <= 0 || h <= 0) return 0; const i = w * h; return i / (p.w * p.h + q.w * q.h - i) },

  /* ---- อ่านข้อความ / ป้ายทะเบียน / QR ---- */
  async ocr(c, im, mode) {
    const W = await this.need(c, 'tess', 'ตัวอ่านข้อความไทย-อังกฤษ', 12, () => this.tess()); c.say('กำลังอ่าน...', 'wait');
    const k = clamp((mode === 'line' ? 1000 : 1400) / im.width, .5, 4); let s = Img.copy(im, im.width * k, im.height * k);
    if (mode !== 'raw') s = Img.px(s, (d, w, h) => { const H = new Uint32Array(256); for (let i = 0; i < d.length; i += 4) { const y = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114 | 0; d[i] = y; H[y]++ } let lo = 0, hi = 255, a = 0; const n = w * h; while (a < n * .03) a += H[lo++]; a = 0; while (a < n * .1) a += H[hi--]; const z = 255 / Math.max(20, hi - lo); for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = clamp((d[i] - lo) * z, 0, 255) });
    await W.setParameters({ tessedit_pageseg_mode: mode === 'line' ? '7' : '3' });
    const r = (await W.recognize(s)).data; return { text: r.text.trim(), conf: Math.round(r.confidence) };
  },
  lev(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++)q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q } return p[b.length] },
  async qr(im) { await this.script(LIB.jsqr); const s = im.width > 800 ? Img.fit(im, im.width, im.height, 800) : im, d = Img.g(s).getImageData(0, 0, s.width, s.height), r = jsQR(d.data, s.width, s.height); if (!r) return null; const k = im.width / s.width, L = r.location, P = [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner].map(p => [p.x * k, p.y * k]); return { text: r.data, pts: P } },

  /* ---- เสียง ---- */
  sound(c) { return this.need(c, 'sound', 'โมเดลจำแนกเสียง', 4, () => this.once('sound', async () => { const m = await import(LIB.audio + '/audio_bundle.mjs'); return m.AudioClassifier.createFromOptions(await m.FilesetResolver.forAudioTasks(LIB.audio + '/wasm'), { baseOptions: { modelAssetPath: MPM + MODELS.sound[0] }, maxResults: 3 }) })) }
};

/* ---------- ติดตามวัตถุข้ามภาพ: จับคู่กรอบที่ซ้อนหรือใกล้กันที่สุด ---------- */
class Tracker {
  constructor() { this.T = []; this.n = 0 }
  step(items, W, keep = 12) {
    const P = []; items.forEach((d, i) => this.T.forEach((t, j) => { if (t.label !== d.label) return; const dx = (t.x + t.w / 2) - (d.x + d.w / 2), dy = (t.y + t.h / 2) - (d.y + d.h / 2), s = AI.iou(t, d) + Math.max(0, .5 - Math.hypot(dx, dy) / (W * .2)); if (s > .05) P.push([s, i, j]) }));
    P.sort((a, b) => b[0] - a[0]); const I = new Set(), J = new Set(), now = Date.now();
    for (const [, i, j] of P) { if (I.has(i) || J.has(j)) continue; I.add(i); J.add(j); const d = items[i], t = this.T[j]; t.px = t.x + t.w / 2; t.py = t.y + t.h / 2; Object.assign(t, { x: d.x, y: d.y, w: d.w, h: d.h, miss: 0, age: t.age + 1 }); d.id = t.id; d.t = t }
    items.forEach((d, i) => { if (I.has(i)) return; const t = { id: ++this.n, label: d.label, x: d.x, y: d.y, w: d.w, h: d.h, miss: 0, age: 1, t0: now, px: null, py: null }; this.T.push(t); J.add(this.T.length - 1); d.id = t.id; d.t = t });
    this.T.forEach((t, j) => { if (!J.has(j)) t.miss++ }); this.T = this.T.filter(t => t.miss < keep); return items;
  }
}
