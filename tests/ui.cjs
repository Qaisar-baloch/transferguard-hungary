/* Exercise the built app's UI wiring with a small DOM fixture; not a visual browser test. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const nodes=new Map();
class Elem {
 constructor(){this.textContent='';this.children=[];this.value='';this.classList={toggle(){},remove(){}};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(){this.children=[];this.value='';}
 set value(v){this.val=String(v);}
 get value(){return this.val;}
 get options(){return this.children;}
 get selectedOptions(){return this.options.filter(x=>String(x.value)===String(this.value)).slice(0,1);}
 get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
 setAttribute(key,v){this[key]=v;}
 checkValidity(){return Number.isFinite(this.valueAsNumber);}
}
for(const m of src.matchAll(/\bid="([^"]+)"/g))nodes.set(m[1],new Elem());
const $=id=>nodes.get(id), document={getElementById:$,createElement:()=>new Elem()};
runInNewContext(src.match(/<script>([\s\S]+)<\/script>/)[1],{document,Blob,TextDecoder,DataView,DecompressionStream,Uint8Array,setTimeout});
$('upstream').value='8';
const label=id=>$(id).textContent;
(async()=>{
 assert.equal(label('rec'),'Hold 2 min');assert.equal(label('saved'),48);
 $('longer').onclick();assert.equal(label('rec'),'Depart on schedule');
 $('stale').onclick();assert.equal(label('rec'),'Verify with dispatch');
 $('reset').onclick();$('sample').onclick();assert.equal($('predict').disabled,false);
 $('predict').onclick();assert.match(label('timeline'),/Synthetic sample model/);
 $('import').onclick();assert.equal(label('rec'),'Awaiting inputs');
 const file=await fs.openAsBlob(path.join(__dirname,'../examples/synthetic-gtfs.zip'));
 $('feed').files=[file];await $('feed').onchange();
 $('q').value='example central';$('q').oninput();$('station').value='hub';
 $('date').value='2026-12-11';$('from').value='24:00';await $('search').onclick();
 assert.equal($('suggest').disabled,false);
 $('suggest').onclick();assert.match(label('source'),/Imported schedule/);
 assert.equal($('arrival').value,'24:01:00');
 assert.equal($('dep').value,'24:08:00');
 $('delay').value='6';$('delay').oninput();
 assert.equal(label('rec'),'Hold 2 min');assert.equal(label('saved'),48);
 $('custom').onclick();assert.equal($('arrival').readOnly,false);
 $('demo').onclick();assert.equal($('arrival').readOnly,true);assert.equal(label('saved'),48);
 console.log('PASS: built HTML initializes, switches modes, previews stale data, fits ETA, and imports and applies a GTFS fixture.');
})().catch(err=>{console.error(err);process.exit(1)});
