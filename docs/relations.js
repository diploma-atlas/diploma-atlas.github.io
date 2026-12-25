const RouteModel=typeof module==='object'?require('./flow.js'):PlanFlow;
// Drawing cues at a fixed scale. Enclosed white regions are geometric hints,
// never assumed to represent rooms or traversable doors.
const DrawingStructureAPI=typeof module==='object'?require('./structure.js'):DrawingStructure;
const DrawingRelations=(()=>{
 const dim=24, names=['','광역 지도','분석도','복합 도판','판독 보류'];
 function describe(gray,t){
  const N=80,S=N+2,L=S*S,wall=new Uint8Array(L),tag=new Int32Array(L),count=new Uint32Array(256);
  for(const g of gray)count[g]++;
  function quantile(q){let a=gray.length*q;for(let i=0;i<256;i++)if((a-=count[i])<=0)return i;return 255}
  const bg=quantile(.95),dark=quantile(.02),out=new Uint8Array(dim);
  if(bg-dark<8)return out;
  let threshold=bg-(bg-dark)*.64;
  const rows=new Float64Array(N),cols=new Float64Array(N);
  let total=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=320*y+2*x;
   if(Math.min(gray[i],gray[i+1],gray[i+160],gray[i+161])>threshold)continue;
   wall[(y+1)*S+x+1]=1;rows[y]++;cols[x]++;total++
  }
  if(total<22||total>5350)return out;
  const regions=[null],queue=new Int32Array(L),moves=[1,-1,S,-S];
  for(let y=1;y<=N;y++)for(let x=1;x<=N;x++){
   const i=y*S+x;if(wall[i]||tag[i])continue;
   let end=1,left=x,right=x,top=y,bottom=y;tag[i]=-1;queue[0]=i;
   for(let a=0;a<end;a++){
    const j=queue[a],u=j%S,v=j/S|0;
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
    for(const m of moves){
     const f=j+m;if(wall[f]||tag[f]||f<=S||f>=S*(N+1)||f%S===0||f%S===N+1)continue;
     tag[f]=-1;queue[end++]=f
    }
   }
   if(left===1||top===1||right===N||bottom===N||end<8)continue;
   const id=regions.length,w=right-left+1,h=bottom-top+1;
   regions.push({size:end,ratio:Math.min(h,w)/Math.max(h,w),x:(left+right)/2,y:(top+bottom)/2,near:new Set()});
   for(let a=0;a<end;a++)tag[queue[a]]=id
  }
  // Link interiors only when separated by a thin drawn boundary.
  for(let i=S+1;i<S*(N+1);i++){
   const a=tag[i];if(a<=0)continue;
   for(const step of [1,S]){
    if(!wall[i+step])continue;
    let j=i+2*step;while(wall[j]&&j-i<=3*step)j+=step;
    const b=tag[j];if(b>0&&b!==a){regions[a].near.add(b);regions[b].near.add(a)}
   }
  }
  const cells=regions.slice(1).sort((a,b)=>b.size-a.size),large=cells[0],n=cells.length||1;
  let area=0,strips=0,junctions=0,links=0,inner=0,periphery=0;
  for(const c of cells){
   area+=c.size;links+=c.near.size;
   if(c.ratio<.33)strips+=c.size;
   if(c.near.size>=3)junctions++;
   if(Math.hypot(c.x-40,c.y-40)<17)inner+=c.size;else periphery+=c.size
  }
  function rhythm(lines){
   const peaks=[];
   for(let i=1;i<N-1;i++)if(lines[i]>total/N*1.42&&lines[i]>=lines[i-1]&&lines[i]>lines[i+1]&&i-(peaks.at(-1)??-5)>=3)peaks.push(i);
   const gaps=peaks.slice(1).map((v,i)=>v-peaks[i]),avg=gaps.reduce((s,v)=>s+v,0)/(gaps.length||1);
   return [Math.min(1,peaks.length/10),Math.max(...lines)/N,gaps.length>=2?1/(1+gaps.reduce((s,g)=>s+Math.abs(g-avg),0)/gaps.length/avg):0,avg/N]
  }
  let r=rhythm(rows),c=rhythm(cols);
  if(t!==3&&r[1]<c[1])[r,c]=[c,r];
  const values=[Math.log1p(cells.length)/4.4,area/6400,strips/(area||1),junctions/n,
   links/n/4,(large?.near.size||0)/8,(large?.size||0)/(area||1),large?.ratio||0,
   large?1-Math.hypot(large.x-40,large.y-40)/57:0,inner/900,periphery/5500,(cells[1]?.size||0)/(large?.size||1),
   ...r,...c,...[0,1,2,3].map(i=>rows.slice(i*20,i*20+20).reduce((s,v)=>s+v,0)/total)];
  return Uint8Array.from(values,v=>Math.round(Math.min(1,Math.max(0,v))*255))
 }
 function distance(a,b,t){
  if(!a?.some(Boolean)||!b?.some(Boolean))return null;
  let delta=0;
  for(let i=0;i<dim;i++)delta+=Math.abs(a[i]-b[i])*(t===3?(i<12?.45:1.55):1);
  return delta/(255*dim)
 }
 function attach(pack,buffer,t){
  const view=new DataView(buffer);let i=9;
  if(view.getUint32(0)!==0x44415237||view.getUint32(4,true)!==pack.items.length||view.getUint8(8)!==t)throw Error('Relation index');
  const rows=[];
  for(const x of pack.items){
   const u=view.getUint32(i,true).toString(16).padStart(8,'0'),flag=view.getUint8(i+4),start=view.getUint32(i+5,true),size=view.getUint32(i+9,true);
   if(x.u!==u||flag>=names.length)throw Error('Drawing reference');
   const row={flag,hdStart:start,hdSize:size,graph:new Uint8Array(buffer,i+13,dim)};i+=13+dim;
   if(size){row.vec=new Int8Array(buffer,i,146);row.shape=new Uint8Array(buffer,i+146,32);i+=178}
   rows.push(row)
  }
  if(i!==buffer.byteLength)throw Error('Relation length');
  pack.items.forEach((x,j)=>Object.assign(x,rows[j]));return pack
 }
 function visual(raw,q,x,t,mode,part){
  if(part||!['all','space'].includes(mode))return raw;
  const d=distance(q.graph,x.graph,t);
  return d==null?raw:raw+(mode==='space'?.48:.18)*d
 }
 // Weight specific design operations above broad themes.
 // Quantized visual embeddings, architectural concept contrasts and
 // uncertainty inferred from the original drawing. No user images leave the browser.
 function rooms(pack,buffer,t){
  const v=new DataView(buffer),n=pack.items.length;
  if(v.getUint32(0)!==0x524d5338||buffer.byteLength!==4+85*n)throw Error('Space model');
  const refs=[];
  for(let i=4;i<buffer.byteLength;i+=85){
   const x=pack.map.get(v.getUint32(i,true).toString(16).padStart(8,'0'));
   if(!x||x.t!==t)throw Error('Space reference');
   refs.push([x,new Int8Array(buffer,i+4,80),v.getUint8(i+84)/255])
  }
  if(new Set(refs.map(r=>r[0])).size!==n)throw Error('Duplicate space');
  for(const [x,signals,uncertainty]of refs)Object.assign(x,{signals,uncertainty});
  return pack
 }
 function context(q,x,t){
  if(!q.signals||!x.signals||t===1)return 0;
  // Cropped panels have no independent semantic vector. Use geometric evidence only.
  if(!q.signals.some(Boolean)||!x.signals.some(Boolean))return .16+.212*(distance(q.graph,x.graph,t)??.23);
  let cue=0,embedding=0;
  const n=t===3?16:10;
  for(let i=0;i<n;i++)cue+=Math.abs(q.signals[i]-x.signals[i]);
  for(let i=16;i<80;i++)embedding+=(q.signals[i]-x.signals[i])**2;
  return .07*cue/(36*n)+.06*Math.sqrt(embedding)/180+.212*(distance(q.graph,x.graph,t)??.23)+.018*x.uncertainty
 }
 function method(keys,tags){
  if(!keys.length)return 0;
  const w=k=>k[0]==='O'?3:k[0]==='S'?2:1;
  let hit=0,sum=0,other=0;
  for(const k of keys){sum+=w(k);if(tags.includes(k))hit+=w(k)}
  for(const k of tags)if('OSR'.includes(k[0])&&!keys.includes(k))other+=w(k);
  return hit/(sum+.12*other)
 }
 function rank(pool,q,t,mode,sort,wishes,tags,fusion){
  const network=sort==='flow'&&t===2&&mode!=='method'&&q?.flow;
  const learned=sort==='learned'||sort==='flow';
  const structure=(learned||sort==='structure')&&mode!=='method'&&t!==1;
  if(structure)sort='all';
  const ops=wishes.filter(k=>k[0]==='O');
  const candidates=pool.map(x=>{
   const label=tags(x.u),matches=wishes.filter(k=>label.includes(k));
   const v=q&&mode!=='method'?fusion.score(q,x,t,sort):{score:0,hit:x};
   const base=q?visual(v.score,q,v.hit,t,sort,v.hit!==x)+(mode!=='method'&&['all','space'].includes(sort)?context(q,x,t):0):0;
   const initial=structure&&q?(learned?DrawingStructureAPI.rerank(q,x,t,base):base+DrawingStructureAPI.adjust(q,x,t)):base;
   // Only one connected group is represented, so cap graph influence.
   const delta=network?RouteModel.distance(q.flow,x.flow):null;
   // A missing or weak graph must never exclude a candidate.
   const dist=delta==null?initial:initial-.085*Math.min(q.flow.confidence,x.flow.confidence)*Math.max(0,1-delta/.46);
   const semantic=method(wishes,label);
   return {u:x.u,t,kind:x.kind,flag:x.flag,region:x.region,box:v.hit.box,hit:v.hit,matches,dist,semantic,
    same:ops.some(k=>label.includes(k)),score:mode==='method'?-semantic:fusion.combine(dist,matches.length,wishes.length)}
  });
  if(mode==='both'){
   const n=Math.ceil(candidates.length/10);
   return candidates.sort((a,b)=>a.dist-b.dist).slice(0,n).filter(x=>x.same).sort((a,b)=>a.score-b.score)
  }
  return candidates.filter(x=>mode!=='method'||x.same).sort((a,b)=>a.score-b.score)
 }
 return {rooms,context,rank,dim,describe,distance,attach,visual,method,names}
})();
if(typeof module==='object')module.exports=DrawingRelations;
