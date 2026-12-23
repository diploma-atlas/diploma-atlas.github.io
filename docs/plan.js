// Floor-plan topology in a 256 px, centred, white-padded raster.
// Closed gaps and proximity indicate layout, never confirmed doors or room uses.
const Plan9=(()=>{
 const dim=64,N=128,S=130,L=S*S,dirs=[1,-1,S,-S];
 const clamp=v=>Math.min(1,Math.max(0,v));
 const aspect=(xx,xy,yy)=>{
  const sum=xx+yy,d=Math.hypot(xx-yy,2*xy);
  return sum>0?Math.sqrt(clamp((sum-d)/(sum+d))):1
 };
 function extract(gray){
  if(!gray||gray.length!==65536)throw Error('Expected 256 by 256 pixels');
  const out=new Uint8Array(dim),hist=new Uint32Array(256);
  for(let i=0;i<gray.length;i++)hist[gray[i]]++;
  const percentile=q=>{let k=q*65536;for(let i=0;i<256;i++)if((k-=hist[i])<=0)return i;return 255};
  const bg=percentile(.94),range=bg-percentile(.007);
  if(range<9||bg<118)return out;
  const dark=new Uint8Array(L),white=new Uint8Array(L),ink=new Uint8Array(L);
  // Peak ink plus a local contrast test keeps internal walls in shaded plans.
  for(let y=1;y<=N;y++)for(let x=1,i=y*S+1;x<=N;x++,i++){
   const k=(y-1)*512+2*x-2;
   dark[i]=Math.min(gray[k],gray[k+1],gray[k+256],gray[k+257]);
   white[i]=Math.max(gray[k],gray[k+1],gray[k+256],gray[k+257])
  }
  let amount=0;
  for(let y=1;y<=N;y++)for(let x=1,i=y*S+1;x<=N;x++,i++){
   const local=Math.max(white[i],white[i-1],white[i+1],white[i-S],white[i+S]);
   const v=Math.min(local-dark[i],bg-dark[i]);
   ink[i]=Math.round(255*clamp(v/range));
   amount+=+(ink[i]>=111)
  }
  if(amount<85||amount>8400)return out;
  const queue=new Int32Array(L),label=new Int32Array(L),depth=new Uint8Array(L);
  // Narrow and broad gap closures capture drawings with differing line weights.
  function measure(band){
   const min=band?103:157;
   let n=0;
   label.fill(0);depth.fill(0);
   for(let i=S+1;i<L-S-1;i++)if(ink[i]>=min){
    label[i]=-1;n++
   }
   if(n<55||n>9200)return;
   const cells=[null];
   // Seal one-cell gaps without filling longer passages.
   for(let y=1;y<=N;y++)for(let x=1,i=y*S+1;x<=N;x++,i++){
    if(!label[i]&&((ink[i-1]>=min&&ink[i+1]>=min)||(ink[i-S]>=min&&ink[i+S]>=min)))label[i]=-1
   }
   if(band){
    for(let i=S+1;i<L-S-1;i++)if(!label[i]&&
     (label[i-1]===-1||label[i+1]===-1||label[i-S]===-1||label[i+S]===-1))label[i]=-2
   }
   for(let x=0;x<S;x++)label[x]=label[L-1-x]=-2;
   for(let y=1;y<=N;y++)label[y*S]=label[y*S+S-1]=-2;
   let area=0;
   for(let i=S+1;i<L-S-1;i++){
    if(label[i])continue;
    let size=1,edge=false,sx=0,sy=0,xx=0,xy=0,yy=0,perimeter=0;
    queue[0]=i;label[i]=-3;
    for(let k=0;k<size;k++){
     const j=queue[k],x=j%S,y=j/S|0;
     if(x===1||x===N||y===1||y===N)edge=true;
     sx+=x;sy+=y;xx+=x*x;xy+=x*y;yy+=y*y;
     for(let h=0;h<4;h++){
      const p=j+dirs[h],v=label[p];
      if(!v){label[p]=-3;queue[size++]=p}
      else if(v!==-3)perimeter++
     }
    }
    if(edge||size<(band?8:13))continue;
    const x=sx/size,y=sy/size;
    const ratio=aspect(xx/size-x*x,xy/size-x*y,yy/size-y*y);
    if(ratio<.065||size>14900)continue;
    const id=cells.length;
    cells.push({x,y,a:size,r:ratio,fill:Math.min(1,16*size/(perimeter*perimeter)),adj:new Set()});
    area+=size;
    for(let k=0;k<size;k++)label[queue[k]]=id
   }
   if(cells.length<3||area<92)return;
   // Limited simultaneous expansion through drawn boundaries. Broad gap
   // closure needs two extra pixels to recover the original spacing.
   let tail=0;
   for(let i=S+1;i<L-S-1;i++)if(label[i]>0)queue[tail++]=i;
   const reach=band?6:4;
   for(let k=0;k<tail;k++){
    const i=queue[k],id=label[i];
    for(let h=0;h<4;h++){
     const j=i+dirs[h],v=label[j];
     if(v===id)continue;
     if(v>0){
      if(depth[i]+depth[j]<=reach){cells[id].adj.add(v);cells[v].adj.add(id)}
     }else if(depth[i]<reach/2&&j>S&&j<L-S&&j%S>0&&j%S<S-1){
      label[j]=id;depth[j]=depth[i]+1;queue[tail++]=j
     }
    }
   }
   let cx=0,cy=0,xx=0,xy=0,yy=0,links=0,peak=0,ends=0,chains=0,hub=0,isolated=0,
    corridor=0,slim=0,repeat=0,solid=0,ratio=0,big=0,small=0;
   const sorted=cells.slice(1).sort((a,b)=>b.a-a.a),m=sorted.length;
   const first=sorted[0],second=sorted[1];
   for(const c of sorted){
    const share=c.a/area,d=c.adj.size;
    cx+=share*c.x;cy+=share*c.y;
    xx+=share*c.x*c.x;xy+=share*c.x*c.y;yy+=share*c.y*c.y;
    links+=d;peak=Math.max(peak,d);
    if(d===0)isolated+=share;
    if(d===1)ends++;else if(d===2)chains++;else if(d>=3)hub+=share;
    if(c.r<.32){slim+=share;if(d>=2)corridor+=share}
    for(const j of c.adj)if(Math.min(c.a,cells[j].a)>.68*Math.max(c.a,cells[j].a))repeat++;
    solid+=share*c.fill;ratio+=share*c.r;
    if(share>.17)big+=share;
    if(share<.04)small+=share
   }
   const ax=xx-cx*cx,ay=yy-cy*cy,rad=Math.sqrt(Math.max(1,ax+ay));
   const r=c=>Math.hypot(c.x-cx,c.y-cy)/rad;
   let core=0,outer=0,poles=0,largestNeighbors=0;
   for(const c of sorted){
    const k=r(c);
    if(k<.55)core+=c.a/area;
    if(k>1.25)outer+=c.a/area;
    if(k<.85&&c.adj.size>=3)poles+=c.a/area
   }
   for(const i of first.adj)largestNeighbors+=cells[i].a/area;
   const confidence=Math.min(1,area/500)*Math.min(1,(m+1)/5)*Math.min(1,n/220);
   const v=[confidence,Math.log1p(m)/4.5,Math.sqrt(area)/110,aspect(ax,xy-cx*cy,ay),
    first.a/area,second.a/first.a,first.r,1-r(first)/2,first.fill,first.adj.size/7,
    largestNeighbors,second.r,slim,corridor,ratio,solid,links/m/4,peak/9,ends/m,chains/m,
    hub,isolated,repeat/(links||1),core,outer,poles,big,small,rad/48,
    Math.hypot(first.x-second.x,first.y-second.y)/rad/3,
    Math.log1p(area/m)/7,first.adj.size/(m-1)];
   for(let i=0;i<32;i++)out[band*32+i]=Math.round(255*clamp(v[i]))
  }
  measure(0);measure(1);
  if(!out[0]&&out[32])out.copyWithin(0,32);
  if(!out[32]&&out[0])out.copyWithin(32,0,32);
  if(Math.max(out[0],out[32])<55)out.fill(0);
  return out
 }
 function distance(a,b){
  if(a?.length!==dim||b?.length!==dim||!a[0]||!b[0])return null;
  let num=0,den=0;
  for(let k=0;k<64;k+=32){
   const confidence=Math.min(a[k],b[k]);
   for(let i=k+1;i<k+32;i++)num+=Math.abs(a[i]-b[i])*confidence;
   den+=confidence*31*255
  }
  return den?num/den:null
 }
 return {extract,distance,dim}
})();
if(typeof module==='object')module.exports=Plan9;
