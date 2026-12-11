(function(){
 'use strict';
 const {solve,time,fmt,fitETA}=TG, $=id=>document.getElementById(id);
 const nums=['delay','walk','buffer','riders','aboard','cap','age'];
 const schedule=['arrival','dep','later'];
 let mode='demo',feed=null,picks=null,connection=null,trained=null,version=0,forecastOrigin='';
 const demo={arrival:'22:30',dep:'22:39',later:'22:59',delay:8,walk:2,buffer:1,riders:4,aboard:12,cap:2,age:1};
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const dateParts=Object.fromEntries(date.map(x=>[x.type,x.value]));$('date').value=[dateParts.year,dateParts.month,dateParts.day].join('-');
 const set=(id,x)=>$(id).textContent=x;
 const opt=(s,value,label)=>{const a=document.createElement('option');a.value=value;a.textContent=label;s.append(a);};
 function empty(id,placeholder){const s=$(id);s.replaceChildren();opt(s,'',placeholder);return s;}
 function read(){
  const arrival=time($('arrival').value),departure=time($('dep').value),tokens=$('later').value.split(',').map(s=>s.trim()).filter(Boolean),alternatives=tokens.map(time);
  if(arrival===null||departure===null||alternatives.some(x=>x===null||x<=departure))throw Error('Use HH:MM for times and enter only later fallback departures. For after midnight, use 24:xx.');
  const s={arrival,departure,alternatives};
  for(const name of nums){const el=$(name);if(!el.value.trim()||!el.checkValidity())throw Error('Check the values in Scenario inputs.');s[name]=el.valueAsNumber;}
  return s;
 }
 const nice=value=>value===null?'—':Math.round(value*10)/10;
 function tr(name,row){
  const el=document.createElement('tr');for(const value of [name,row?.missed??'—',nice(row?.total??null)]){const td=document.createElement('td');td.textContent=value;el.append(td);}return el;
 }
 const summary=r=>r.kind==='hold'?'Hold '+r.hold+' min':r.kind==='depart'?'Depart on schedule':'Verify with dispatch';
 function render(){
  const table=$('comparison'),stress=$('stress');table.replaceChildren();stress.replaceChildren();
  $('rec').classList.remove('warning');
  try{
   if(mode==='import'&&!connection)throw Error('Import a feed and apply a selected connection.');
   const s=read(),r=solve(s);
   set('rec',summary(r));$('rec').classList.toggle('warning',r.kind==='verify');set('reason',r.reason);
   const est=fmt(s.arrival+s.delay*60),ready=fmt(r.ready);
   set('timeline','Feeder estimate '+est+' · ready to board '+ready+' · next boardable fallback '+fmt(r.fallback)+(forecastOrigin?' · '+forecastOrigin:''));
   set('saved',nice(r.saved));set('rescued',r.rescued??'—');
   table.append(tr('Depart '+fmt(s.departure),r.base),tr(r.proposed?'Hold to '+fmt(s.departure+r.proposed.hold*60):'No feasible hold',r.proposed));
   for(const [name,changes] of [['2 more minutes to walk',{walk:s.walk+2}],['Feeder 3 minutes later',{delay:s.delay+3}],['Arrival estimate becomes stale',{age:6}]]){
    const test=solve({...s,...changes}),li=document.createElement('li');li.textContent=name+': '+summary(test)+(test.saved===null?'':' ('+nice(test.saved)+' passenger-minutes saved)');stress.append(li);
   }
  }catch(error){set('rec','Awaiting inputs');set('reason',error.message);for(const id of ['saved','rescued','timeline'])set(id,id==='timeline'?'':'—');}
  modelStatus();
 }
 function reset(){for(const [id,value] of Object.entries(demo))$(id).value=value;forecastOrigin='';render();}
 function select(modeName){
  mode=modeName;connection=null;forecastOrigin='';
  for(const id of ['demo','custom','import'])$(id).setAttribute('aria-pressed',String(id===mode));
  $('import-panel').hidden=mode!=='import';$('presetbar').hidden=mode!=='demo';
  for(const id of schedule)$(id).readOnly=mode!=='custom';
  if(mode==='demo'){set('source','MÁV weekday timetable · route 18 → route 40, central bus station to Hun utca, Tesco. All delay and demand inputs are simulated.');reset();}
  if(mode==='custom'){set('source','Enter any Hungarian station timetable manually. Verify the onward stops and day of service yourself.');render();}
  if(mode==='import'){set('source','Static GTFS mode · no live vehicle estimates. Import a local operator archive and select a connection.');render();}
 }
 function searchStops(){
  const s=empty('station','Select a station');
  if(feed)for(const x of feed.search($('q').value))opt(s,x.id,x.name+' ['+x.id+']');
  $('search').disabled=!feed;
 }
 function invalidate(){
  picks=null;version++;for(const id of ['feeder','connector','dest'])empty(id,'Search for trips first');$('apply').disabled=true;$('suggest').disabled=true;
 }
 async function loadFeed(){
  const f=$('feed').files[0];if(!f)return;
  invalidate();const ticket=version;feed=null;connection=null;
  searchStops();render();set('feedstatus','Reading schedule archive…');
  try{const result=await TGFeed.feedOpen(f);if(ticket!==version)return;feed=result;
   set('feedstatus',f.name+' · '+feed.groupCount+' stops/stations · '+feed.tripCount+' trips'+(feed.range[0]?' · calendar '+feed.range.join(' to '):'')+(feed.frequencyCount?' · frequency-only trips excluded':''));
   searchStops();
  }catch(e){if(ticket===version)set('feedstatus',e.message);}
 }
 async function query(){
  if(!feed)return;const hub=$('station').value,day=$('date').value,start=time($('from').value);invalidate();let ticket=version;
  connection=null;render();set('feedstatus','Looking up scheduled trips…');$('search').disabled=true;
  await new Promise(resolve=>setTimeout(resolve,35));
  try{
   const next=await feed.at(hub,day,start);if(ticket!==version)return;picks=next;
   const fi=empty('feeder','Select feeder'), out=empty('connector','Select connector');
   for(const [i,t] of picks.feeder.entries())opt(fi,i,picks.describe(t,t.ar));
   for(const [i,t] of picks.outbound.entries())if(t.de<start+7200&&picks.targets(t).length)opt(out,i,picks.describe(t,t.de));
   $('suggest').disabled=!picks.feeder.length||out.options.length<2;
   set('feedstatus',picks.feeder.length+' feeder candidates. Select two trips and a downstream stop. Final stops with no onward stops are excluded as connectors.');
  }catch(e){if(ticket===version)set('feedstatus',e.message);}
  finally{if(ticket===version)$('search').disabled=!feed;}
 }
 const choice=(id,list)=>$(id).value===''?null:list[Number($(id).value)];
 function targets(){
  const s=empty('dest','Select downstream stop');const out=picks&&choice('connector',picks.outbound);
  if(out)for(const id of picks.targets(out))opt(s,id,picks.hubLabel(id));
  toggleApply();
 }
 function toggleApply(){$('apply').disabled=!(picks&&$('feeder').value!==''&&$('connector').value!==''&&$('dest').value);}
 const rawClock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
 function suggest(){
  if(!picks)return;
  for(const entry of $('connector').options){
   if(entry.value==='')continue;
   const out=picks.outbound[Number(entry.value)];
   const incoming=picks.feeder.findLast(x=>x.id!==out.id&&x.ar<=out.de&&x.ar>=out.de-1200);
   if(!incoming)continue;
   const dest=picks.targets(out).find(d=>picks.alternatives(out,d).length);
   if(!dest)continue;
   $('feeder').value=String(picks.feeder.indexOf(incoming));$('connector').value=entry.value;targets();
   $('dest').value=dest;toggleApply();useTrip();return;
  }
  set('feedstatus','No trip pair with a known fallback in this window. Try another time or choose trips manually.');
 }
 function useTrip(){
  const fr=picks&&choice('feeder',picks.feeder),co=picks&&choice('connector',picks.outbound),dest=$('dest').value;
  if(!fr||!co||!dest)return;
  if(fr.id===co.id){set('feedstatus','Choose different trips for the feeder and connection.');return;}
  if(Math.abs(fr.ar-co.de)>3600){set('feedstatus','Choose a feeder and connector within 60 minutes of each other for this replay.');return;}
  const alternatives=picks.alternatives(co,dest);
  $('arrival').value=rawClock(fr.ar);$('dep').value=rawClock(co.de);$('later').value=alternatives.slice(0,12).map(rawClock).join(', ');
  connection={hub:$('station').selectedOptions[0].textContent,date:$('date').value};
  forecastOrigin='';
  set('source','Imported schedule · '+connection.hub+' · '+connection.date+' · destination '+picks.hubLabel(dest)+'. Delays and counts are scenario inputs.');
  set('feedstatus',alternatives.length?alternatives.length+' verified same-route downstream fallback departures in the query window.':'No verified fallback in the query window. The tool will not claim savings for an unserved transfer.');
  render();
 }
 function modelStatus(){
  if(!trained)return;
  const {m,label}=trained,x=$('upstream').valueAsNumber, age=$('age').valueAsNumber;
  const inRange=Number.isFinite(x)&&x>=m.min&&x<=m.max;
  const eligible=m.mae+1e-8<m.baseline&&inRange&&Number.isFinite(age)&&age<=5;
  $('predict').disabled=!eligible;
  const score=m.mae.toFixed(2)+' min model MAE vs '+m.baseline.toFixed(2)+' min unchanged-delay baseline ('+m.test+' held-out rows).';
  set('model',label+': '+score+' '+(!inRange?'Current value is outside the training range.':eligible?'Estimated final delay: '+m.predict(x).toFixed(1)+' min.':'Use the manual estimate; model was not eligible.'));
 }
 function train(rows,label){try{trained={m:fitETA(rows),label};modelStatus();}catch(e){trained=null;$('predict').disabled=true;set('model',e.message);}}
 async function readHistory(){
  const file=$('history').files[0];if(!file)return;
  try{
   if(file.size>2e6)throw Error('CSV exceeds 2 MB.');
   const rows=[], header=TGFeed.csv(await file.text(),(r,h)=>{
    const x=r[h.indexOf('upstream_delay_min')],y=r[h.indexOf('arrival_delay_min')];
    if(!x?.trim()||!y?.trim()||![x,y].every(v=>Number.isFinite(Number(v))))throw Error('Each row needs two numeric delays and the expected headers.');
    if(rows.length>=10000)throw Error('Please use at most 10,000 rows.');rows.push([Number(x),Number(y)]);
   });
   if(!header.includes('upstream_delay_min')||!header.includes('arrival_delay_min'))throw Error('CSV headers: upstream_delay_min,arrival_delay_min');
   train(rows,'Uploaded history');
  }catch(e){trained=null;$('predict').disabled=true;set('model',e.message);}
 }
 for(const id of ['demo','custom','import'])$(id).onclick=()=>select(id);
 $('reset').onclick=reset;$('longer').onclick=()=>{$('walk').value=4;render()};$('stale').onclick=()=>{$('age').value=10;render()};
 for(const id of [...schedule,...nums])$(id).oninput=()=>{if(id==='delay')forecastOrigin='';render();};
 $('feed').onchange=loadFeed;$('q').oninput=()=>{invalidate();searchStops()};
 for(const id of ['station','date','from'])$(id).onchange=()=>{invalidate();$('search').disabled=!feed;};
 $('search').onclick=query;$('feeder').onchange=toggleApply;$('connector').onchange=targets;$('dest').onchange=toggleApply;$('apply').onclick=useTrip;$('suggest').onclick=suggest;
 $('sample').onclick=()=>train(Array.from({length:32},(_,i)=>{const x=(i*7)%17;return [x,1+x*.65+((i%3)-1)*.4];}),'Synthetic sample');
 $('history').onchange=readHistory;$('upstream').oninput=modelStatus;$('predict').onclick=()=>{
  if($('predict').disabled||!trained)return;
  const value=trained.m.predict($('upstream').valueAsNumber);
  if(!Number.isFinite(value)||value< -60||value>360){set('model','Estimate outside the scenario limits.');return;}
  $('delay').value=value.toFixed(1);forecastOrigin=trained.label+' model';render();
 };
 select('demo');
})();
