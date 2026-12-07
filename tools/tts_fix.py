import asyncio, edge_tts, os, subprocess, imageio_ffmpeg, time
FF=imageio_ffmpeg.get_ffmpeg_exe()
W=r'C:\Users\User\AppData\Local\Temp\claude\s\634193686938\scratchpad\demo'
T={7:["ฝั่งลูกค้าจะเห็นการเปลี่ยนแปลงทันที","พร้อมแจ้งเตือนว่าอาหารพร้อมให้มารับแล้ว"],9:["ระบบสร้างด้วย Next.js และ MySQL","พร้อมใช้งานบน Vercel","ขอบคุณที่รับชมครับ"]}
async def part(t,f):
    for k in range(60):
        if os.path.exists(f) and os.path.getsize(f)>1500: return True
        try: await edge_tts.Communicate(t,'th-TH-PremwadeeNeural',rate='+4%').save(f)
        except Exception: await asyncio.sleep(8)
    return False
async def go():
    for i,parts in T.items():
        fs=[]
        for j,t in enumerate(parts):
            f=f'{W}/p{i}_{j}.mp3'; await part(t,f); fs.append(f); print('part',i,j,flush=True)
        lst=f'{W}/l{i}.txt'; open(lst,'w').write(''.join(f"file '{f.replace(chr(92),'/')}'\n" for f in fs))
        subprocess.run([FF,'-y','-f','concat','-safe','0','-i',lst,'-c','copy',f'{W}/n{i}.mp3'],capture_output=True)
        print('OK',i,os.path.getsize(f'{W}/n{i}.mp3'),flush=True)
    print('ALLDONE',flush=True)
asyncio.run(go())
