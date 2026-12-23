// node build-lines.cjs <private 3차 개발 folder> [--sample]
const fs=require('node:fs'),path=require('node:path');
const root=__dirname,docs=path.join(root,'docs'),work=process.argv[2],sample=process.argv.includes('--sample');
const lines=require('./docs/lines.js'),data=JSON.parse(fs.readFileSync(path.join(docs,'drawing-neighbors.json')));
const supplement=path.join(work,'supplement.pack');
const pixels=Buffer.concat([fs.readFileSync(path.join(work,'pixels.pack')),fs.existsSync(supplement)?fs.readFileSync(supplement):Buffer.alloc(0)]),N=lines.size**2;
const types=[[],[],[],[]],seen=new Set(),rejected=[];
for(let off=0;off+8<=pixels.length;){
 const id=pixels.readUInt32LE(off),len=pixels.readUInt32LE(off+4);
 off+=8;if(off+len+N>pixels.length)break;
 const [type,,,uid]=data.evidence[id];
 const raw=lines.extract(pixels.subarray(off,off+N));
 if(!raw)rejected.push(id);
 else if(!seen.has(type+uid)){
  seen.add(type+uid);types[type].push({id,uid,raw,pic:pixels.subarray(off+N,off+N+len)})
 }
 off+=N+len
}
const unresolved=rejected.filter(id=>!seen.has(data.evidence[id][0]+data.evidence[id][3]));
fs.writeFileSync(path.join(work,'weak.json'),JSON.stringify(unresolved));
console.log('count',types.map(x=>x.length),'weak',unresolved.length);
if(!sample&&types.slice(1).some((xs,i)=>xs.length<[4100,2800,2300][i]))throw Error('Incomplete source pack');
for(const t of [1,2,3]){
 const xs=types[t].sort((a,b)=>a.id-b.id),n=xs.length;
 if(!n)continue;
 const mean=new Float32Array(lines.dim),inv=new Float32Array(lines.dim);
 for(const x of xs)x.raw.forEach((v,k)=>mean[k]+=v/n);
 for(const x of xs)x.raw.forEach((v,k)=>inv[k]+=(v-mean[k])**2/n);
 inv.forEach((v,k)=>inv[k]=1/Math.max(Math.sqrt(v),.009));
 const header=Buffer.alloc(12);header.write('DAL3');header.writeUInt32LE(n,4);header.writeUInt32LE(lines.dim,8);
 const records=[header,Buffer.from(mean.buffer),Buffer.from(inv.buffer)];
 // Store a separate small drawing preview pack for each type, fetched only on request.
 const pictures=[],order=[];
 let pos=0;
 for(const x of xs){
  const ptr=Buffer.alloc(16);
  ptr.writeUInt32LE(parseInt(x.uid,16));ptr.writeUInt32LE(x.id,4);ptr.writeUInt32LE(pos,8);ptr.writeUInt32LE(x.pic.length,12);
  x.vec=lines.encode(x.raw,mean,inv);
  records.push(ptr,Buffer.from(x.vec.buffer));pictures.push(x.pic);pos+=x.pic.length;
  order.push([x.uid,x.id])
 }
 for(const [name,b]of [['geometry',records],['sheets',pictures]]){
  const buf=Buffer.concat(b);fs.writeFileSync(path.join(docs,name+t+'.bin'),buf);console.log(t,name,buf.length)
 }
 fs.writeFileSync(path.join(work,'order'+t+'.json'),JSON.stringify(order));
 if(sample)continue;
 // Top five, excluding self. Use the exact same distance function as the browser.
 const rank={};
 for(const x of xs){
  const top=[];
  for(const y of xs)if(y!==x){
   const dist=lines.distance(x.vec,y.vec,t);
   if(top.length===5&&top[4][0]<=dist)continue;
   top.push([dist,y.uid]);top.sort((a,b)=>a[0]-b[0]);if(top.length>5)top.pop()
  }
  rank[x.uid]=top.map(a=>a[1])
 }
 fs.writeFileSync(path.join(work,'rank'+t+'.json'),JSON.stringify(rank))
}
