const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'docs'),read=f=>fs.readFileSync(path.join(dir,f));
const atlas=new Set(JSON.parse(read('atlas.json')).rows.filter(r=>r.main).map(x=>x.uid)),all=new Set(),kinds={},F=require('./docs/fragments.js');
for(let t=1;t<=3;t++){
 const g=read('geometry'+t+'.bin'),n=g.readUInt32LE(4),m=g.readUInt32LE(8);
 const map=new Map(),items=[];
 for(let i=0;i<n;i++){
  const u=g.readUInt32LE(12+8*m+i*(16+m)).toString(16).padStart(8,'0');
  items.push({u});map.set(u,items.at(-1))
 }
 F.attach({map,items},Uint8Array.from(read('fragments'+t+'.bin')).buffer,t,u=>atlas.has(u));
 for(const x of items){
  all.add(x.u);if(x.kind)kinds[x.kind]=(kinds[x.kind]||0)+1;
  if(!x.region)continue;
  const b=Buffer.from(x.preview);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
  assert.equal(b.readUInt32LE(4)+8,b.length)
 }
 console.log(t,n,items.length-n,items.length)
}
console.log('unique',all.size,kinds)
