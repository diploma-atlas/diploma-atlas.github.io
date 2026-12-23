// Node and browser share the same ranking function. S tags are never used as input to audit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const L=require('./docs/lines.js'),F=require('./docs/fusion.js'),Shape=require('./docs/space.js');
const read=s=>fs.readFileSync(path.join(__dirname,'docs',s));
const v=process.argv[2],packs=[null],msg={};
const axes=JSON.parse(read('axes-data.js').toString().trim().slice('const AxisData='.length,-1));
const keys=Object.keys(axes.book);
for(let t=1;t<=3;t++){
 const b=read('geometry'+t+'.bin'),n=b.readUInt32LE(4),m=L.dim;
 const mean=new Float32Array(b.buffer,b.byteOffset+12,m),inv=new Float32Array(b.buffer,b.byteOffset+12+m*4,m);
 const items=[],map=new Map();
 for(let i=0;i<n;i++){
  const p=12+8*m+i*(16+m),id=b.readUInt32LE(p+4),u=b.readUInt32LE(p).toString(16).padStart(8,'0');
  const tags=(axes.rows[u]?.[0]||[]).map(k=>keys[k]);
  const x={u,id,t,tags,topic:tags.filter(k=>k[0]==='R'),vec:new Int8Array(b.buffer,b.byteOffset+p+16,m)};
  items.push(x);map.set(u,x)
 }
 const pack=F.attach({items,map,mean,inv},Uint8Array.from(read('spatial'+t+'.bin')).buffer);
 for(const x of items){
  assert.equal(F.score(x,x,t).score,0);
  assert(!x.parts.length||x.parts.length>=2);
  for(const y of x.parts){
   const [a,b,w,h]=y.box;assert(a+w<=160&&b+h<=160&&w*h>0);
   assert(Number.isFinite(F.score(y,x,t).score))
  }
 }
 packs.push(pack);msg[t]={works:n,split:items.filter(x=>x.parts.length).length,pieces:items.reduce((a,x)=>a+x.parts.length,0)}
}
console.log(msg);
if(!v)process.exit(0);
const save=(name,x)=>fs.writeFileSync(path.join(v,name+'.json'),JSON.stringify(x));
const graph=JSON.parse(read('drawing-neighbors.json'));
const ranks={};
for(const filename of ['other.pack','pixels.pack']){
 const alt=filename==='other.pack',B=fs.readFileSync(path.join(v,filename)),rows=[];
 for(let p=0;p<B.length;){
  const id=B.readUInt32LE(p),len=B.readUInt32LE(p+4);
  const [t,,,u]=graph.evidence[id],{items,map,mean,inv}=packs[t];
  let g=B.subarray(p+8,p+25608);p+=8+len+25600;
  if(!map.has(u))continue;
  if(!alt){
   if(parseInt(u,16)%23!==0)continue;
   const target=new Uint8Array(25600).fill(255);
   for(let y=0;y<144;y++)for(let x=0;x<144;x++)target[(y+8)*160+x+8]=Math.round(255-.82*(255-g[Math.floor((y+.5)/.9)*160+Math.floor((x+.5)/.9)]));
   g=target
  }
  const f=L.extract(g),q=f?{vec:L.encode(f,mean,inv),shape:F.describe(g,t)}:null;
  const row={t,u,id};
  for(const mode of ['lines','all','space']){
   if(!q){row[mode]=items.length+1;continue}
   const delta=F.score(q,map.get(u),t,mode).score;let rank=1;
   for(const x of items)if(x.u!==u&&F.score(q,x,t,mode).score<=delta)rank++;
   row[mode]=rank
  }
  rows.push(row)
 }
 ranks[filename]=rows;
 for(const k of ['lines','all','space'])console.log(filename,k,rows.length,[1,5,12].map(m=>rows.filter(r=>r[k]<=m).length))
}
save('test4',ranks);
function enter(arr,s,u){
 if(arr.length===5&&s>=arr[4][0])return;
 arr.push([s,u]);arr.sort((a,b)=>a[0]-b[0]);if(arr.length>5)arr.pop()
}
for(let t=1;t<=3;t++){
 const visual={},mix={},textOnly={},items=packs[t].items;
 for(const x of items){
  const a=[],b=[],c=[],topic=x.topic;
  for(const y of items)if(x!==y){
   const v=F.score(x,y,t).score;
   let same=0;for(const k of topic)if(y.tags.includes(k))same++;
   enter(a,v,y.u);enter(b,F.combine(v,same,topic.length),y.u);
   if(topic.length)enter(c,1-same/topic.length+((parseInt(y.u,16)^parseInt(x.u,16))>>>0)*1e-12,y.u)
  }
  visual[x.u]=a.map(z=>z[1]);mix[x.u]=b.map(z=>z[1]);
  if(topic.length)textOnly[x.u]=c.map(z=>z[1])
 }
 save('visual4-'+t,visual);save('mix4-'+t,mix);save('topic4-'+t,textOnly);
 console.log('ranked',t,items.length)
}
