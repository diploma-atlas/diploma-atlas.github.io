// Same line descriptor for the offline index and the local browser query.
// Coordinates describe ink, never inferred rooms, programmes or actual circulation.
const AtlasLines=(()=>{
 const size=160, dim=146, ends=[0,49,81,113,137,146];
 const empty=n=>new Float64Array(n);
 function profile(a){
  const peaks=[];
  let avg=0;
  for(const x of a)avg+=x/a.length;
  let energy=0;
  for(let i=0;i<a.length;i++){a[i]-=avg;energy+=a[i]*a[i]}
  for(let lag=2;lag<=24;lag+=2){
   let s=0;
   for(let i=0;i<a.length-lag;i++)s+=a[i]*a[i+lag];
   peaks.push(Math.max(-.5,Math.min(1,s/(energy||1))))
  }
  return peaks
 }
 function extract(g){
  if(g.length!==size*size)throw Error('도면 크기를 확인해 주세요.');
  const n=size,edges=empty(n*n),xs=empty(n),ys=empty(n);
  let sum=0;
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=y*n+x, dx=g[i+1]-g[i-1],dy=g[i+n]-g[i-n];
   const v=Math.max(0,Math.min(150,Math.abs(dx)+Math.abs(dy)-9));
   edges[i]=v;xs[x]+=v;ys[y]+=v;sum+=v
  }
  if(sum<4500)return null;
  const tail=(a,sign)=>{
   let i=sign>0?0:n-1,b=0;
   while(i>=0&&i<n&&(b+=a[i])<sum*.018)i+=sign;
   return i
  };
  const left=tail(xs,1),top=tail(ys,1),w=tail(xs,-1)-left+1,h=tail(ys,-1)-top+1;
  if(Math.min(w,h)<4)return null;
  const grid=empty(49),dir=empty(32),proj=empty(32),px=empty(64),py=empty(64);
  let mass=0,mid=0,hori=0,vert=0,cx=0,cy=0,diagonal=0;
  for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
   const i=y*n+x,s=edges[i];if(!s)continue;
   const u=(x-left+.5)/w,v=(y-top+.5)/h;
   const a=Math.abs(g[i+1]-g[i-1]),b=Math.abs(g[i+n]-g[i-n]);
   const hv=a/(a+b),t=4*(v*4|0)+(u*4|0);
   dir[t]+=hv*s;dir[t+16]+=(1-hv)*s;
   grid[7*(v*7|0)+(u*7|0)]+=s;
   proj[u*16|0]+=s;proj[16+(v*16|0)]+=s;
   px[u*64|0]+=s;py[v*64|0]+=s;
   cx+=u*s;cy+=v*s;mass+=s;
   if(Math.max(Math.abs(u-.5),Math.abs(v-.5))<.21)mid+=s;
   if(hv>.76)vert+=s;else if(hv<.24)hori+=s;else diagonal+=s
  }
  if(mass<3800)return null;
  const norm=a=>Array.from(a,x=>Math.sqrt(x/mass));
  const occupied=grid.filter(s=>s>mass/115).length/49;
  return [...norm(grid),...norm(dir),...norm(proj),...profile(px),...profile(py),
    Math.log(w/h),mid/mass,hori/mass,vert/mass,diagonal/mass,cx/mass,cy/mass,occupied,
    Math.log(1+mass/(w*h))]
 }
 function encode(raw,mean,inv){
  const out=new Int8Array(dim);
  for(let i=0;i<dim;i++)out[i]=Math.round(Math.max(-126,Math.min(126,(raw[i]-mean[i])*inv[i]*40)));
  return out
 }
 const weights=[null,[.39,.18,.13,.08,.22],[.29,.23,.18,.11,.19],[.18,.15,.27,.14,.26]];
 function distance(a,b,t,parts){
  let s=0;
  for(let j=0;j<5;j++){
   let g=0;
   for(let k=ends[j];k<ends[j+1];k++){const e=a[k]-b[k];g+=Math.min(e*e,19500)}
   g/=ends[j+1]-ends[j];
   if(parts)parts.push(g);
   s+=g*weights[t][j]
  }
  return s
 }
 return {size,dim,extract,encode,distance}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=AtlasLines;
