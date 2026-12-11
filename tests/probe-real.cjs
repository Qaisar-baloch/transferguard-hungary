/* Optional real-feed acceptance test. Do not commit provider archives. */
require('../src/core.js');
const {feedOpen}=require('../src/gtfs.js');
const fs=require('node:fs');
(async()=>{
 const [file,date,query,requested]=process.argv.slice(2);
 if(!requested)throw Error('Usage: node tests/probe-real.cjs `archive.zip` YYYY-MM-DD `stop search` `HH:MM`');
 const feed=await feedOpen(await fs.openAsBlob(file));
 const candidates=feed.search(query);
 if(!candidates.length)throw Error('No matching stop.');
 const station=candidates[0];
 const a=await feed.at(station.id,date,TG.time(requested));
 if(!a.feeder.length||!a.outbound.length)throw Error('No scheduled arrivals or departures at '+station.name);
 let example;
 for(const out of a.outbound){
  if(out.de>TG.time(requested)+7200)break;
  const incoming=a.feeder.filter(x=>x.id!==out.id&&x.ar<=out.de&&x.ar>=out.de-1200).at(-1);
  if(!incoming)continue;
  const dest=a.targets(out).find(d=>a.alternatives(out,d).length);
  if(dest){example={feeder:a.describe(incoming,incoming.ar),connector:a.describe(out,out.de),dest:a.hubLabel(dest),fallbacks:a.alternatives(out,dest).map(TG.fmt)};break;}
 }
 console.log(JSON.stringify({date,groups:feed.groupCount,trips:feed.tripCount,range:feed.range,station:station.name,stationId:station.id,arrivals:a.feeder.length,departures:a.outbound.length,example},null,2));
 if(!example)throw Error('No complete connection at first match, try a more specific hub.');
})().catch(err=>{console.error(err.message);process.exit(1)});
