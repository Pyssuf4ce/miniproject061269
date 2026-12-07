import asyncio, json, os, re, subprocess, sys, time, urllib.request
import edge_tts, imageio_ffmpeg
from playwright.sync_api import sync_playwright

B = 'http://localhost:3123'
W = r'C:\Users\User\AppData\Local\Temp\claude\s\634193686938\scratchpad\demo'
OUT = r'C:\kong67\miniproject061269\demo'
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
VOICE = 'th-TH-PremwadeeNeural'

NARR = [
 "สวัสดีครับ นี่คือ Food Ordering Web Application ระบบสั่งอาหารสำหรับร้านอาหารตามสั่ง ที่ช่วยให้ลูกค้าไม่ต้องต่อคิวอีกต่อไป",
 "เริ่มที่ฝั่งลูกค้า ดูเมนูพร้อมรูปภาพและราคา และกรองอาหารตามหมวดหมู่ได้ทันที",
 "เลือกอาหารลงตะกร้า เพิ่ม ลด หรือลบรายการได้ตามต้องการ โดยยอดรวมจะอัปเดตให้อัตโนมัติ",
 "จากนั้นกรอกชื่อ แล้วกดยืนยันคำสั่งซื้อ ระบบจะออกหมายเลขออเดอร์ให้ทันที",
 "ลูกค้าสามารถติดตามสถานะออเดอร์ของตัวเองได้ตลอดเวลา ไม่ต้องยืนรออยู่หน้าร้าน",
 "ส่วนฝั่งแม่ค้า จะเห็นออเดอร์ทั้งหมดบนแดชบอร์ด ทั้งหมายเลขออเดอร์ ชื่อลูกค้า รายการอาหาร จำนวน และยอดรวม พร้อมตัวนับออเดอร์ในแต่ละสถานะ",
 "แม่ค้ากดเปลี่ยนสถานะได้ทีละขั้น จากรอดำเนินการ เป็นกำลังทำอาหาร และอาหารพร้อมรับ โดยห้ามข้ามขั้นหรือย้อนสถานะ",
 "ฝั่งลูกค้าจะเห็นการเปลี่ยนแปลงทันที พร้อมแจ้งเตือนว่าอาหารพร้อมให้มารับแล้ว",
 "เมื่อส่งมอบอาหารเรียบร้อย แม่ค้ากดเสร็จสิ้น ออเดอร์ก็จบกระบวนการ",
 "ระบบสร้างด้วย Next.js และ MySQL พร้อมใช้งานบน Vercel ขอบคุณที่รับชมครับ",
]
CAPS = [
 "Food Ordering Web App",
 "ฝั่งลูกค้า · ดูเมนู กรองหมวดหมู่",
 "ฝั่งลูกค้า · ตะกร้าสินค้า เพิ่ม / ลด / ลบ",
 "ฝั่งลูกค้า · ยืนยันคำสั่งซื้อ รับหมายเลขออเดอร์",
 "ฝั่งลูกค้า · ติดตามสถานะออเดอร์",
 "ฝั่งแม่ค้า · Vendor Dashboard",
 "Pending → Preparing → Ready ทีละขั้นเท่านั้น",
 "ลูกค้าเห็นสถานะทันที · อาหารพร้อมรับแล้ว 🔔",
 "Ready → Completed · ส่งมอบอาหารเรียบร้อย",
 "Next.js · MySQL · Vercel",
]

def dur(path):
    r = subprocess.run([FF, '-i', path], capture_output=True, text=True)
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r.stderr)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])

D = [dur(f'{W}/n{i}.mp3') for i in range(len(NARR))]
print('durations', [round(d, 1) for d in D], 'sum', round(sum(D), 1))

def api(path, method='GET', body=None):
    req = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body else None, headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(req))

# --- เตรียมข้อมูลตัวอย่างให้แดชบอร์ดดูมีชีวิต (จะลบทิ้งทีหลัง) ---
seed_ids = []
a = api('/api/orders', 'POST', {'customerName': 'คุณต้น', 'items': [{'foodId': 5, 'qty': 1}, {'foodId': 13, 'qty': 2}]}); seed_ids.append(a['orderId'])
b = api('/api/orders', 'POST', {'customerName': 'คุณแอน', 'items': [{'foodId': 9, 'qty': 1}, {'foodId': 3, 'qty': 1}]}); seed_ids.append(b['orderId'])
api(f"/api/orders/{b['orderId']}", 'PATCH', {'status': 'Preparing'})

