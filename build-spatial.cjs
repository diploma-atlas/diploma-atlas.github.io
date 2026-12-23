// Run after build-lines.cjs with the same local research directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const L=require('./docs/lines.js'),F=require('./docs/fusion.js'),Shape=require('./docs/space.js'),Split=require('./docs/split.js');
const file=name=>path.join(__dirname,'docs',name);
const v=process.argv[2],pixels=new Map();
for(const f of ['pixels.pack','supplement.pack']){
 const b=fs.readFileSync(path.join(v,f));
 for(let p=0;p<b.length;){
  const id=b.readUInt32LE(p),n=b.readUInt32LE(p+4);pixels.set(id,b.subarray(p+8,p+25608));p+=25608+n
 }
}
function tile(g,{x,y,w,h}){
 const a=new Uint8Array(25600).fill(255),s=160/Math.max(w,h),W=Math.round(w*s),H=Math.round(h*s);
 for(let i=0;i<H;i++)for(let j=0;j<W;j++)
  a[(i+((160-H)>>1))*160+j+((160-W)>>1)]=g[(y+Math.floor((i+.5)*h/H))*160+x+Math.floor((j+.5)*w/W)];
 return a
}
for(let t=1;t<=3;t++){
 const b=fs.readFileSync(file('geometry'+t+'.bin')),n=b.readUInt32LE(4),m=L.dim;
 const mean=new Float32Array(b.buffer,b.byteOffset+12,m),inv=new Float32Array(b.buffer,b.byteOffset+12+m*4,m);
 const header=Buffer.alloc(12);header.write('DAS4');header.writeUInt32LE(n,4);header.writeUInt32LE(Shape.dim,8);
 const chunks=[header],cuts={};let count=0;
 for(let i=0;i<n;i++){
  const p=12+8*m+i*(16+m),id=b.readUInt32LE(p+4),g=pixels.get(id);
  assert(g&&g.length===25600);
  const segments=[];
  for(const r of Split.regions(g,160,160)){
   const z=tile(g,r),raw=L.extract(z);
   if(raw)segments.push([Buffer.from([r.x,r.y,r.w,r.h]),F.describe(z,t),Buffer.from(L.encode(raw,mean,inv))])
  }
  if(segments.length<2)segments.length=0;
  if(segments.length){cuts[id]=segments.map(a=>Array.from(a[0]));count+=segments.length}
  chunks.push(b.subarray(p+4,p+8),F.describe(g,t),Buffer.from([segments.length]),...segments.flat())
 }
 const bytes=Buffer.concat(chunks);
 fs.writeFileSync(file('spatial'+t+'.bin'),bytes);
 fs.writeFileSync(path.join(v,'regions'+t+'.json'),JSON.stringify(cuts));
 console.log(t,n,'divided',Object.keys(cuts).length,'fragments',count,'bytes',bytes.length)
}
