// build-relations.cjs <private preprocessing folder>
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=path.join(__dirname,'docs'),L=require('./docs/lines.js'),F=require('./docs/fusion.js'),R=require('./docs/relations.js');
const b=fs.readFileSync(path.join(process.argv[2],'input.bin'));
// Explicit review exclusions for this catalogue. Keep the underlying works accessible.
const reviewed=new Map([['1:5682d5eb',1],['1:a91a0e86',3],['1:9f897a33',4],['1:b1b08479',4],['3:7f6cecea',4]]);
let p=0;
for(const t of [1,2,3]){
 const geom=fs.readFileSync(path.join(d,'geometry'+t+'.bin'));
 const mean=new Float32Array(geom.buffer,geom.byteOffset+12,L.dim),inv=new Float32Array(geom.buffer,geom.byteOffset+12+4*L.dim,L.dim);
 const hdr=Buffer.alloc(9),out=[hdr],hi=[];let pos=0,n=0,hidden=0;
 while(p<b.length&&b[p]===t){
  const id=b.readUInt32LE(p+1),flag=reviewed.get(t+':'+id.toString(16).padStart(8,'0'))||b[p+5],len=b.readUInt32LE(p+6);
  p+=10;
  const pixels=b.subarray(p,p+25600);p+=25600;
  const h=Buffer.alloc(13);h.writeUInt32LE(id);h[4]=flag;h.writeUInt32LE(pos,5);
  out.push(h,Buffer.from(R.describe(pixels,t)));n++;if(flag)hidden++;
  const raw=len?L.extract(pixels):null;
  if(raw){
   h.writeUInt32LE(len,9);out.push(Buffer.from(L.encode(raw,mean,inv)),Buffer.from(F.describe(pixels,t)));
   hi.push(b.subarray(p,p+len));pos+=len
  }
  p+=len
 }
 hdr.write('DAR7');hdr.writeUInt32LE(n,4);hdr[8]=t;
 fs.writeFileSync(path.join(d,'relations'+t+'.bin'),Buffer.concat(out));
 fs.writeFileSync(path.join(d,'detail'+t+'.bin'),Buffer.concat(hi));
 console.log({t,n,hidden,default:n-hidden,enhanced:hi.length,size:pos})
}
assert.equal(p,b.length)