INIT = r"""
(()=>{
 if(window.__ov) return; window.__ov=1;
 const css=document.createElement('style');
 css.textContent=`
 #__cur{position:fixed;z-index:999999;width:26px;height:26px;margin:-4px 0 0 -4px;pointer-events:none;transition:transform .08s;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}
 .__rip{position:fixed;z-index:999998;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:3px solid #f0591a;pointer-events:none;animation:__r .6s ease-out forwards}
 @keyframes __r{to{transform:scale(4.5);opacity:0}}
 #__cap{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:999997;max-width:86%;padding:12px 28px;border-radius:16px;background:rgba(24,14,6,.82);backdrop-filter:blur(10px);color:#fff;font:600 24px 'Noto Sans Thai','Leelawadee UI',Tahoma,sans-serif;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.35);transition:opacity .35s,transform .35s;border:1px solid rgba(255,255,255,.15)}
 #__cap.h{opacity:0;transform:translateX(-50%) translateY(14px)}
 #__cap:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff8a3d;margin-right:12px;box-shadow:0 0 0 4px rgba(255,138,61,.3)}
 `;
 document.documentElement.appendChild(css);
 const mk=()=>{
  const c=document.createElement('div');c.id='__cur';c.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 2l7 18 2.6-7.4L20 10z" fill="#fff" stroke="#2a1d12" stroke-width="1.6" stroke-linejoin="round"/></svg>';c.style.left='-50px';c.style.top='-50px';document.documentElement.appendChild(c);
  const k=document.createElement('div');k.id='__cap';k.className='h';document.documentElement.appendChild(k);
  window.addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);
  window.addEventListener('mousedown',e=>{const r=document.createElement('div');r.className='__rip';r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';document.documentElement.appendChild(r);setTimeout(()=>r.remove(),700);c.style.transform='scale(.82)'},true);
  window.addEventListener('mouseup',()=>{c.style.transform=''},true);
 };
 window.__cap=t=>{const k=document.getElementById('__cap');if(!k)return;k.classList.add('h');setTimeout(()=>{k.textContent=t;k.classList.remove('h')},260)};
 if(document.body)mk();else document.addEventListener('DOMContentLoaded',mk);
})();
"""

CARD = """<!doctype html><meta charset=utf-8><style>
*{margin:0;box-sizing:border-box}html,body{height:100%;overflow:hidden}
body{display:grid;place-items:center;color:#fff;font-family:'Noto Sans Thai','Leelawadee UI',Tahoma,sans-serif;background:linear-gradient(120deg,#c9430c,#f0591a,#ff9a3d,#ffc15a,#f0591a);background-size:300% 300%;animation:bg 8s ease infinite;text-align:center}
@keyframes bg{50%{background-position:100% 50%}}
@keyframes up{from{opacity:0;transform:translateY(40px) scale(.92)}to{opacity:1;transform:none}}
@keyframes fl{50%{transform:translateY(-14px) rotate(6deg)}}
.o{position:absolute;border-radius:50%;background:rgba(255,255,255,.12);animation:fl 5s ease-in-out infinite}
.e{font-size:140px;animation:up .9s both,fl 4s 1s ease-in-out infinite;filter:drop-shadow(0 20px 30px rgba(0,0,0,.25))}
h1{font-size:68px;margin-top:10px;animation:up .9s .25s both;letter-spacing:-1px}
p{font-size:30px;margin-top:14px;opacity:.95;animation:up .9s .5s both}
.chips{margin-top:34px;display:flex;gap:14px;justify-content:center;animation:up .9s .8s both}
.chips span{background:rgba(255,255,255,.22);border:1px solid rgba(255,255,255,.4);padding:10px 24px;border-radius:999px;font-size:22px;backdrop-filter:blur(6px)}
</style><div class=o style="width:420px;height:420px;left:-100px;top:-120px"></div><div class=o style="width:300px;height:300px;right:-60px;bottom:-80px;animation-delay:1s"></div><div class=o style="width:140px;height:140px;right:18%;top:12%;animation-delay:2s"></div>
<div style="position:relative"><div class=e>🍛</div><h1>%TITLE%</h1><p>%SUB%</p><div class=chips>%CHIPS%</div></div>"""

def card(title, sub, chips):
    return CARD.replace('%TITLE%', title).replace('%SUB%', sub).replace('%CHIPS%', ''.join(f'<span>{c}</span>' for c in chips))

