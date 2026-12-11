/* Minimal dependency-free GTFS reader. No network calls; files stay in browser. */
(function(g){
 'use strict';
 const {time,fmt}=g.TG;
 const caps={zip:160*1024**2, output:700*1024**2, entries:2048};
 function csv(text,fn){
  let row=[],field='',q=false,header=null;
  text=text.replace(/^\uFEFF/,'');
  const flush=()=>{row.push(field);field='';if(!header)header=row;else if(row.some(x=>x!==''))fn(row,header);row=[];};
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(q){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')q=false;else field+=c;}
   else if(c==='"'&&!field)q=true;
   else if(c===','){row.push(field);field='';}
   else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;flush();}
   else field+=c;
  }
  if(q)throw Error('Unclosed quote in a CSV file.');
  if(row.length||field)flush();
  return header||[];
 }
 function records(text,fields,fn){
  let ix;
  return csv(text,(r,h)=>{ix??=fields.map(k=>h.indexOf(k));fn(ix.map(i=>i<0?'':(r[i]||'')));});
 }
 async function zipOpen(buffer){
  if(buffer.byteLength>caps.zip)throw Error('Feed exceeds the prototype limit (160 MiB). Try a smaller operator feed.');
  const v=new DataView(buffer), n=v.byteLength, d=new TextDecoder();
  const ok=(p,k)=>p>=0&&k>=0&&p+k<=n;
  const u=(p)=>v.getUint16(p,true), w=(p)=>v.getUint32(p,true);
  let e=n-22;
  for(;e>=Math.max(0,n-65557);e--)if(w(e)===0x06054b50&&e+22+u(e+20)===n)break;
  if(e<Math.max(0,n-65557))throw Error('This is not a supported GTFS ZIP.');
  const count=u(e+10), end=w(e+16)+w(e+12);
  if(!count||count>caps.entries||u(e+4)||u(e+6)||count!==u(e+8)||end>e)throw Error('Split, ZIP64 or oversized ZIP directory is not supported.');
  const map=new Map();
  let total=0,p=w(e+16);
  for(let i=0;i<count;i++){
   if(!ok(p,46)||p+46>end||w(p)!==0x02014b50)throw Error('Incomplete ZIP directory.');
   const name=u(p+28), span=46+name+u(p+30)+u(p+32);
   if(p+span>end)throw Error('Incomplete ZIP entry.');
   const file=d.decode(new Uint8Array(buffer,p+46,name)).split('/').pop().toLowerCase();
   if(['stops.txt','trips.txt','routes.txt','stop_times.txt','calendar.txt','calendar_dates.txt','frequencies.txt','feed_info.txt'].includes(file)){
    if(map.has(file))throw Error('Duplicate GTFS table: '+file);
    if(u(p+8)&1)throw Error('Encrypted archives are not supported.');
    const item={method:u(p+10),comp:w(p+20),size:w(p+24),at:w(p+42)};
    total+=item.size;if(total>caps.output)throw Error('Uncompressed feed exceeds 700 MiB.');
    map.set(file,item);
   }
   p+=span;
  }
  async function* chunks(file){
   if(!map.has(file))return;
   const {at,comp,method,size}=map.get(file);
   if(!ok(at,30)||w(at)!==0x04034b50)throw Error('Invalid local ZIP entry.');
   const off=at+30+u(at+26)+u(at+28);
   if(!ok(off,comp))throw Error('Truncated ZIP entry.');
   const b=new Uint8Array(buffer,off,comp), decoder=new TextDecoder();
   if(method===0){
    if(comp!==size)throw Error('Invalid stored ZIP length.');
    for(let i=0;i<b.length;i+=65536)yield decoder.decode(b.subarray(i,i+65536),{stream:true});
    yield decoder.decode();return;
   }
   if(method!==8||typeof DecompressionStream==='undefined')throw Error('Open in a current Edge or Chrome for ZIP import.');
   const read=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
   let actual=0,done=false;
   try{
    while(!done){
     const result=await read.read();done=result.done;if(done)break;
     actual+=result.value.byteLength;if(actual>size)throw Error('Invalid decompressed length.');
     yield decoder.decode(result.value,{stream:true});
    }
    if(actual!==size)throw Error('Incomplete decompressed table.');
    yield decoder.decode();
   }finally{if(!done)await read.cancel().catch(()=>{});}
  }
  return {has:file=>map.has(file), chunks, async text(file){
   const parts=[];for await(const part of chunks(file))parts.push(part);return parts.join('');
  }};
 }
 // The large stop_times table is scanned in bounded chunks (twice per query).
 async function streamRecords(chunks,fields,fn,onHeader){
  let pending='', quoted='', indexes=null;
  function line(l){
   l=l.replace(/\r$/,'');
   if(!l&&!quoted)return;
   if(quoted||l.includes('"')){
    quoted+=(quoted?'\n':'')+l;
    if((quoted.match(/"/g)?.length||0)%2)return;
    const merged=quoted;quoted='';
    let parsed;
    csv('_\n'+merged,r=>{parsed=r;});
    if(!parsed)return;l=parsed;
   }else l=l.split(',');
   if(!indexes){l[0]=l[0]?.replace(/^\uFEFF/,'');onHeader(l);indexes=fields.map(k=>l.indexOf(k));}
   else fn(indexes.map(i=>i<0?'':(l[i]||'')));
  }
  for await(const part of chunks){
   pending+=part;const lines=pending.split('\n');pending=lines.pop();
   for(const l of lines)line(l);
   if(pending.length+quoted.length>1048576)throw Error('Unexpectedly long GTFS CSV row.');
  }
  if(pending)line(pending);
  if(quoted)throw Error('Unclosed quote in a GTFS CSV row.');
  if(!indexes)onHeader([]);
 }
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const dow=date=>((new Date(date+'T12:00:00Z').getUTCDay()+6)%7);
 function validDate(date){const d=new Date(date+'T12:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(+d)&&d.toISOString().slice(0,10)===date;}
 async function feedOpen(file){
  if(file.size>caps.zip)throw Error('Feed exceeds 160 MiB.');
  const z=await zipOpen(await file.arrayBuffer());
  const requireFields=(header,needed,table)=>{if(needed.some(k=>!header.includes(k)))throw Error('Missing required fields in '+table);};
  for(const name of ['stops.txt','trips.txt','routes.txt','stop_times.txt'])if(!z.has(name))throw Error('Missing '+name+' in the feed.');
  if(!z.has('calendar.txt')&&!z.has('calendar_dates.txt'))throw Error('No GTFS service calendar found.');
  const stops=new Map(),groups=new Map(), trips=new Map(),routes=new Map(), calendars=new Map(),exceptions=new Map(),freq=new Set();
  requireFields(records(await z.text('stops.txt'),['stop_id','stop_name','parent_station'],([id,name,parent])=>{if(id)stops.set(id,{id,name:name||id,parent});}),['stop_id','stop_name'],'stops.txt');
  for(const item of stops.values()){const id=item.parent&&stops.has(item.parent)?item.parent:item.id;item.hub=id; if(!groups.has(id))groups.set(id,{id,name:stops.get(id).name,ids:new Set()});groups.get(id).ids.add(item.id);}
  requireFields(records(await z.text('trips.txt'),['trip_id','route_id','service_id','trip_headsign','direction_id'],([id,route,service,head,dir])=>{if(id)trips.set(id,{id,route,service,head,dir});}),['trip_id','route_id','service_id'],'trips.txt');
  records(await z.text('routes.txt'),['route_id','route_short_name','route_long_name'],([id,short,long])=>routes.set(id,short||long||id));
  records(await z.text('calendar.txt'),['service_id','start_date','end_date','monday','tuesday','wednesday','thursday','friday','saturday','sunday'],([id,from,to,...days])=>calendars.set(id,{from,to,days}));
  records(await z.text('calendar_dates.txt'),['service_id','date','exception_type'],([id,date,on])=>exceptions.set(date+'|'+id,on));
  records(await z.text('frequencies.txt'),['trip_id'],([id])=>freq.add(id));
  function active(trip,date){if(!trip||freq.has(trip.id))return false; const iso=date.replace(/-/g,''), override=exceptions.get(iso+'|'+trip.service), cal=calendars.get(trip.service); return override!==undefined ? override==='1' : !!cal&&cal.from<=iso&&iso<=cal.to&&cal.days[dow(date)]==='1';}
  const hubLabel=id=>stops.get(id)?.name||id;
  function search(query){
   const parts=norm(query).trim().split(/\s+/).filter(Boolean);
   return [...groups.values()].filter(x=>parts.every(p=>norm(x.name+' '+x.id).includes(p))).sort((a,b)=>a.name.localeCompare(b.name,'hu')).slice(0,80);
  }
  async function at(hub,date,start){
   if(!validDate(date)||start===null)throw Error('Choose a valid GTFS service date and start time.');
   const ids=groups.get(hub)?.ids;if(!ids)throw Error('Select a stop or station.');
   const activeTrips=new Set([...trips.values()].filter(x=>active(x,date)).map(x=>x.id));
   const hits=new Map(), candidates=new Map(), feeder=[], outbound=[];
   const stream=()=>z.chunks('stop_times.txt');
   const keys=['trip_id','arrival_time','departure_time','stop_id','stop_sequence','pickup_type','drop_off_type'];
   await streamRecords(stream(),keys,([id,a,d,stop,seq,pick,drop])=>{
    if(!ids.has(stop)||!activeTrips.has(id))return;
    const ar=time(a),de=time(d),sequence=Number(seq); if(!seq||!Number.isFinite(sequence))return;
    const possibleIn=ar!==null&&ar>=start&&ar<start+7200&&(!drop||drop==='0');
    const possibleOut=de!==null&&de>=start&&de<=start+21600&&(!pick||pick==='0');
    if(!possibleIn&&!possibleOut)return;
    const trip=trips.get(id),item={id,trip,ar,de,seq:sequence,route:routes.get(trip.route)||trip.route,stop};
    if(possibleIn)feeder.push(item);
    if(possibleOut){outbound.push(item);if(!hits.has(id))hits.set(id,[]);hits.get(id).push(item);}
   },header=>requireFields(header,keys.slice(0,5),'stop_times.txt'));
   const inboundIds=new Set(feeder.map(x=>x.id)), firstBoards=new Map();
   await streamRecords(stream(),keys,([id,a,d,stop,seq,pick,drop])=>{
    if(ids.has(stop))return;
    if(inboundIds.has(id)&&(!pick||pick==='0')&&seq&&Number.isFinite(Number(seq)))firstBoards.set(id,Math.min(firstBoards.get(id)??Infinity,Number(seq)));
    if(!hits.has(id)||(drop&&drop!=='0'))return;
    const destination=stops.get(stop)?.hub, sequence=Number(seq);if(!destination||!seq||!Number.isFinite(sequence))return;
    for(const ev of hits.get(id))if(sequence>ev.seq){
     const key=ev.id+'|'+ev.seq;if(!candidates.has(key))candidates.set(key,new Set());candidates.get(key).add(destination);
    }
   },header=>requireFields(header,keys.slice(0,5),'stop_times.txt'));
   const desc=(x,t)=>fmt(t)+' · '+x.route+(x.trip.head?' → '+x.trip.head:'');
   return {feeder:feeder.filter(x=>(firstBoards.get(x.id)??Infinity)<x.seq).sort((a,b)=>a.ar-b.ar).slice(0,500),
    outbound:outbound.sort((a,b)=>a.de-b.de), describe:desc, hubLabel,
    targets:x=>[...(candidates.get(x.id+'|'+x.seq)||[])],
    alternatives:(x,dest)=>[...new Set(outbound.filter(y=>y.de>x.de&&y.id!==x.id&&y.trip.route===x.trip.route&&(!x.trip.dir||!y.trip.dir||y.trip.dir===x.trip.dir)&&(candidates.get(y.id+'|'+y.seq)||new Set()).has(dest)).map(y=>y.de))]};
  }
  const stamps=[...exceptions.keys()].map(x=>x.slice(0,8)).concat([...calendars.values()].flatMap(x=>[x.from,x.to])).filter(x=>/^\d{8}$/.test(x)).sort();
  return {search,at,groupCount:groups.size,tripCount:trips.size,frequencyCount:freq.size,range:[stamps[0],stamps.at(-1)]};
 }
 g.TGFeed={csv,zipOpen,feedOpen,validDate};
 if(typeof module!=='undefined') module.exports=g.TGFeed;
})(globalThis);
