const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),R=require('./docs/relations.js'),A=require('./docs/fragments.js');
const load=name=>fs.readFileSync(path.join(__dirname,'docs',name+'.bin'));
const ids=new Set(),seen=new Set();
for(let t=1;t<=3;t++){
 const g=load('geometry'+t),n=g.readUInt32LE(4),m=g.readUInt32LE(8),map=new Map(),items=[];
 for(let i=0;i<n;i++){
  const u=g.readUInt32LE(12+8*m+i*(16+m)).toString(16).padStart(8,'0');
  items.push({u});map.set(u,items.at(-1))
 }
 const pack=A.attach({map,items},Uint8Array.from(load('fragments'+t)).buffer,t,()=>true);
 R.attach(pack,Uint8Array.from(load('relations'+t)).buffer,t);
 if(t!==1){
  for(const x of items)x.t=t;
  R.rooms(pack,Uint8Array.from(load('rooms'+t)).buffer,t);
  assert(items.every(x=>x.signals.length===80&&x.uncertainty>=0&&x.uncertainty<=1));
  assert(Number.isFinite(R.context(items[0],items[1],t)))
 }
 if(t!==1){
  const S=require('./docs/structure.js');
  S.attach(pack,Uint8Array.from(load('structure'+t)).buffer,t);
  const x=items.find(item=>item.structure.some(Boolean));
  assert(x&&S.adjust(x,x,t)<0);
  assert.equal(S.adjust({},x,t),0);
  assert(!S.extract(new Uint8Array(65536).fill(255),t).some(Boolean));
  assert.throws(()=>S.attach(pack,new ArrayBuffer(10),t))
 }
 const hd=load('detail'+t);let o=0;
 for(const x of items){
  ids.add(x.u);if(!x.flag)seen.add(x.u);
  assert.equal(x.hdStart,o);assert.equal(x.graph.length,24);
  if(x.hdSize){
   assert.equal(hd.toString('ascii',o+8,o+12),'WEBP');assert.equal(hd.readUInt32LE(o+4)+8,x.hdSize);
   o+=x.hdSize
  }
 }
 assert.equal(o,hd.length);
 const test=items.find(x=>x.graph.some(Boolean));assert.equal(R.distance(test.graph,test.graph,t),0);
 console.log(t,items.length,items.filter(x=>!x.flag).length,items.filter(x=>x.hdSize).length)
}
assert.equal(R.method(['O01'],['O01']),1);assert.equal(R.method(['O01'],['R01']),0);
console.log('all works',ids.size,'in default results',seen.size)
