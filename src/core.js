/* TransferGuard decision engine: times are seconds from the GTFS service day. */
(function(g){
 'use strict';
 function solve(s){
  const values=['arrival','departure','delay','walk','buffer','cap','age','riders','aboard'];
  if(values.some(k=>!Number.isFinite(s[k]))||['walk','buffer','cap','age','riders','aboard'].some(k=>s[k]<0)||![s.riders,s.aboard].every(Number.isInteger))throw Error('Check the scenario inputs.');
  const alternatives=[...new Set((s.alternatives||[]).filter(t=>Number.isFinite(t)&&t>s.departure))].sort((a,b)=>a-b);
  const ready=s.arrival+(s.delay+s.walk+s.buffer)*60;
  const waitUntil=alternatives.find(x=>x>=ready);
  const hold=Math.max(0,Math.ceil((ready-s.departure)/60));
  const usableHold=hold>0&&hold<=s.cap&&(!alternatives.length||s.departure+hold*60<alternatives[0]);
  const outcome=h=>{
   const catches=ready<=s.departure+h*60;
   const missed=catches?0:s.riders;
   const total=(!missed||waitUntil!==undefined)
      ? s.aboard*h+s.riders*(catches?h:waitUntil===undefined?0:(waitUntil-s.departure)/60) : null;
   return {hold:h,missed,total};
  };
  const base=outcome(0), proposed=usableHold?outcome(hold):null;
  let kind, reason;
  if(s.age>5){kind='verify';reason='The arrival estimate is older than five minutes. Confirm it before acting. The comparison uses the last available estimate.';}
  else if(!s.riders){kind='depart';reason='There are no transferring riders in this scenario.';}
  else if(!base.missed){kind='depart';reason='The group can make the scheduled departure.';}
  else if(base.total===null){kind='verify';reason='No later trip in this timetable window was verified to serve the destination. Check with dispatch.';}
  else if(!proposed){kind='depart';reason='The needed hold is outside the configured limit or would overlap the next departure.';}
  else if(proposed.total>=base.total){kind='depart';reason='A hold would not reduce total passenger delay in this scenario.';}
  else{kind='hold';reason='The modeled benefit to transferring riders exceeds the delay to onboard riders.';}
  return {ready,hold,base,proposed,kind,reason,
    saved:kind==='verify'?null:kind==='hold'?base.total-proposed.total:0,
    rescued:kind==='verify'?null:kind==='hold'?base.missed:0, fallback:waitUntil};
 }
 function time(s){
  const m=/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/.exec(String(s||'').trim());
  return m&&Number(m[1])<=47 ? Number(m[1])*3600+Number(m[2])*60+Number(m[3]||0):null;
 }
 function fmt(t){
  if(t===undefined||t===null)return '—';
  const p=Math.floor((t%86400+86400)%86400),h=Math.floor(p/3600),m=Math.floor(p%3600/60),sec=p%60,d=Math.floor(t/86400);
  const z=x=>String(x).padStart(2,'0');
  return z(h)+':'+z(m)+(sec?':'+z(sec):'')+(d?' ('+(d>0?'+':'')+d+' day)':'');
 }
 /* Fit a small linear model that predicts final delay from an upstream delay.
    Input must already be chronological and cover one comparable route/direction. */
 function fitETA(rows){
  if(rows.length<12)throw Error('Supply at least 12 chronological observations.');
  const cut=Math.floor(rows.length*.75), train=rows.slice(0,cut), test=rows.slice(cut);
  const avg=(r,i)=>r.reduce((n,x)=>n+x[i],0)/r.length, x=avg(train,0), y=avg(train,1);
  const variance=train.reduce((n,r)=>n+(r[0]-x)**2,0);
  if(!variance)throw Error('Training observations need different upstream delays.');
  const slope=train.reduce((n,r)=>n+(r[0]-x)*(r[1]-y),0)/variance, intercept=y-slope*x;
  const predict=v=>intercept+slope*v;
  const mae=f=>test.reduce((n,[v,target])=>n+Math.abs(f(v)-target),0)/test.length;
  return {predict,mae:mae(predict),baseline:mae(v=>v),test:test.length,
    min:Math.min(...train.map(r=>r[0])),max:Math.max(...train.map(r=>r[0]))};
 }
 g.TG={solve,time,fmt,fitETA};
 if(typeof module!=='undefined')module.exports=g.TG;
})(globalThis);
