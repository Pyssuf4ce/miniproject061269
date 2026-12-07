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


import random
async def one(i,t):
    p=f'{W}/n{i}.mp3'
    for k in range(40):
        if os.path.exists(p) and os.path.getsize(p)>3000: return
        try:
            await edge_tts.Communicate(t, VOICE, rate='+4%').save(p)
        except Exception:
            await asyncio.sleep(3+random.random()*3)
async def main():
    for i,t in enumerate(NARR):
        await one(i,t); print('ok',i,os.path.getsize(f'{W}/n{i}.mp3'),flush=True)
asyncio.run(main())
