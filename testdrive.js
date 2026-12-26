const setup={noItems:false,gear:T.parts.map(()=>0),special:T.fresh().special,items:[-1,-1,-1],seed:123,custom:0,x:0,height:0,vx:45,vy:16,angle:20,power:100};
(()=>{
 const S=window.studio,{$,on,msg,modal,field,download,upload,load,saveLocal,reports}=S;
 const clone=structuredClone,range=n=>Array.from({length:n+1},(_,i)=>i);
 function summary(){
  $('summary').textContent=(setup.custom?'Ab '+setup.x+' m':'Katapult')+' · '+setup.gear.reduce((a,b)=>a+b,0)+' Stufen · Seed '+setup.seed;
  $('noItems').checked=setup.noItems;if(window.readyForStudio)saveLocal('setup',setup);S.paintTrack()
 }
 function apply(data){
  const v=data.setup||data,a=v.special||T.fresh().special;
  if(!Array.isArray(v.gear)||v.gear.length!==T.parts.length||!T.parts.every((_,i)=>range(T.cap(i)).includes(v.gear[i]))||
   !Array.isArray(a.slots)||a.slots.length!==3||!a.slots.every((i,j)=>i===-1||(Number.isInteger(i)&&T.tech[i]&&(j===2||T.tech[i].slot===j)&&a.slots.indexOf(i)===j))||
   !T.tech.every((m,i)=>range(m.prices.length).includes(a.levels[i])&&range(m.prices.length).includes(a.owned[i])&&a.levels[i]<=a.owned[i]))throw Error('Ausrüstung nicht kompatibel');
  const next=clone(setup);next.noItems=v.noItems===true;next.gear=v.gear.slice();next.special=clone(a);
  for(const [k,,lo,hi] of startFields)if(k in v){if(!Number.isFinite(v[k])||v[k]<lo||v[k]>hi)throw Error(k);next[k]=v[k]}
  if([0,1].includes(v.custom))next.custom=v.custom;
  if(Array.isArray(v.items)&&v.items.length===3&&v.items.every(i=>i===-1||T.manual(i)))next.items=v.items.slice();
  if(!next.gear[T.WING])next.gear[T.DRIVE]=0;
  Object.assign(setup,next);summary()
 }
 const startFields=[['seed','Zufallswert',0,2147483647],['power','Automatik · %',1,100],['x','Position · m',0,40000],['height','Höhe · m',0,500],['vx','Horizontal · m/s',-80,220],['vy','Vertikal · m/s',-100,150],['angle','Neigung · °',-180,180]];
 for(const b of document.querySelectorAll('[data-p]'))b.onclick=()=>{
  const f=+b.dataset.p,levels=T.tech.map(m=>ceil(m.prices.length*f));
  setup.gear=T.parts.map((_,i)=>ceil(T.cap(i)*f));setup.special={owned:levels.slice(),levels,slots:f?[1,3,2]:[-1,-1,-1]};setup.items.fill(-1);summary();msg(b.textContent+' eingestellt')
 };
 function configure(){
  const body=modal('Ausrüstung & Start'),scroll=$('modal').scrollTop;
  function group(title){const h=document.createElement('h3'),div=document.createElement('div');h.textContent=title;div.className='cols';body.append(h,div);return div}
  function btn(name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;body.append(b,' ')}
  btn('Profil speichern',()=>download('Testprofil',{setup}));btn('Profil oder Spielstand laden',()=>upload(v=>{apply(v);configure()}));
  let p=group('Startbedingungen');
  field(p,'Start',setup.custom,v=>{setup.custom=v;summary();configure()},[[0,'Katapult'],[1,'Freier Start']]);
  for(const [k,n,lo,hi] of startFields)if(k==='seed'||(k==='power'?!setup.custom:setup.custom))field(p,n,setup[k],v=>{setup[k]=v;summary()},null,lo,hi,k==='seed'?1:'any');
  p=group('Werkstatt');
  T.parts.forEach(([n],i)=>T.cap(i)&&field(p,n,setup.gear[i],v=>{
   setup.gear[i]=v;if(i===T.WING&&!v)setup.gear[T.DRIVE]=0;
   if(i===T.DRIVE&&v&&!setup.gear[T.WING])setup.gear[T.WING]=1;
   summary();if(i>=T.WING)configure()
  },range(T.cap(i)).map(v=>[v,v&&i>=T.WING?v+' · '+(i===T.WING?T.wings:T.drives)[v][0]:v])));
  const a=setup.special;p=group('Sondertechnik');
  T.sockets.forEach((name,j)=>{
   const i=a.slots[j];field(p,name,i,v=>{if(v===-1)a.slots[j]=-1;else{a.owned[v]=T.tech[v].prices.length;a.levels[v] ||= a.owned[v];T.equip(setup,v,j)}summary();configure()},[[-1,'Leer'],...T.tech.map((m,i)=>[i,m.name]).filter(([i])=>j===2||T.tech[i].slot===j)]);
   if(i>=0)field(p,'Stufe',a.levels[i],v=>{a.owned[i]=T.tech[i].prices.length;a.levels[i]=v;summary()},range(T.tech[i].prices.length));else p.append(document.createElement('div'))
  });
  p=group('Manuelle Startitems');setup.items.forEach((v,j)=>field(p,'Platz '+(j+1),v,i=>{setup.items[j]=i;summary()},[[-1,'Leer'],...T.items.map((a,i)=>[i,a[0]]).filter(([i])=>T.manual(i))]));
  $('modal').scrollTop=scroll
 }
 $('noItems').onchange=e=>{setup.noItems=e.target.checked;summary()};on('config',configure);on('jump',()=>{setup.custom=1;setup.x=S.tr.starts[S.idx];summary();msg('Freier Start bei '+setup.x+' m')});
 $('overlay').onchange=S.paintTrack;
 function series(auto){return {strategy:auto?$("style").value:"Manuell",schema:2,engine:engineInfo,auto,world:S.doc,setup:clone(setup),runs:[],maxAlt:0}}
 function prepare(batch,n,auto){
  const v=batch.setup,track=auto?batch.track:S.tr,car=new T.Run(v.gear,v.seed+n,auto?()=>{}:eventMsg,track,v.special);
  if(auto||v.custom)car.launch(v.custom?1:v.power/100);
  if(v.custom)Object.assign(car,{x:v.x,best:v.x,y:car.h(v.x)+v.height,vx:v.vx,vy:v.vy,a:v.angle*PI/180,top:abs(v.vx),lastZone:T.zone(v.x),marker:track.index(v.x)});
  if(v.noItems){car.marker=track.markers.length;car.funds=()=>{car.pickups.length=0};car.slots.fill(null)}else car.slots.splice(0,3,...v.items.map(i=>i<0?null:i));
  const trace=[],contacts=[],land=car.land.bind(car);let tick=0,peak=0,speed=0;
  car.land=()=>{const before=car.speed;land();contacts.push({x:car.x,errorDeg:car.error*180/PI,impact:car.impact,lossJkg:(before**2-car.speed**2)/2})};
  function record(){
   peak=max(peak,car.height);speed=max(speed,abs(car.vx)*3.6);
   if(tick++%18===0)trace.push([+car.x.toFixed(2),+car.y.toFixed(2),+(car.vx*3.6).toFixed(1),+car.age.toFixed(2)]);
   if(car.age>=600){car.ended=true;car.reason='Zeitlimit'}
  }
  function done(){
   batch.maxAlt=max(batch.maxAlt,peak);
   batch.runs.push({seed:v.seed+n,best:car.best,end:car.reason,x:car.x,peak,speed,seconds:car.age,pull:car.pull,contacts,trace});
   if(!auto){exit();publish(batch)}
  }
  car.lab={record,done};return car
 }
 function stats(b){
  const a=b.runs.map(r=>r.best),avg=round(a.reduce((x,y)=>x+y,0)/a.length),rate=x=>round(a.filter(y=>y>=x).length*100/a.length);
  a.sort((x,y)=>x-y);const median=round((a[floor(a.length/2)]+a[floor((a.length-1)/2)])/2);return {median,avg,rate,low:round(min(...a)),high:round(max(...a))}
 }
 function publish(b){
  const s=stats(b);b.statistics={avg:s.avg,median:s.median,min:s.low,max:s.high,portalPercent:s.rate(b.world.portal)};delete b.track;reports.unshift(b);if(reports.length>20)reports.pop();S.active=b;
  const {avg,low,high,rate}=stats(b);
  $('stats').textContent=b.runs.length+' × '+(b.auto?'Automatik':'Manuell')+' · Ø '+avg+' m · '+low+'–'+high+' m · Portal '+rate(b.world.portal)+' % · '+b.runs[0].end;
  msg('Test beendet · blaue Linien zeigen bis zu 20 Flugbahnen');S.paintTrack()
 }
 function valid(){if(setup.custom&&setup.x>=S.doc.finish){msg('Freier Start liegt hinter dem Ziel.',true);return false}return true}
 let batch=null;
 on('sim',()=>{
  if(batch){batch.cancel=true;return}if(!valid())return;
  const original=S.doc,first=series(true),total=+$('count').value;first.track=S.tr;
  let b=first,second=null;
  if($('pair').checked){
   if(!$('other').reportValidity()||!$('other').value)return msg('Reibung von 0,01 bis 20 eingeben',true);
   second=series(true);second.world=clone(original);second.world.physics.friction=+$('other').value;
   try{second.track=Track.compile(second.world)}catch(e){return msg(e.message,true)}
  }
  const queue=[];
  if($('allStyles').checked){
   if(second)return msg('Für alle fünf Strategien den Reibungsvergleich ausschalten.',true);
   for(const option of $('style').options){
    const run=series(true);run.track=S.tr;run.strategy=option.text;queue.push(run)
   }
   b=queue.shift()
  }
  batch=first;
  function next(){
   if(first.cancel||original!==S.doc||window.testing){batch=null;$('sim').textContent='Simulieren';return}
   const car=prepare(b,b.runs.length,true);let tick=0,z=9;
   car.spawnAhead=()=>T.spawnLead(1080,z,z);
   while(!car.ended){
    const target=min(clamp(11.5-.085*abs(car.vx),4,10),208/(car.height+3));z+=(target-z)*(target<z?.095:.041);
    const mode=b.strategy,ground=car.ground;
    const slope=car.s(car.x+car.vx*.12);
    const flow=Math.atan2(car.vy,car.vx);
    const aim=car.height<5&&car.vy<0?slope:flow+(mode==='Rollen'?-.18:.14);
    const delta=T.norm(aim-car.a);
    car.thrust=!ground&&car.vx<42;
    car.pedal('L',!ground&&delta>.03);
    if(ground){
     const ahead=car.track.at(car.x+max(5,car.vx*.45));
     const jump=mode==='Maxisprünge'?1:mode==='Minisprünge'?.17:mode==='Gleiten'?.68:
      mode==='Situativ'&&(slope>.12||ahead.event==='Schlamm'||ahead.surface==='Sand')?.47:0;
     car.pedal('R',!!jump&&car.charge<jump&&car.vx>4,!jump||car.vx<=4)
    }else car.pedal('R',delta<-.03,true);
    if(car.vx<18&&tick++%120===0){const slot=car.slots.findIndex(v=>v!=null);if(slot>=0)car.use(slot)}
    car.step();car.lab.record()
   }
   car.lab.done();
   if(b.runs.length>=total&&queue.length){publish(b);b=queue.shift();setTimeout(next,1)}
   else if(b.runs.length<total){$('sim').textContent='Abbrechen '+(second?(first===b?'A ':'B '):'')+b.runs.length+'/'+total;setTimeout(next,1)}
   else if(second&&b===first){b=second;setTimeout(next,1)}
   else{
    batch=null;$('sim').textContent='Simulieren';
    if(!second)return publish(b);
    const delta=round(second.runs.reduce((sum,r,i)=>sum+r.best-first.runs[i].best,0)/total);
    const comparison={a:original.physics.friction,b:second.world.physics.friction,deltaMeters:delta};
    first.comparison=second.comparison=comparison;
    publish(second);publish(first);
    $('stats').textContent='Je '+total+' Läufe · Reibung '+comparison.a+' → '+comparison.b+' · Ø '+first.statistics.avg+' → '+second.statistics.avg+' m · Δ '+(delta>0?'+':'')+delta+' m';
   }
  }next()
 });
 function reportView(){
  const p=modal('Berichte & Vergleich');
  if(!reports.length){p.textContent='Starte zuerst einen Testflug oder eine Simulation.';return}
  const tbl=document.createElement('table');p.append(tbl);
  function row(table,values){const line=table.insertRow();for(const v of values){const td=line.insertCell();if(v instanceof Node)td.append(v);else td.textContent=v}}
  row(tbl,['Engine','Rev.','Reibung','Items','Modus','n','Ø m','Median','Min–Max','Portal','Details']);
  const data=document.createElement('div');p.append(data);
  function details(b){
   const {rate}=stats(b),stops={},hits=b.runs.flatMap(v=>v.contacts);
   for(const v of b.runs){const k=floor(v.x/100)*100;stops[k]=(stops[k]||0)+1}
   const top=Object.entries(stops).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([x,n])=>x+'–'+(+x+100)+' m ('+n+')').join(', ');
   data.replaceChildren();const info=document.createElement('p');
   const mean=k=>hits.length?(hits.reduce((s,v)=>s+abs(v[k]),0)/hits.length).toFixed(1):'–';
   info.textContent=b.engine.tag+' · '+b.engine.sha.slice(0,10)+' · Seed '+b.setup.seed+' · '+b.world.milestones.map(x=>x+' m: '+rate(x)+' %').join(' · ')+' · Häufigste Endbereiche: '+top+' · '+hits.length+' Kontakte · Ø Winkelfehler '+mean('errorDeg')+'° · Ø absoluter Energiewechsel '+mean('lossJkg')+' J/kg';
   const table=document.createElement('table');data.append(info,table);
   row(table,['Seed','Ende','Weite','Max. Höhe','Max. Tempo','Erste Landung','Zeit']);
   for(const v of b.runs)row(table,[v.seed,v.end,round(v.best)+' m',round(v.peak)+' m',round(v.speed)+' km/h',v.contacts.length?round(v.contacts[0].x)+' m':'–',v.seconds.toFixed(1)+' s'])
  }
  for(const b of reports){
   const {avg,low,high,rate}=stats(b),buttons=document.createElement('div');
   for(const [n,f] of [['Details',()=>details(b)],['↓ JSON',()=>download('Bericht-R'+b.world.revision,{...b,columns:['x','y','kmh','seconds']})]]){
    const el=document.createElement('button');el.textContent=n;el.onclick=f;buttons.append(el)
   }
   row(tbl,[b.engine.tag,b.world.revision,b.world.physics.friction,b.setup.noItems?'Aus':'An',b.strategy,b.runs.length,avg,b.statistics.median,low+'–'+high,rate(b.world.portal)+' %',buttons])
  }details(reports[0])
 }
 on('reports',reportView);
 function exit(){window.testing=false;$('game').hidden=true;audio.sleep();go('home');r=null}
 function play(){
  if(!valid())return;
  if(batch)batch.cancel=true;
  $('game').hidden=false;window.testing=true;start(S.tr);r=prepare(series(false),0,false);
  if(setup.custom){camY=r.h(r.x);zoom=nextZoom();firedAt=t-1;go('play')}
  audio.wake();draw()
 }
 window.exitStudioTest=exit;on('play',play);
 function key(e){
  if(!window.testing)return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  const k=e.code,down=e.type==='keydown';
  if(down&&k==='Escape'){if(r.launched)r.lab.done();else exit();return}
  if(down&&k==='KeyR')return play();
  if(down&&k==='KeyP'){if(state==='play')pause();else if(state==='pause')resume();return}
  if(k==='Space'&&state==='launch'){if(down)windUp(performance.now());else releaseBand(performance.now());return}
  if(state!=='play')return;
  if(k==='KeyS')r.thrust=down;
  if(k==='ArrowLeft'||k==='ArrowRight')r.pedal(k==='ArrowLeft'?'L':'R',down);
  if(down&&/^Digit[1-4]$/.test(k))r.use(+k.slice(-1)-1)
 }
 window.addEventListener('blur',()=>{if(window.testing&&r){r.thrust=false;r.pedal('L',false,true);r.pedal('R',false,true)}});window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);
 if(parent.bridge.profile)apply(parent.bridge.profile);else try{if(load('setup'))apply(load('setup'))}catch{}
 S.init();summary();window.readyForStudio=true
})();
