const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const docs=path.join(__dirname,'docs'),lines=require('./docs/lines.js');
const graph=JSON.parse(fs.readFileSync(path.join(docs,'drawing-neighbors.json')));
assert.equal(lines.extract(new Uint8Array(160*160)),null);
const all=new Set(),idx=[];
for(const t of [1,2,3]){
 const buf=fs.readFileSync(path.join(docs,'geometry'+t+'.bin'));
 const photos=fs.readFileSync(path.join(docs,'sheets'+t+'.bin'));
 const n=buf.readUInt32LE(4),m=buf.readUInt32LE(8);
 assert.equal(buf.toString('ascii',0,4),'DAL3');assert.equal(m,lines.dim);
 assert.equal(buf.length,12+8*m+n*(m+16));
 const mean=new Float32Array(buf.buffer,buf.byteOffset+12,m),inv=new Float32Array(buf.buffer,buf.byteOffset+12+m*4,m);
 assert(mean.every(Number.isFinite)&&inv.every(x=>Number.isFinite(x)&&x>0));
 const items=new Map();let expected=0;
 for(let i=0;i<n;i++){
  const offset=12+8*m+i*(16+m);
  const uid=buf.readUInt32LE(offset).toString(16).padStart(8,'0');
  const eid=buf.readUInt32LE(offset+4),start=buf.readUInt32LE(offset+8),len=buf.readUInt32LE(offset+12);
  assert(!items.has(uid));assert.equal(graph.evidence[eid][3],uid);assert.equal(graph.evidence[eid][0],t);
  assert.equal(start,expected);assert.equal(photos.toString('ascii',start,start+4),'RIFF');assert.equal(photos.toString('ascii',start+8,start+12),'WEBP');
  assert.equal(photos.readUInt32LE(start+4)+8,len);expected+=len;
  const vec=new Int8Array(buf.buffer,buf.byteOffset+offset+16,m);
  assert.equal(lines.distance(vec,vec,t),0);items.set(uid,vec);all.add(uid)
 }
 assert.equal(expected,photos.length);
 assert(n>=[0,4100,2800,2300][t]);
 idx[t]={items,mean,inv};
 console.log(graph.modes[t],n,photos.length)
}
console.log('unique works',all.size);
if(process.argv[2]){
 const v=process.argv[2],reports={};
 for(const filename of ['other.pack','pixels.pack']){
  const alt=filename==='other.pack',B=fs.readFileSync(path.join(v,filename));
  const rankings=[[],[],[],[]];
  const used=[];
  for(let p=0;p<B.length;){
   const id=B.readUInt32LE(p),len=B.readUInt32LE(p+4);
   const [t,,,u]=graph.evidence[id],{items,mean,inv}=idx[t];
   let g=B.subarray(p+8,p+8+25600);p+=8+len+25600;
   if(!items.has(u))continue;
   if(!alt){
    // Deterministic 1/23 subset. Test contrast and white margins without an exact pixel match.
    if(parseInt(u,16)%23!==0)continue;
    const target=new Uint8Array(160*160).fill(255);
    for(let y=0;y<144;y++)for(let x=0;x<144;x++)target[(y+8)*160+x+8]=Math.round(255-.82*(255-g[Math.floor((y+.5)/.9)*160+Math.floor((x+.5)/.9)]));
    g=target
   }
   const f=lines.extract(g);
   if(!f){rankings[t].push(items.size+1);continue}
   const q=lines.encode(f,mean,inv),delta=lines.distance(items.get(u),q,t);
   let rank=1;
   for(const [key,vec]of items)if(key!==u&&lines.distance(vec,q,t)<=delta)rank++;
   rankings[t].push(rank);used.push({t,u,rank,id});
  }
  const summarize=a=>[a.length,a.filter(r=>r===1).length,a.filter(r=>r<=5).length,a.filter(r=>r<=12).length];
  reports[filename]={overall:summarize(rankings.flat()),types:rankings.slice(1).map(summarize)};
  fs.writeFileSync(path.join(v,filename+'.positions.json'),JSON.stringify(used))
 }
 console.log(JSON.stringify(reports));fs.writeFileSync(path.join(v,'robustness.json'),JSON.stringify(reports,null,2))
}