starts = {}
demo_ids = []
with sync_playwright() as p:
    br = p.chromium.launch(args=['--force-device-scale-factor=1'])
    # warm up (dev server compile) ก่อนเริ่มอัด
    wc = br.new_context(); wp = wc.new_page(); wp.goto(B); wp.wait_for_selector('.food'); wp.goto(B + '/vendor'); wp.wait_for_selector('.ocard'); wc.close()

    ctx = br.new_context(viewport={'width': 1280, 'height': 720}, record_video_dir=W, record_video_size={'width': 1280, 'height': 720})
    ctx.add_init_script(INIT)
    pg = ctx.new_page(); T0 = time.time(); now = lambda: time.time() - T0

    def cap(i): pg.evaluate(f"window.__cap && window.__cap({json.dumps(CAPS[i])})")
    def move(sel, nth=0):
        el = pg.locator(sel).nth(nth); el.scroll_into_view_if_needed(); pg.wait_for_timeout(250)
        bb = el.bounding_box(); pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2, steps=28); pg.wait_for_timeout(180)
    def click(sel, nth=0, after=550):
        move(sel, nth); pg.mouse.down(); pg.wait_for_timeout(70); pg.mouse.up(); pg.wait_for_timeout(after)
    def seg(i, fn):
        starts[i] = now(); cap(i) if i else None; t = now(); fn(); rest = D[i] + 0.7 - (now() - t)
        if rest > 0: pg.wait_for_timeout(int(rest * 1000))

    # 0 intro
    def s0():
        pg.set_content(card('สั่งอาหารตามสั่ง', 'Food Ordering Web Application', ['ไม่ต้องต่อคิว', 'ติดตามสถานะเรียลไทม์', 'แม่ค้าจัดคิวง่าย']))
    seg(0, s0)
    # 1 menu
    def s1():
        pg.goto(B); pg.wait_for_selector('.food img'); pg.wait_for_timeout(1500); pg.mouse.move(640, 300); cap(1)
        pg.wait_for_timeout(1200)
        click('.chip:has-text("จานเดียว")', after=1100); click('.chip:has-text("ผัด/ทอด")', after=1100)
        click('.chip:has-text("ต้ม/แกง")', after=1000); click('.chip:has-text("ทั้งหมด")', after=600)
    seg(1, s1)
    # 2 cart
    def s2():
        cap(2)
        click('.food .btn', 0, 450); click('.food .btn', 0, 450); click('.food .btn', 1, 450); click('.food .btn', 1, 450); click('.food .btn', 2, 700)
        click('.line >> nth=0 >> button:has-text("+")', 0, 650)
        click('.line >> nth=1 >> button:has-text("−")', 0, 650)
        click('.line >> nth=2 >> .del', 0, 800)
    seg(2, s2)
    # 3 confirm
    def s3():
        cap(3)
        move('input.txt'); pg.mouse.down(); pg.mouse.up(); pg.type('input.txt', 'คุณสมหญิง', delay=140); pg.wait_for_timeout(500)
        click('.cart .btn:has-text("ยืนยัน")', after=300)
        pg.wait_for_selector('.modal .no'); demo_ids.append(int(pg.inner_text('.modal .no')[1:]))
        pg.wait_for_timeout(2400)
    seg(3, s3)
    # 4 track
    def s4():
        cap(4); click('.modal .btn:has-text("ติดตามสถานะ")', after=1200); pg.wait_for_selector('.ocard')
        pg.mouse.move(900, 420, steps=20)
    seg(4, s4)
    # 5 vendor
    def s5():
        cap(5); click('a.tab:has-text("แม่ค้า")', after=1500); pg.wait_for_selector('.ocard'); pg.wait_for_timeout(1200)
        pg.mouse.move(300, 160, steps=25); pg.wait_for_timeout(700)
        click('.stat.Pending', after=900); click('.stat.Preparing', after=900); click('.chip:has-text("ทั้งหมด")', after=700)
        pg.mouse.move(700, 480, steps=20)
    seg(5, s5)
    # 6 advance to Ready
    def s6():
        cap(6)
        card_sel = '.ocard:has-text("คุณสมหญิง") .btn'
        click(card_sel, 0, 1900)
        click(card_sel, 0, 1900)
    seg(6, s6)
    # 7 customer sees ready
    def s7():
        cap(7); click('a.tab:has-text("หน้าลูกค้า")', after=1200); pg.wait_for_selector('.food')
        click('.tab:has-text("ออเดอร์ของฉัน")', after=1200); pg.wait_for_selector('.readybox'); pg.mouse.move(900, 500, steps=20)
    seg(7, s7)
    # 8 complete
    def s8():
        cap(8); click('a.tab:has-text("แม่ค้า")', after=1400); pg.wait_for_selector('.ocard')
        click('.ocard:has-text("คุณสมหญิง") .btn', 0, 1800)
    seg(8, s8)
    # 9 outro
    def s9():
        pg.evaluate("document.getElementById('__cap')?.classList.add('h')")
        pg.wait_for_timeout(300)
        pg.set_content(card('ขอบคุณที่รับชม', 'Food Ordering Web Application', ['Next.js', 'MySQL', 'Vercel']))
    seg(9, s9)
    total = now()
    vid = pg.video.path(); ctx.close(); br.close()


json.dump({'ids': seed_ids + demo_ids}, open(f'{W}/ids.json', 'w'))
print('starts', {k: round(v, 1) for k, v in starts.items()}, 'total', round(total, 1), 'demo ids', demo_ids)

# --- ผสมเสียงบรรยายเข้ากับวิดีโอ ---
cmd = [FF, '-y', '-i', vid]
for i in range(len(NARR)): cmd += ['-i', f'{W}/n{i}.mp3']
fl = ''.join(f"[{i+1}:a]adelay={int((starts[i]+0.2)*1000)}|{int((starts[i]+0.2)*1000)},volume=1.15[a{i}];" for i in range(len(NARR)))
fl += ''.join(f'[a{i}]' for i in range(len(NARR))) + f'amix=inputs={len(NARR)}:normalize=0,apad[aout]'
cmd += ['-filter_complex', fl, '-map', '0:v', '-map', '[aout]', '-t', str(total + 0.5), '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', f'{OUT}/demo.mp4']
subprocess.run(cmd, check=True, capture_output=True)
print('DONE', os.path.getsize(f'{OUT}/demo.mp4') // 1024, 'KB')
