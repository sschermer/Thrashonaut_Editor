(()=>{
const $=id=>document.getElementById(id),copy=structuredClone,key=T.activeItems?'studio.v3.':'studio.v1.',on=(id,f)=>$(id).onclick=f;
const msg=(s,bad=false)=>{$('message').textContent=s;$('message').className=bad?'error':''};
const ok=()=>msg('✓ Geometrie gültig　·　Mausrad zoomt　·　Leere Fläche ziehen zum Verschieben');
function saveLocal(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{msg('Lokaler Speicher voll oder gesperrt. Bitte JSON speichern.',true)}}
function load(k){try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}}
function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function upload(fn){
 const f=$('file');f.value='';f.onchange=async()=>{if(!f.files.length)return;try{fn(JSON.parse(await f.files[0].text()))}catch(e){alert('Datei ungültig: '+e.message)}};f.click()
}
let doc=Track.initial(),tr=Track.official,idx=1,anchor=1,span=650,origin=0,undo=[],redo=[],reports=parent.bridge.reports,active=null;
const ms=()=>doc.modules,first=()=>min(idx,anchor),last=()=>max(idx,anchor),sel=()=>ms().slice(first(),last()+1);
function install(d,i,j=i){
 const compiled=Track.compile(d);
 doc=d;tr=compiled;idx=clamp(i,0,d.modules.length-1);anchor=clamp(j,0,d.modules.length-1)
}
$('version').textContent='Engine '+engineInfo.tag;on('version',parent.bridge.show);
if(parent.bridge.draft)install(parent.bridge.draft,0);else try{if(load('draft'))install(load('draft'),0)}catch{msg('Entwurf ungültig',true)}
function snapshot(){return [doc,idx,anchor]}
function commit(old){
 undo.push(old);if(undo.length>80)undo.shift();redo=[];active=null;$('stats').textContent='Strecke geändert · neue Testfahrt möglich';ok();saveLocal('draft',doc);focusSelection();render()
}
function change(fn){
 const old=snapshot(),d=copy(doc);
 try{const pos=fn(d.modules,d)||[idx,anchor];d.finish=d.modules.reduce((n,m)=>n+m.length,0);d.revision++;install(d,...pos);commit(old)}
 catch(e){install(...old);render();msg(e.message+' · Änderung verworfen',true)}
}
function replace(d){const old=snapshot();install(d,0);origin=0;commit(old)}
function travel(a,b){if(!a.length)return;b.push(snapshot());install(...a.pop());active=null;saveLocal('draft',doc);focusSelection();render();ok();$('stats').textContent='Stand gewechselt'}
on('undo',()=>travel(undo,redo));on('redo',()=>travel(redo,undo));
on('new',()=>{if(confirm('Schrottplatz im Original laden?'))replace(Track.initial())});
on('save',()=>download('Schrottplatz-R'+doc.revision,{...doc,engine:engineInfo}));
on('open',()=>upload(d=>replace(d.world||d)));
on('backup',()=>{msg('Zwischenstand gesichert');saveLocal('backup',doc)});
on('restore',()=>{const d=load('backup');if(d)replace(d);else msg('Kein Zwischenstand vorhanden',true)});
const forms={Ebene:0,Hügel:5,Senke:-5,Rampe:6,Sprung:5,Krater:-6,Klippe:7,Hang:0};
function shape(m,type){Object.assign(m,{type,height:forms[type],rise:type==='Hang'?6:0,peak:type==='Rampe'?.7:.5});return m}
if(Track.events.includes('Brücke')){
 const groups={
  'Schwungrampe':[[150,-8,'Funde'],[100,5,'Sprungplatte']],
  'Entscheidungssenke':[[150,-10,'Funde'],[150,9,'Brücke']],
  'Waschbrett':Array.from({length:5},()=>[40,0,'Funde',2]),
  'Landebahn':[[150,-5,'Förderband']],
  'Schrotttunnel':[[50,0,'Ruhe'],[100,0,'Tunnel'],[50,0,'Öl']],
  'Präzisionspassage':[[100,0,'Aufwind'],[100,2,'Kranhaken'],[150,-2,'Brücke']]
 };
 const host=$('groups');host.innerHTML='<h3>Modulgruppen</h3>';
 const make=([length,rise,event,height=0])=>({...Track.initial().modules[0],length,rise,event,height,type:height?'Hügel':rise?'Hang':'Ebene',decor:'Keins'});
 function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;host.append(b)}
 for(const [name,rows] of Object.entries(groups))button(name,()=>change(a=>{
  const i=last()+1;a.splice(i,0,...rows.map(make));return [i,i+rows.length-1]
 }));
 button('Teststrecke · 1 km',()=>{
  if(!confirm('1 km Versuchsstrecke laden? Rückgängig mit Strg + Z.'))return;
  const d=Track.initial();d.modules=['Ruhe','Sprungplatte','Öl','Brücke','Schlamm','Förderband','Aufwind','Tunnel','Magnetkran','Kranhaken'].map((e,i)=>make([100,[0,-3,3,0,0,-4,4,0,0,0][i],e,i===2?3:0]));
  d.revision=1;d.finish=d.portal=1000;replace(d)
 })
}
function add(type,i){change(a=>{a.splice(i,0,shape(Track.initial().modules[0],type));return [i]})}
for(const type of Track.shapes){
 const b=document.createElement('button'),d=Track.initial();d.modules=[shape(d.modules[0],type)];d.portal=d.finish=100;
 const curve=Track.compile(d),pts=Array.from({length:61},(_,i)=>i+','+(18-curve.h(i*100/60)*2.1)).join(' ');
 b.innerHTML='<svg viewBox="0 0 60 36"><polygon points="0,36 '+pts+' 60,36" fill="#26494d"/><polyline points="'+pts+'" fill="none" stroke="#62e6c1" stroke-width="2"/></svg>'+type;
 b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',type);b.onclick=()=>add(type,last()+1);$('palette').append(b)
}
function move(to){const n=sel().length;change(a=>{const group=a.splice(first(),n);to=clamp(to,0,a.length);a.splice(to,0,...group);return [to+n-1,to]})}
on('left',()=>move(first()-1));on('right',()=>move(first()+1));
on('copy',()=>change(a=>{const i=last()+1;a.splice(i,0,...copy(sel()));return [i+sel().length-1,i]}));
on('delete',()=>change(a=>{a.splice(first(),sel().length);return [first()]}));
on('mirror',()=>change(a=>{const g=a.splice(first(),sel().length).reverse();for(const m of g){m.peak=+((1-m.peak).toFixed(6));m.rise*=-1}a.splice(first(),0,...g)}));
function field(parent,name,v,fn,opts,lo,hi,step='any'){
 const l=document.createElement('label'),el=document.createElement(opts?'select':'input');l.className='row';l.textContent=name;
 if(opts)for(const o of opts)el.add(Array.isArray(o)?new Option(o[1],o[0]):new Option(o,o));
 else{el.type='text';el.inputMode='decimal';el.title=lo+' bis '+hi}
 el.value=v;el.onchange=()=>{
 const raw=el.value.trim().replace(',','.'),value=typeof v==='number'?Number(raw):el.value;
 if(!raw||(typeof v==='number'&&(!Number.isFinite(value)||value<lo||value>hi||(step===1&&!Number.isInteger(value))))){el.value=v;el.setCustomValidity('Zulässig: '+lo+' bis '+hi);el.reportValidity();return}
 el.setCustomValidity('');fn(value)
 };el.oninput=()=>el.setCustomValidity('');el.onkeydown=e=>{if(e.key==='Enter')el.blur()};l.append(el);parent.append(l);return el
}
const props=[['type','Form',Track.shapes],['length','Länge · m',null,20,500,1],['height','Wölbung · m',null,-50,50],['rise','Anstieg · m',null,-50,50],['peak','Scheitel · %',null,15,85],['surface','Belag',Object.keys(Track.surfaces)],['decor','Dekoration',Track.decor],['event','Ereignis',Track.events],['item','Item',T.items.map((a,i)=>[i,a[0]]).filter(([i])=>!T.activeItems||T.activeItems.includes(i))]];
function render(){
 const m=ms()[idx],f=$('fields'),w=$('world');f.replaceChildren();w.replaceChildren();
 $('title').textContent=idx===anchor?'Modul '+(idx+1)+' · '+tr.starts[idx]+' m':'Module '+(first()+1)+' – '+(last()+1);
 for(const [k,n,o,...range] of props){
  if(k==='item'&&m.event!=='Item')continue;
  const el=field(f,n,k==='peak'?+(100*m[k]).toFixed(4):m[k],v=>change(a=>{
   for(let i=first();i<=last();i++){
    if(k==='type')shape(a[i],v);else{a[i][k]=k==='peak'?v/100:v;if(k==='height'&&v&&['Hang','Ebene'].includes(a[i].type))a[i].type=v>0?'Hügel':'Senke'}
   }
  }),o,...range);el.id='prop-'+k
 }
 for(const [k,n,lo,hi] of [['gravity','Gravitation',.01,10],['air','Luftdichte',0,10],['friction','Reibung',.01,20]])field(w,n,doc.physics[k],v=>change((a,d)=>{d.physics[k]=v}),null,lo,hi).id=k;
 field(w,'Portal · m',doc.portal,v=>change((a,d)=>{d.portal=v}),null,1,doc.finish).id='portal';
 $('size').textContent=doc.finish.toLocaleString('de')+' m · '+ms().length+' Module';
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;paintTrack()
}
const plot=$('terrain'),map=$('map');
let drag=null,handles=[],X,Y,M,drop=-1;
function focusSelection(){const x=tr.markers[idx].x;if(x<origin||x>origin+span)origin=x-span/2}
function context(el){const w=el.clientWidth,h=el.clientHeight,q=devicePixelRatio;el.width=w*q;el.height=h*q;const g=el.getContext('2d');g.scale(q,q);return [g,w,h]}
function paintTrack(){
 span=clamp(span,min(60,doc.finish),doc.finish);origin=clamp(origin,0,doc.finish-span);
 const [g,w,h]=context(plot),[mini,mw,mh]=context(map),a=tr.index(origin),b=tr.index(origin+span);
 let low=Infinity,high=-Infinity,ml=Infinity,mhgt=-Infinity;
 for(let j=0;j<=w;j++){const v=tr.h(origin+span*j/w);low=min(low,v);high=max(high,v);const u=tr.h(doc.finish*j/w);ml=min(ml,u);mhgt=max(mhgt,u)}
 for(let j=a;j<=b;j++)if(tr.markers[j].deck)high=max(high,tr.markers[j].deck.top);
 const center=drag?.center??(high+low)/2,sy=drag?.sy??min(9,(h-145)/max(12,high-low), (h-100)/max(10,($('overlay').checked?active?.maxAlt||0:0)*2));
 X=x=>14+(x-origin)*(w-28)/span;Y=y=>h*.54-(y-center)*sy;M=x=>origin+(x-14)*span/(w-28);
 handles=[];g.font='12px Segoe UI, sans-serif';
 function stroke(ctx,col,width,points){ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()}
 for(let j=a;j<=b;j++){
  const m=ms()[j],x=X(tr.starts[j]),width=X(m.length)-X(0),chosen=j>=first()&&j<=last();
  g.fillStyle=chosen?'#ffca641a':j%2?'#20324a55':'#17243555';g.fillRect(x,0,width,h);
  stroke(g,'#344358',1,[[x,0],[x,h]]);
  const deck=tr.markers[j].deck;
  if(deck){
   const roof=Y(deck.top),l=X(deck.left),r=X(deck.right);
   if(m.event==='Tunnel'){g.fillStyle='#06142588';g.fillRect(l,roof,r-l,Y(tr.h(tr.markers[j].x))-roof)}
   stroke(g,'#68dcc1',4,[[l,Y(tr.h(deck.left))],[l,roof],[r,roof],[r,Y(tr.h(deck.right))]])
  }
  if(width>42){g.fillStyle=chosen?'#ffca64':'#b2c7dc';g.fillText((j+1)+' · '+m.type,x+6,21,width-10);if(width>70)g.fillText(m.event,x+6,40,width-10)}
 }
 const step=[5,10,20,50,100,200,500,1000,2000,5000,10000].find(v=>v*w/span>59)||10000;
 g.fillStyle='#92abc3';for(let x=ceil(origin/step)*step;x<origin+span;x+=step)g.fillText(x+' m',X(x)+3,h-9);
 for(let y=ceil((center-h*.46/sy)/5)*5;y<center+h*.5/sy;y+=5*max(1,ceil(23/(sy*5)))){stroke(g,'#ffffff0d',1,[[0,Y(y)],[w,Y(y)]]);if(Y(y)>55&&Y(y)<h-32)g.fillText(y+' m',4,Y(y)-4)}
 const points=Array.from({length:w-27},(_,j)=>[j+14,Y(tr.h(origin+span*j/(w-28)))]);
 stroke(g,'#60e2c0',3,points);g.lineTo(w-14,h-27);g.lineTo(14,h-27);g.fillStyle='#4fe7bf15';g.fill();
 if(active&&$('overlay').checked)for(const run of active.runs.slice(0,20))stroke(g,'#9cbcff80',1.5,run.trace.map(([x,y])=>[X(x),Y(y)]));
 for(const [x,col,label] of [[doc.portal,'#c8a7ff','Portal'],[setup.custom?setup.x:0,'#e1efff','Start']]){
  stroke(g,col,1,[[X(x),47],[X(x),h-26]]);g.fillStyle=col;g.fillText(label,X(x)+4,60)
 }
 const x=tr.starts[idx],m=ms()[idx];
 for(const [k,u] of [0,m.peak,1].entries()){
  const pos=x+u*m.length,px=X(pos),py=Y(tr.h(pos));handles.push({k,px,py,center,sy,pos});
  g.beginPath();g.arc(px,py,6,0,2*PI);g.fillStyle='#ffca64';g.fill();g.strokeStyle='#161c27';g.lineWidth=2;g.stroke()
 }
 if(drop>=0){const px=X(tr.starts[drop]??doc.finish);stroke(g,'#ffca64',4,[[px,0],[px,h]])}
 stroke(mini,'#62d1b3',1.6,Array.from({length:mw},(_,j)=>[j,mh-6-(tr.h(doc.finish*j/mw)-ml)*(mh-12)/max(1,mhgt-ml)]));
 mini.fillStyle='#ffca6433';mini.strokeStyle='#ffca64';mini.fillRect(origin*mw/doc.finish,0,span*mw/doc.finish,mh);mini.strokeRect(origin*mw/doc.finish,1,span*mw/doc.finish,mh-2);
 for(const x of [...doc.sections,doc.portal]){mini.fillStyle=x===doc.portal?'#c8a7ff':'#8fa6c3';mini.fillRect(x*mw/doc.finish,0,2,9)}
}
function zoomAt(f,x=origin+span/2){const p=(x-origin)/span;span=clamp(span*f,60,doc.finish);origin=x-p*span;paintTrack()}
on('in',()=>zoomAt(.67));on('out',()=>zoomAt(1.5));on('fit',()=>zoomAt(1000));
plot.onwheel=e=>{e.preventDefault();zoomAt(e.deltaY>0?1.18:.85,M(e.offsetX))};
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);origin=e.offsetX/map.clientWidth*doc.finish-span/2;paintTrack()};
map.onpointermove=e=>{if(e.buttons)map.onpointerdown(e)};
const insertAt=x=>{const i=tr.index(x);return i+Number(x>tr.markers[i].x)};
plot.ondragover=e=>{e.preventDefault();drop=insertAt(M(e.offsetX));paintTrack()};
plot.ondragleave=()=>{drop=-1;paintTrack()};
plot.ondrop=e=>{e.preventDefault();const type=e.dataTransfer.getData('text/plain');drop=-1;if(Track.shapes.includes(type))add(type,insertAt(M(e.offsetX)))};
const hit=e=>handles.find(p=>Math.hypot(p.px-e.offsetX,p.py-e.offsetY)<11);
plot.onpointerdown=e=>{
 if(e.button!==0)return;plot.setPointerCapture(e.pointerId);
 const point=hit(e),i=tr.index(M(e.offsetX));
 drag={x:e.offsetX,y:e.offsetY,old:snapshot(),origin,i,mode:point?'point':e.offsetY<46?'move':'pan',...point};
 if(point)anchor=idx
};
plot.onpointermove=e=>{
 if(!drag){plot.style.cursor=hit(e)?'move':e.offsetY<46?'grab':'crosshair';return}
 const d=drag,dx=e.offsetX-d.x,dy=e.offsetY-d.y;
 if(!d.moved&&Math.hypot(dx,dy)<3)return;d.moved=true;
 if(d.mode==='pan'){origin=d.origin-dx*span/(plot.clientWidth-28);paintTrack();return}
 if(d.mode==='move'){drop=insertAt(M(e.offsetX));paintTrack();return}
 const next=copy(d.old[0]),a=next.modules,m=a[idx],grid=+$('grid').value;
 const snap=(v,res=.01)=>+(round(v/(grid||res))*(grid||res)).toFixed(4);
 const delta=snap(dx*span/(plot.clientWidth-28),1),up=snap(-dy/d.sy);
 if(d.k===1){
  const u=m.peak;m.peak=clamp(+(u+snap(dx*span/(plot.clientWidth-28))/m.length).toFixed(5),.15,.85);
  const smooth=v=>v*v*(3-2*v);
  m.height=clamp(+(m.height+up+m.rise*(smooth(u)-smooth(m.peak))).toFixed(3),-50,50);
  if(['Ebene','Hang'].includes(m.type)&&m.height)m.type=m.height>0?'Hügel':'Senke'
 }else{
  const j=idx+(d.k===2?1:0),prev=a[j-1],after=a[j];
  if(!prev){msg('Der Streckenbeginn ist fest bei 0 m.');return}
  prev.length+=delta;prev.rise=+(prev.rise+up).toFixed(3);
  if(after){after.rise=+(after.rise-up).toFixed(3);if(e.shiftKey)after.length-=delta}
  else if(e.shiftKey)prev.length-=delta;
  next.finish+=prev.length-d.old[0].modules[j-1].length-(after&&e.shiftKey?delta:0)
 }
 next.revision++;
 try{install(next,idx);d.changed=true;render();msg('Länge '+m.length+' m · Wölbung '+m.height+' m · Anstieg '+m.rise+' m')}
 catch(err){msg(err.message+' · letzte gültige Position bleibt erhalten',true)}
};
plot.onpointerup=e=>{
 const d=drag;drag=null;if(!d)return;
 if(d.changed)return commit(d.old);
 if(!d.moved){idx=d.mode==='point'?d.old[1]:d.i;if(!e.shiftKey)anchor=idx;render();ok()}
 else if(d.mode==='move'){
  const dest=drop;drop=-1;if(d.i<first()||d.i>last())idx=anchor=d.i;
  if(dest<first()||dest>last()+1)move(dest>last()?dest-sel().length:dest);else render()
 }else paintTrack()
};
function cancel(){if(drag){install(...drag.old);drag=null;drop=-1;render()}}
plot.onpointercancel=cancel;
function modal(title){$('heading').textContent=title;$('content').replaceChildren();if(!$('modal').open)$('modal').showModal();return $('content')}
on('close',()=>$('modal').close());
on('help',()=>{modal('Kurzanleitung').innerHTML=`
<h3>Strecke</h3><p>Bausteine aus der Palette ziehen. Zum Umordnen den Namen oben im Diagramm ziehen. Klick wählt aus, Umschalt + Klick erweitert die Auswahl. Änderungen rechts gelten für alle ausgewählten Module. Ziehe die Fläche zum Verschieben oder die Übersicht unten zur Navigation.</p>
<h3>Gelbe Punkte</h3><p>Mitte für Wölbung und Scheitel. Endpunkte für Höhe und Länge. Nachfolger rücken mit. Umschalt hält die Gesamtlänge durch Ausgleich beim Nachbarn konstant. Der Ursprung ist fest. Das Raster rundet die Bewegung in Metern. Die Spielkurven verbinden die Bausteine automatisch.</p>
<h3>Test</h3><p>F5 startet. Leertaste halten und loslassen, Pfeiltasten für die Pedale, 1 bis 4 für Items. P pausiert, R wiederholt, Esc kehrt zurück. „Start hier“ setzt einen freien Start am gewählten Modul. Unter Ausrüstung zurück zum Katapult wechseln.</p>
<h3>Dateien</h3><p>Strg + S speichert die Strecke mit der aktiven Spielversion. Strg + O öffnet eine Strecke. Strg + Z / Y für Rückgängig und Wiederholen. Lokale Entwürfe sind browserabhängig. JSON separat sichern.</p>
<h3>Auswertung</h3><p>Die Automatik nutzt eine einfache Flugregelung. Sie ist kein Maß für menschliches Können. Gleiche Startwerte und Seeds für Vergleiche verwenden. Maximal 600 Sekunden je Lauf. Die letzten 20 Serien bleiben während der Sitzung verfügbar.</p>`});
window.studio={$,on,msg,modal,field,download,upload,saveLocal,load,paintTrack,get doc(){return doc},get tr(){return tr},get idx(){return idx},reports,set active(v){active=v},get active(){return active},init(){render();ok();new ResizeObserver(paintTrack).observe(plot)},cancel};
document.addEventListener('keydown',e=>{
 if(window.testing||$('modal').open)return;
 if(e.key==='Escape')cancel();
 const k=e.key.toLowerCase(),input=e.target.matches('input,select');
 if(input&&!(e.ctrlKey&&['s','o'].includes(k))&&k!=='f5')return;
 const id=e.ctrlKey?({s:'save',o:'open',y:'redo',z:e.shiftKey?'redo':'undo',d:'copy'})[k]:({f5:'play',delete:'delete',arrowleft:'left',arrowright:'right'})[k];
 if(id){e.preventDefault();if(input)e.target.blur();$(id).click()}
});
})();
