from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 p=b.new_page(viewport={'width':1366,'height':768})
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print(e.stack)))
 page=p
 p.goto(Path('Trashonaut-Studio.html').resolve().as_uri())
 p.set_default_timeout(10000)
 def editor():
  page.wait_for_selector('iframe:visible')
  return page.frames[1]
 p=editor()
 print(p.locator('#size').inner_text())
 assert p.evaluate('studio.doc.finish')==9100
 assert p.evaluate('studio.doc.physics.friction')==5
 p.click('#config');p.click('#close')
 box=p.locator('#terrain').bounding_box()
 print('terrain',box)
 def drag(x,y,dx,dy):
  page.mouse.move(box['x']+1+x,box['y']+1+y)
  page.mouse.down();page.mouse.move(box['x']+1+x+dx,box['y']+1+y+dy,steps=6);page.mouse.up()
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
 assert p.evaluate('studio.doc.finish')>9100
 page.keyboard.down('Shift');old=p.evaluate('studio.doc.finish');drag(*handle(2),-10,0);page.keyboard.up('Shift')
 assert p.evaluate('studio.doc.finish')==old
 p.click('#copy');p.click('#right');p.click('#undo');p.click('#redo')
 p.fill('#friction','3,5');p.locator('#friction').press('Enter')
 assert p.evaluate('studio.doc.physics.friction')==3.5
 with page.expect_download() as dl:p.click('#save')
 path=dl.value.path()
 obj=json.loads(path.read_text(encoding='utf8'))
 p.click('#undo')
 with page.expect_file_chooser() as fc:p.click('#open')
 fc.value.set_files({'name':'test.json','mimeType':'application/json','buffer':path.read_bytes()})
 p.wait_for_function('studio.doc.physics.friction===3.5')
 assert obj['engine']['tag']=='v3.0.0-beta.1' and p.evaluate('studio.doc')==obj
 print('Geometry, drag, fixed length, history, Android JSON OK')
 p.click('[data-p="1"]');p.select_option('#count','100');p.click('#sim')
 p.wait_for_function('studio.reports.length===1',timeout=90000)
 assert p.evaluate('studio.reports[0].runs.length')==100
 print(p.inner_text('#stats'))
 p.click('#reports');p.click('#close')
 page.keyboard.press('F5');page.keyboard.down('Space');page.wait_for_timeout(450);page.keyboard.up('Space');page.wait_for_timeout(300)
 print(p.evaluate('[state,r?.x,r?.g]'))
 assert p.evaluate("state==='play'&&r.x>0&&r.g.every((v,i)=>v===T.cap(i))")
 page.keyboard.press('ArrowRight');page.keyboard.press('1');page.keyboard.press('r')
 assert p.evaluate("state==='launch'")
 page.keyboard.press('Escape')
 p.click('#right');p.click('#jump');p.click('#play')
 assert p.evaluate("state==='play'&&r.lab!=null&&r.x>=setup.x")
 page.keyboard.press('Escape')
 assert p.evaluate('!window.testing&&studio.reports.length===2')
 changed=p.evaluate('studio.doc')
 assert changed['revision']==obj['revision']+1
 assert changed['modules'][0]==obj['modules'][1] and changed['modules'][1]==obj['modules'][0]
 page.reload();p=editor();assert p.evaluate('studio.doc')==changed
 assert p.evaluate('setup.custom===1&&setup.x>0&&setup.gear.every((v,i)=>v===T.cap(i))')
 p.locator('#palette button').nth(3).drag_to(p.locator('#terrain'),target_position={'x':120,'y':100})
 assert p.evaluate('studio.doc.modules.length')==len(changed['modules'])+1
 p.click('#undo');assert p.evaluate('studio.doc')==changed
 p.click('#play');page.keyboard.press('Escape')
 p.check('#noItems');p.check('#pair');p.select_option('#count','100');p.click('#sim')
 p.wait_for_function('studio.reports.length===3',timeout=90000)
 assert p.evaluate('studio.reports[0].runs.map(r=>r.seed).every((s,i)=>s===studio.reports[1].runs[i].seed)&&studio.reports[1].world.physics.friction===4&&studio.doc.physics.friction===3.5')
 print(p.inner_text('#stats'))
 p.click('#play');assert p.evaluate('r.slots.every(i=>i==null)&&r.marker===studio.tr.markers.length');page.keyboard.press('Escape')
 p.uncheck('#pair');p.check('#allStyles');p.select_option('#count','1')
 p.click('#sim');p.wait_for_function('new Set(studio.reports.slice(0,5).map(b=>b.strategy)).size===5 && studio.reports.slice(0,5).every(b=>b.auto)')
 p.click('#play');page.keyboard.down('s');page.wait_for_timeout(150);assert p.evaluate('r.thrust&&r.engineLeft<T.drives[r.drive][3]');page.keyboard.up('s');page.keyboard.press('Escape')
 p.locator('#groups button').first.click();assert p.evaluate('studio.doc.finish')==changed['finish']+250;p.click('#undo')
 page.once('dialog',lambda dialog:dialog.accept())
 p.locator('#groups button').last.click();assert p.evaluate('studio.doc.finish')==1000;p.click('#undo')
 print('Fuel, groups, 1km course and five strategies OK')
 modern=changed
 for tag in ['v2.5.3','v2.5.4','v3.0.0-beta.1','v2.5.4']:
  p.click('#version');page.select_option('#choice',tag);page.click('#activate')
  page.wait_for_selector('#versions',state='hidden')
  p=editor()
  if tag=='v2.5.3':
   p.check('#noItems');p.click('#copy');changed=p.evaluate('studio.doc')
  assert p.evaluate('engineInfo.tag')==tag and p.evaluate('studio.doc')==(modern if tag.startswith('v3') else changed)
  assert p.evaluate('setup.noItems&&studio.reports.length>=3')
  p.click('#play');page.keyboard.press('Escape')
 print('Offline engine switch, paired simulation, profile and draft OK')
 import subprocess, hashlib
 sha='1ce3fe19bcfd44f4384dfdcc29b821ac38884514'
 files={}
 for n in 'track engine art sound launch game'.split():
  key='assets/'+n+'.js'
  files[key]=subprocess.check_output(['git','-C','android','show',sha+':'+key])
 def reply(route):
  url=route.request.url
  if '/releases?' in url: route.fulfill(json=[dict(tag_name='v2.5.2',published_at='2026-12-24',prerelease=True)])
  elif '/commits/' in url:route.fulfill(json=dict(sha=sha))
  elif '/git/trees/' in url:route.fulfill(json=dict(tree=[dict(path=k,size=len(v),sha=hashlib.sha1(b'blob '+str(len(v)).encode()+bytes([0])+v).hexdigest()) for k,v in files.items()]))
  else:route.fulfill(body=files[url.split(sha+'/')[1]])
 page.route('https://api.github.com/**',reply)
 page.route('https://raw.githubusercontent.com/**',reply)
 p.click('#version');page.click('#check')
 page.wait_for_function("document.querySelector('#choice').options.length>3")
 page.select_option('#choice','v2.5.2');page.click('#activate')
 page.wait_for_function("!document.querySelector('#activate').disabled")
 print(page.inner_text('#status') if page.is_visible('#versions') else 'Switch OK')
 assert editor().evaluate('engineInfo.tag')=='v2.5.2'
 page.context.set_offline(True)
 page.reload();p=editor()
 assert p.evaluate('engineInfo.tag')=='v2.5.2' and p.evaluate('studio.doc')==changed
 print('Mock GitHub with real 2.5.2 source and offline cache OK')
 assert not errors,errors
 print('Windows manual flight, restart, free start and restore OK')
