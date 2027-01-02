"""ตรวจว่า BEN2 AIoT Lab ยังทำงานคู่กับ Maker Lab ได้ รันก่อนอัปเดตเว็บทุกครั้ง
ใช้: pip install playwright && playwright install chromium && python3 aiot/tests/check.py
เปิดเซิร์ฟเวอร์ในเครื่องเอง และกันทุกคำขอที่จะไปถึง Apps Script จึงไม่มีแถวทดสอบไปลงชีตจริง"""
import functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://localhost:{srv.server_address[1]}/'
ROWS = [{'id': 'a', 'lesson': 5, 'task': '', 'name': 'ml'}, {'id': 'b', 'lesson': 85, 'task': '', 'name': 'aiot'}, {'id': 'c', 'lesson': 't-x1', 'task': 'x1', 'name': 'aiot-task'}, {'id': 'd', 'lesson': 't-x2', 'task': 'x2', 'name': 'ml-task'}]
TASKS = [{'id': 'x1', 't': 'AIoT · ก', 'rooms': []}, {'id': 'x2', 't': 'วงจร', 'rooms': []}]
FAKE = {'list': {'ok': True, 'rows': ROWS}, 'task_list': {'ok': True, 'tasks': TASKS}, 'task_room': {'ok': True, 'tasks': TASKS}, 'my_list': {'ok': True, 'works': [{'name': 'AIoT · x'}, {'name': 'ไฟกะพริบ'}]}}
def stub(route):
    try: a = json.loads(route.request.post_data or '{}').get('a')
    except ValueError: a = None
    route.fulfill(status=200, headers={'access-control-allow-origin': '*'}, body=json.dumps(FAKE.get(a, {'ok': False, 'error': 'ทดสอบ'})))

bad = []
def check(name, ok, info=''):
    print('ผ่าน ' if ok else 'ตก   ', name, '' if ok else info); ok or bad.append(name)

