// Plan circulation, on a white-padded 256 px luminance image.
// Only collinear breaks with open space on both sides can become links.
const PlanFlow=(()=>{
 const N=256,size=N*N,dirs=[1,-1,N,-N],clamp=x=>Math.min(1,Math.max(0,x));
 function segment(gray,factor){
  if(gray?.length!==size)throw Error('Plan size');
  const hist=new Uint32Array(256);
  for(const v of gray)hist[v]++;
  function quant(p){let k=size*p;for(let i=0;i<N;i++)if((k-=hist[i])<=0)return i;return 255}
  const white=quant(.92),span=white-quant(.008);
  if(span<14||white<175)return null;
  const cut=white-span*factor,wall=new Uint8Array(size);
  let mass=0;
  for(let y=2;y<254;y++)for(let x=2;x<254;x++){
   const i=y*N+x;
   if(gray[i]<cut){wall[i]=1;mass++}
  }
  if(mass<160||mass>size*.36)return null;
  // Eliminate isolated specks and lettering below the wall scale.
  const queue=new Int32Array(size),mark=new Int32Array(size);
  for(let i=0;i<size;i++)if(wall[i]&&!mark[i]){
   let n=1;queue[0]=i;mark[i]=-1;
   for(let j=0;j<n;j++)for(const step of dirs){
    const k=queue[j]+step;
    if(wall[k]&&!mark[k]){mark[k]=-1;queue[n++]=k}
   }
   if(n<14)for(let j=0;j<n;j++)mark[queue[j]]=wall[queue[j]]=0
  }
  const gates=[];
  // Seal only axis-aligned gaps. Keep each portal and the evidence for it.
  for(let i=512;i<size-512;i++)if(wall[i])for(const step of [1,N]){
   if(wall[i+step])continue;
   const limit=Math.min(13,step===1?253-(i&255):253-(i>>8));
   let len=2;while(len<=limit&&!wall[i+len*step])len++;
   if(len>limit)continue;
   const across=step===1?N:1;
   let l=1,r=1;
   while(l<10&&wall[i-l*step])l++;
   while(r<10&&wall[i+(len+r)*step])r++;
   if(l+r<6||Math.min(l,r)<2)continue;
   for(let j=1;j<len;j++)mark[i+j*step]=-1;
   if(len>=3&&l+r>=9)gates.push([i+Math.floor(len/2)*step,across,len-1,Math.min(l,r)])
  }
  // Flood exterior first. Keep only areas large enough for an interior sample.
  const spaces=[null];
  for(let i=0;i<size;i++)if(!mark[i]){
   const id=spaces.length;
   let n=1,x0=255,x1=0,y0=255,y1=0,sx=0,sy=0;
   mark[i]=id;queue[0]=i;
   for(let j=0;j<n;j++){
    const k=queue[j],x=k&255,y=k>>8;
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);sx+=x;sy+=y;
    for(const step of dirs){
     const h=k+step;
     if(mark[h]!==0||(!x&&step===-1)||(x===255&&step===1))continue;
     mark[h]=id;queue[n++]=h
    }
   }
   const w=x1-x0+1,h=y1-y0+1;
   if(id!==1&&(n<42||Math.min(w,h)<4||n/(w*h)<.28)){spaces.push(null);continue}
   let best=Infinity,k=i;
   for(let j=0;j<n;j++){
    const h=queue[j],v=((h&255)-sx/n)**2+((h>>8)-sy/n)**2;
    if(v<best){best=v;k=h}
   }
   spaces.push({id,x:k&255,y:k>>8,area:n,long:Math.max(w/h,h/w)>=2.65&&n/(w*h)>.5})
  }
  const links=new Map();
  for(const [i,step,gap,support] of gates){
   function side(d){
    for(let j=1;j<=4;j++){
     const k=i+j*d;
     if(wall[k])return null;
     if(mark[k]>0)return spaces[mark[k]]
    }
   }
   const a=side(step),b=side(-step);
   if(!a||!b||a===b)continue;
   const key=Math.min(a.id,b.id)*size+Math.max(a.id,b.id);
   const quality=support+Math.min(gap,5);
   if((links.get(key)?.quality||0)>=quality)continue;
   links.set(key,{a,b,x:i&255,y:i>>8,quality})
  }
  // Outside is a boundary, never a shortcut between distinct interiors.
  let edges=[...links.values()].filter(e=>e.a.id!==1&&e.b.id!==1);
  if(!edges.length||edges.length>160)return null;
  // Retain one connected group. Scattered labels and adjacent drawings
  // must not contribute a series of unrelated pairs to one floor plan.
  const parent=spaces.map((_,i)=>i);
  function root(i){while(parent[i]!==i)i=parent[i];return i}
  for(const {a,b} of edges)parent[root(a.id)]=root(b.id);
  const groups=new Map();
  for(const e of edges){
   const id=root(e.a.id);
   if(!groups.has(id))groups.set(id,{rooms:new Set(),arcs:[]});
   const g=groups.get(id);g.rooms.add(e.a);g.rooms.add(e.b);g.arcs.push(e)
  }
  let best=0,winner=null;
  for(const {rooms,arcs}of groups.values()){
   const sum=[...rooms].reduce((v,a)=>v+a.area,0);
   if(rooms.size<3||sum<620||arcs.length>90)continue;
   const score=Math.sqrt(rooms.size)*Math.log(1+sum/600);
   if(score>best){winner=arcs;best=score}
  }
  if(!winner)return null;
  edges=winner;
  const nodes=[...new Set(edges.flatMap(e=>[e.a,e.b]))];
  if(nodes.length>64)return null;
  const ix=new Map(nodes.map((a,i)=>[a,i])),entrance=new Set();
  for(const {a,b}of links.values())if(a.id===1||b.id===1)entrance.add(a.id===1?b:a);
  return {nodes:nodes.map(a=>[a.x,a.y,a.area,+a.long+2*entrance.has(a)]),
   edges:edges.map(e=>[ix.get(e.a),ix.get(e.b),e.x,e.y])}
 }
 function extract(gray){
  // Use several contrasts because light furniture and swing arcs can seal a gap.
  let best=null,value=0;
  for(const contrast of [.48,.68,.34]){
   const g=segment(gray,contrast);
   if(!g)continue;
   const sum=g.nodes.reduce((s,n)=>s+n[2],0);
   const score=Math.log1p(sum/950)*Math.sqrt(g.nodes.length);
   if(score>value){best=g;value=score}
  }
  return best
 }
 // Compare neighbourhoods, graph distances, hubs, passage shapes and entry depth.
 // Distances are invariant to node order, rotation and reflection.
 function profile(g){
  if(!g)return null;
  const {nodes,edges}=g,n=nodes.length,adj=nodes.map(()=>[]),f=new Float32Array(36);
  for(const [a,b]of edges){adj[a].push(b);adj[b].push(a)}
  let pairs=0,max=0,outer=0,access=0;
  const area=nodes.reduce((s,a)=>s+a[2],0),dist=new Int16Array(n),q=new Uint8Array(n);
  for(let i=0;i<n;i++){
   const k=adj[i].length,elong=nodes[i][3]&1;
   f[Math.min(k,5)-1]+=1/n;
   f[5+Math.min(k,4)-1+4*elong]+=nodes[i][2]/area;
   let entry=Infinity;
   dist.fill(-1);dist[i]=0;q[0]=i;
   let count=1;
   for(let j=0;j<count;j++){
    const a=q[j];
    if(nodes[a][3]&2)entry=Math.min(entry,dist[a]);
    for(const b of adj[a])if(dist[b]<0){
     q[count++]=b;dist[b]=dist[a]+1;
     f[13+Math.min(6,dist[b]-1)]++;pairs++
    }
   }
   max=Math.max(max,count);
   if(isFinite(entry)){f[19+Math.min(3,entry)]++;access++}
   if(nodes[i][3]&2)outer++;
   // One step of neighbourhood refinement. Compare terminal, chain and hub pairs.
   for(const j of adj[i])f[23+3*Math.min(2,k-1)+Math.min(2,adj[j].length-1)]+=1/(2*edges.length)
  }
  for(let i=13;i<19;i++)f[i]/=pairs;
  for(let i=19;i<23;i++)f[i]/=access||1;
  f[32]=max/n;f[33]=Math.log2(n)/6;f[34]=outer/n;f[35]=clamp(edges.length/n);
  return {nodes,edges,f,access,confidence:clamp((edges.length+1)/5)*Math.sqrt(max/n)}
 }
 function distance(a,b){
  if(!a||!b)return null;
  const x=a.f,y=b.f;
  function diff(i,j){let v=0;for(;i<j;i++)v+=Math.abs(x[i]-y[i]);return v}
  const entry=a.access&&b.access ? .05*diff(19,23)+.04*diff(34,35):0;
  return .10*diff(0,5)+.11*diff(5,13)+.10*diff(13,19)+.10*diff(23,32)+.13*diff(32,34)+.06*diff(35,36)+entry
 }
 function pack(rows){
  const bytes=[68,65,70,49];
  for(const [uid,g]of rows){
   const id=parseInt(uid,16);
   bytes.push(id>>>24,(id>>>16)&255,(id>>>8)&255,id&255,g?.nodes.length||0,g?.edges.length||0);
   if(!g)continue;
   for(const [x,y,a,v]of g.nodes)bytes.push(x,y,a>>>8,a&255,v);
   for(const e of g.edges)bytes.push(...e)
  }
  return Uint8Array.from(bytes)
 }
 function attach(index,buf){
  const data=new DataView(buf),results=new Map();
  if(data.getUint32(0)!==0x44414631)throw Error('Plan network');
  for(let i=4;i<data.byteLength;){
   const u=data.getUint32(i).toString(16).padStart(8,'0'),n=data.getUint8(i+4),m=data.getUint8(i+5);
   if(!index.map.has(u)||results.has(u)||n>64||m>90||(!n!==!m))throw Error('Plan keys');
   i+=6;
   const nodes=[],edges=[];
   for(let j=0;j<n;j++,i+=5){
    const area=data.getUint16(i+2);
    if(!area||data.getUint8(i+4)>3)throw Error('Plan space');
    nodes.push([data.getUint8(i),data.getUint8(i+1),area,data.getUint8(i+4)])
   }
   for(let j=0;j<m;j++,i+=4){
    const a=data.getUint8(i),b=data.getUint8(i+1);
    if(a>=n||b>=n||a===b)throw Error('Plan link');
    edges.push([a,b,data.getUint8(i+2),data.getUint8(i+3)])
   }
   results.set(u,n?profile({nodes,edges}):null)
  }
  if(results.size!==index.items.length)throw Error('Missing plans');
  for(const [u,g]of results)index.map.get(u).flow=g
 }
 return {extract,profile,distance,attach,pack}
})();
if(typeof module==='object')module.exports=PlanFlow;