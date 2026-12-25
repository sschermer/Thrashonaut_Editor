from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 p=b.new_page(viewport={'width':1366,'height':768})
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print(e.stack)))
 p.goto(Path('Trashonaut-Studio.html').resolve().as_uri())
 p.set_default_timeout(10000)
 p.wait_for_timeout(300)
 print(p.locator('#size').inner_text())
 assert p.evaluate('studio.doc.finish')==8000
 p.click('#config');p.click('#close')
 box=p.locator('#terrain').bounding_box()
 print('terrain',box)
 def drag(x,y,dx,dy):
  p.mouse.move(box['x']+1+x,box['y']+1+y)
  p.mouse.down();p.mouse.move(box['x']+1+x+dx,box['y']+1+y+dy,steps=6);p.mouse.up()
 def handle(k):
  return p.evaluate("""k=>{const el=document.querySelector('#terrain'),c=el.getContext('2d'),w=el.width,h=el.height;
   const data=c.getImageData(0,0,w,h).data,pts=[];
   for(let y=60;y<h-14;y++)for(let x=0;x<w;x++){
   const j=4*(y*w+x);if(data[j]===255&&data[j+1]===202&&data[j+2]===100)pts.push([x,y])}
   const groups=[];for(let pt of pts.sort((a,b)=>a[0]-b[0])){
    if(!groups.length||pt[0]-groups.at(-1).at(-1)[0]>2)groups.push([]);groups.at(-1).push(pt)}
   const g=groups.filter(a=>a.length>50)[k];return [0,1].map(i=>g.reduce((n,p)=>n+p[i],0)/g.length)}""",k)
 drag(*handle(1),5,-15)
 assert p.evaluate('studio.doc.modules[1].height')>2
 drag(*handle(2),22,0)
 assert p.evaluate('studio.doc.finish')>8000
 p.keyboard.down('Shift');old=p.evaluate('studio.doc.finish');drag(*handle(2),-10,0);p.keyboard.up('Shift')
 assert p.evaluate('studio.doc.finish')==old
 p.click('#copy');p.click('#right');p.click('#undo');p.click('#redo')
 p.fill('#friction','3,5');p.locator('#friction').press('Enter')
 assert p.evaluate('studio.doc.physics.friction')==3.5
 with p.expect_download() as dl:p.click('#save')
 path=dl.value.path()
 obj=json.loads(path.read_text(encoding='utf8'))
 p.click('#undo')
 with p.expect_file_chooser() as fc:p.click('#open')
 fc.value.set_files({'name':'test.json','mimeType':'application/json','buffer':path.read_bytes()})
 p.wait_for_function('studio.doc.physics.friction===3.5')
 assert p.evaluate('studio.doc')==obj
 print('Geometry, drag, fixed length, history, Android JSON OK')
 p.click('[data-p="1"]');p.select_option('#count','100');p.click('#sim')
 p.wait_for_function('studio.reports.length===1',timeout=90000)
 assert p.evaluate('studio.reports[0].runs.length')==100
 print(p.inner_text('#stats'))
 p.click('#reports');p.click('#close')
 p.keyboard.press('F5');p.keyboard.down('Space');p.wait_for_timeout(450);p.keyboard.up('Space');p.wait_for_timeout(300)
 print(p.evaluate('[state,r?.x,r?.g]'))
 assert p.evaluate("state==='play'&&r.x>0&&r.g.every((v,i)=>v===T.cap(i))")
 p.keyboard.press('ArrowRight');p.keyboard.press('1');p.keyboard.press('r')
 assert p.evaluate("state==='launch'")
 p.keyboard.press('Escape')
 p.click('#right');p.click('#jump');p.click('#play')
 assert p.evaluate("state==='play'&&r.lab!=null&&r.x>=setup.x")
 p.keyboard.press('Escape')
 assert p.evaluate('!window.testing&&studio.reports.length===2')
 changed=p.evaluate('studio.doc')
 assert changed['revision']==obj['revision']+1
 assert changed['modules'][0]==obj['modules'][1] and changed['modules'][1]==obj['modules'][0]
 p.reload();assert p.evaluate('studio.doc')==changed
 assert p.evaluate('setup.custom===1&&setup.x>0&&setup.gear.every((v,i)=>v===T.cap(i))')
 p.locator('#palette button').nth(3).drag_to(p.locator('#terrain'),target_position={'x':120,'y':100})
 assert p.evaluate('studio.doc.modules.length')==len(changed['modules'])+1
 p.click('#undo');assert p.evaluate('studio.doc')==changed
 p.click('#play');p.keyboard.press('Escape')
 assert not errors,errors
 print('Windows manual flight, restart, free start and restore OK')