with sync_playwright() as p:
    px = os.environ.get('HTTPS_PROXY'); exe = os.environ.get('CHROME')
    b = p.chromium.launch(executable_path=exe, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--no-sandbox'], proxy={'server': px, 'bypass': 'localhost'} if px else None)
    def page():
        c = b.new_context(viewport={'width': 1400, 'height': 820}, ignore_https_errors=bool(px)); c.route('https://script.google.com/**', stub); c.add_init_script(f'window.__makerlab={json.dumps(BASE)}'); g = c.new_page(); g.err = []; g.on('pageerror', lambda e: g.err.append(str(e))); return g
    m = page(); m.goto(BASE); m.wait_for_timeout(3000)
    miss = m.evaluate("['mq1','run','modes','acb','alo','a1'].filter(i=>!document.getElementById(i))")
    check('Maker Lab มีปุ่มที่ AIoT Lab ใช้', not miss, miss); check('Maker Lab มีปุ่ม AI + IoT', m.evaluate("!!document.getElementById('aiot')"))
    call = "async a=>(await(await fetch(BEN2_CONFIG.api,{method:'POST',body:JSON.stringify({a,key:'k'})})).json())"
    check('Maker Lab ไม่เห็นคะแนนของ AIoT', [x['name'] for x in m.evaluate(call, 'list')['rows']] == ['ml', 'ml-task'])
    check('Maker Lab ไม่เห็นโจทย์และงานของ AIoT', len(m.evaluate(call, 'task_list')['tasks']) == 1 and len(m.evaluate(call, 'task_room')['tasks']) == 1 and len(m.evaluate(call, 'my_list')['works']) == 1)
    check('Maker Lab ไม่มี error', not m.err, m.err[:2])

    g = page(); g.goto(BASE + 'aiot/'); g.wait_for_timeout(1500)
    check('เปิดครั้งแรกเจอหน้าเริ่มต้น', g.evaluate("UI.mode==='home'&&document.querySelectorAll('#home .hl button').length===LESSONS.length"))
    check('ทุกบล็อกอยู่ในถาดและมีรูป', g.evaluate("Object.keys(BLOCKS).every(t=>ICONS[t]&&famOf(t))&&FAMS.every(f=>f.top.length===10&&f.top.every(t=>BLOCKS[t]&&famOf(t)===f))"))
    g.evaluate("UI.blank()"); g.click('#fams [data-f=in]'); g.click('#tiles [data-t=slider]'); g.click('#fams [data-f=show]'); g.click('#tiles [data-t=value]')
    A, Z = (g.locator(s).first.bounding_box() for s in ('.nd .pt.o i', '.nd .pt[data-s=in] i')); g.mouse.move(A['x'] + 9, A['y'] + 9); g.mouse.down(); g.mouse.move(Z['x'] + 9, Z['y'] + 9, steps=8); g.mouse.up()
    check('แตะบล็อกจากถาดและลากสายได้', g.evaluate("Flow.nodes.length===2&&Flow.wires.length===1"))
    check('บทเรียนและคำถามครบ', g.evaluate("LESSONS.length===12&&LESSONS.every(l=>l.s.length>2&&l.q.length===3&&l.q.every(q=>q[1].length===4&&q[1][q[2]]&&q[3]))"))
    check('ตัวอย่างโหลดได้ทุกผัง', g.evaluate("""()=>EXAMPLES.every(e=>{UI.load({...structuredClone(e.f),id:uid(8)});return Flow.nodes.length===e.f.nodes.length&&Flow.wires.length===e.f.wires.length})"""))
    lost = g.evaluate('''async()=>{const bad=[];const skip=['camera','screen','level','sound','speech','clap','vad','hook','linein','embed','geo','model3d','halt'];for(const t of Object.keys(BLOCKS)){if(skip.includes(t))continue;UI.load({nodes:[{id:'n1',t,x:0,y:0,p:{}}],wires:[],id:uid(8)});UI.pick(['n1']);if(UI.cards.size!==1)bad.push(t);UI.go('dash');UI.go('flow')}UI.blank();return bad}''')
    check('ทุกบล็อกวาง ตั้งค่า และขึ้นแดชบอร์ดได้', not lost, lost)
    g.evaluate("UI.load({...structuredClone(EXAMPLES[1].f),id:uid(8)});Run.start()"); g.wait_for_timeout(2500)
    check('ผังรันแล้วมีข้อมูลไหล', g.evaluate("Run.on&&Flow.nodes.some(n=>n.t==='fake')&&K.n('chart').concat(K.n('value'),K.n('gauge')).length>0")); g.evaluate("Run.stop()")
    g.evaluate("UI.load({...graph('t',{a:['bin',0,0,{dev:'temp'}],b:['cmp',300,0,{op:'>',b:20}],c:['bout',600,0]},'a.o>b.a','b.o>c.i'),id:uid(8)})"); g.click('#b-ml')
    try: g.wait_for_function("Board.state==='ready'", timeout=60000); ready = True
    except Exception: ready = False
    check('เปิดบอร์ดจำลองข้างผัง', ready)
    if ready:
        g.click('#run')
        try: g.wait_for_function("K.got('bin',s=>s.v!==undefined)&&K.n('bout').some(n=>n.s.msg==='เปิด')", timeout=45000); ok = True
        except Exception: ok = False
        check('ค่าเซนเซอร์เข้าผัง และผังสั่งอุปกรณ์ได้', ok, g.evaluate("Flow.nodes.map(n=>n.s.msg)"))
    g.click('#b-home'); g.wait_for_timeout(2500); check('มีปุ่มกลับหน้า Maker Lab', g.url.split('#')[0] == BASE and g.evaluate("!!document.getElementById('mq1')"), g.url)
    check('AIoT Lab ไม่มี error', not g.err, g.err[:3]); b.close()
print('\nผ่านทุกข้อ' if not bad else f'\nมี {len(bad)} ข้อที่ต้องแก้ก่อนขึ้นเว็บ'); sys.exit(bool(bad))
