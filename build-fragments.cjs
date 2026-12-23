// node build-fragments.cjs <private folder>. Input contains grayscale thumbnail + optional typology.
// No source paths, addresses or user-written notes are included.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=__dirname, d=path.join(root,'docs'), file=x=>path.join(d,x);
const L=require('./docs/lines.js'), F=require('./docs/fusion.js');
const v=process.argv[2],data=JSON.parse(fs.readFileSync(file('atlas.json'))),valid=new Set(data.rows.filter(r=>r.main).map(r=>r.uid));
const incoming=fs.readFileSync(path.join(v,'fragments.pack')),tags=JSON.parse(fs.readFileSync(path.join(v,'typology.json')));
// Exclude site diagrams, questionable elevations and mixed plans flagged in the image audit.
// These keys refer only to this version of the extracted regions, not to the source works.
const withheld=new Set(['1:0dcc3b84','1:08bf3ce9','1:734d429b','1:9fb5b316','3:107560e3','3:f54949f8','1:bf40c82c']);
const list=[[],[],[],[]];
let p=0;
while(p<incoming.length){
 const t=incoming[p++],u=incoming.readUInt32LE(p).toString(16).padStart(8,'0');p+=4;
 const n=incoming.readUInt32LE(p);p+=4;
 const pixels=incoming.subarray(p,p+25600);p+=25600;
 const img=incoming.subarray(p,p+n);p+=n;
 assert(valid.has(u)&&img.length===n&&img.toString('ascii',8,12)==='WEBP');
 if(withheld.has(t+':'+u))continue;
 const raw=L.extract(pixels);
 if(raw)list[t].push({u,raw,img,shape:F.describe(pixels,t)})
}
assert.equal(incoming.length,p);
for(const t of [1,2,3]){
 const b=fs.readFileSync(file('geometry'+t+'.bin')),n=b.readUInt32LE(4),m=b.readUInt32LE(8);
 const mean=new Float32Array(b.buffer,b.byteOffset+12,m),inv=new Float32Array(b.buffer,b.byteOffset+12+m*4,m);
 const known=new Set(),out=[],thumbs=[],info=Buffer.alloc(16);
 const mark=u=>tags[t+u]||0;
 for(let i=0;i<n;i++)known.add(b.readUInt32LE(12+8*m+i*(16+m)).toString(16).padStart(8,'0'));
 const old=Uint8Array.from([...known],mark);let count=0;
 for(const {u,raw,img,shape}of list[t]){
  if(known.has(u))continue;
  const h=Buffer.alloc(9);h.writeUInt32LE(parseInt(u,16));h.writeUInt32LE(img.length,4);h[8]=mark(u);
  out.push(h,Buffer.from(L.encode(raw,mean,inv)),shape);thumbs.push(img);known.add(u);count++
 }
 info.write('DAF5');info.writeUInt32LE(n,4);info.writeUInt32LE(count,8);info.writeUInt32LE(m,12);
 const pack=Buffer.concat([info,old,...out,...thumbs]);
 fs.writeFileSync(file('fragments'+t+'.bin'),pack);console.log(t,n,count,pack.length)
}
