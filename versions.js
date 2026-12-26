(()=>{
 const [built,template,editor,drive]=studioData, $=id=>document.getElementById(id);
 const api='https://api.github.com/repos/sschermer/Trashonaut',names=Object.keys(built[0].files);
 const packs=new Map(built.map(x=>[x.tag,x])), box=$('versions'),list=$('choice');
 const sessions=new Map(),reports=[],say=s=>$('status').textContent=s;
 let live,frame,busy=false;
 function pref(k,v){try{if(v!==undefined)localStorage.setItem('studio.'+k,v);return localStorage.getItem('studio.'+k)}catch{return null}}
 function cache(pack){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open('trashonaut-engines',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('packs',{keyPath:'tag'});
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('packs',pack?'readwrite':'readonly'),store=tx.objectStore('packs');
    const req=pack?store.put(pack):store.getAll();
    tx.oncomplete=()=>{db.close();resolve(req.result)};
    tx.onabort=()=>{db.close();reject(tx.error)}
   }
  })
 }
 async function hash(text,algo='SHA-256'){
  const bytes=new TextEncoder().encode(text);
  return Array.from(new Uint8Array(await crypto.subtle.digest(algo,bytes)),b=>b.toString(16).padStart(2,'0')).join('')
 }
 const digest=p=>hash(JSON.stringify([p.tag,p.sha,...names.map(n=>p.files[n])]));
 async function get(url,raw=false){
  const res=await fetch(url,{signal:AbortSignal.timeout(15000),credentials:'omit',redirect:'error'});
  if(!res.ok)throw Error('GitHub HTTP '+res.status);
  return raw?res.text():res.json()
 }
 async function acquire(tag){
  if(packs.has(tag))return packs.get(tag);
  const {sha}=await get(api+'/commits/'+encodeURIComponent(tag));
  if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Ungültiger Commit');
  const {tree}=await get(api+'/git/trees/'+sha+'?recursive=1'),files={};
  await Promise.all(names.map(async n=>{
   const path='assets/'+n+'.js',entry=tree.find(e=>e.path===path);
   if(!entry||entry.size>2000000)throw Error('Inkompatibles Spielpaket · '+path);
   const code=await get('https://raw.githubusercontent.com/sschermer/Trashonaut/'+sha+'/'+path,true);
   if(await hash('blob '+entry.size+'\0'+code,'SHA-1')!==entry.sha)throw Error('Prüfsumme falsch · '+path);
   files[n]=code
  }));
  const pack={tag,sha,files};pack.digest=await digest(pack);return pack
 }
 function lock(v){busy=v;for(const id of ['activate','check','choice','close'])$(id).disabled=v}
 box.oncancel=e=>{if(busy)e.preventDefault()};
 function options(){
  list.replaceChildren();
  for(const [tag,p] of packs)list.add(new Option(tag+' · '+(built.includes(p)?'integriert':'offline'),tag));
  if(live)list.value=live.tag
 }
 async function check(auto=false){
  lock(true);say('Suche auf GitHub …');
  try{
   const releases=(await get(api+'/releases?per_page=100')).filter(r=>!r.draft&&/^v?\d+\.\d+\.\d+[-.\w]*$/.test(r.tag_name)).sort((a,b)=>b.published_at.localeCompare(a.published_at));
   options();
   for(const pre of [false,true]){
    const r=releases.find(r=>r.prerelease===pre);
    if(r)list.add(new Option((pre?'Neuestes Prerelease':'Neuestes Release')+' · '+r.tag_name,r.tag_name))
   }
   for(const r of releases)if(!packs.has(r.tag_name))list.add(new Option(r.tag_name+(r.prerelease?' · Prerelease':' · Release'),r.tag_name));
   say(releases.length+' Veröffentlichungen gefunden. Beim Wechsel wird die Kompatibilität geprüft.');
   if(auto&&releases.length&&!packs.has(releases[0].tag_name))frame.contentWindow.studio.msg('Neue Spielversion verfügbar · '+releases[0].tag_name)
  }catch(e){say('Onlineprüfung fehlgeschlagen. Offline-Versionen bleiben verfügbar. '+e.message)}
  finally{lock(false)}
 }
 function mount(pack){
  const {files,tag,sha}=pack;
  if(!files.game.includes('function frame(now){')||!files.game.includes('function back(){'))throw Error('Spielschleife inkompatibel');
  const game=files.game.replace('function frame(now){','function frame(now){if(!window.testing){prior=now;requestAnimationFrame(frame);return}')
   .replace('function back(){',"function back(){if(window.testing&&state==='launch'){window.exitStudioTest();return true}");
  const scripts=[...names.slice(0,-1).map(n=>files[n]),game,editor,drive];
  if(scripts.some(s=>/<\/script/i.test(s)))throw Error('Nicht unterstütztes Skriptformat');
  const old=frame?.contentWindow;
  const family=t=>/^v?2[.]/.test(t)?2:3;
  if(old)sessions.set(family(live.tag),{draft:structuredClone(old.studio.doc),profile:structuredClone(old.setup)});
  window.bridge={reports,engine:{tag,sha},...sessions.get(family(tag)),
   show(){box.showModal()}};
  return new Promise((resolve,reject)=>{
   const next=document.createElement('iframe');next.style.visibility='hidden';
   next.onload=()=>{
    const w=next.contentWindow;
    if(!w.readyForStudio||w.bootError){
     next.remove();reject(Error('Version mit Editor, Strecke oder Profil inkompatibel'));return
    }
    frame?.remove();frame=next;live=pack;next.style.visibility='visible';
    $('current').textContent='Aktiv · '+tag+' · '+sha.slice(0,10);
    resolve()
   };
   next.srcdoc=template.replace('<!--JS-->',()=>['window.onerror=()=>{window.bootError=true};window.engineInfo=parent.bridge.engine;',...scripts].map(s=>'<script>'+s+'<\/script>').join(''));
   document.body.append(next)
  })
 }
 $('check').onclick=()=>check();$('close').onclick=()=>box.close();
 box.onclose=()=>frame?.focus();
 $('automatic').checked=pref('auto')==='1';
 $('automatic').onchange=e=>pref('auto',e.target.checked?'1':'0');
 $('activate').onclick=async()=>{
  if(list.value===live?.tag)return box.close();
  lock(true);say('Lade und prüfe Spielversion …');
  try{
   const pack=await acquire(list.value);
   await mount(pack);packs.set(pack.tag,pack);
   let saved=true;
   if(!built.includes(pack))try{await cache(pack)}catch{saved=false}
   if(saved)pref('active',pack.tag);
   options();say(saved?'Version geladen.':'Nur für diese Sitzung verfügbar.');
   box.close();frame.contentWindow.studio.msg($('status').textContent)
  }catch(e){say(e.message+' · Bisherige Version bleibt aktiv.')}
  finally{lock(false)}
 };
 (async()=>{
  try{for(const p of await cache())if(!packs.has(p.tag)&&p.digest===await digest(p))packs.set(p.tag,p)}catch{}
  const initial=packs.get(pref('active'))||built[0];
  try{await mount(initial)}catch(e){say(e.message);await mount(built[0])}
  options();frame.focus();if($('automatic').checked)check(true)
 })().catch(e=>{say(e.message);box.showModal()})
})();
