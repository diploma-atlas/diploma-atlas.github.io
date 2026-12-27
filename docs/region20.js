// Regional reference search. Only public drawings are indexed. User pixels stay local.
(function(){
'use strict';
const K=40, ROW=4+K, MAGIC=0x20415244, clip=x=>Math.max(0,Math.min(1,x));
const names=['wall','room','column','stair','core'];
function boxOf(b){
 if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite))throw Error('Invalid region');
 const [x,y,w,h]=b;return [clip(x),clip(y),clip(x+w)-clip(x),clip(y+h)-clip(y)]
}
function image(canvas){
 const s=Math.min(384/Math.max(canvas.width,canvas.height),1),c=document.createElement('canvas');
 const w=c.width=Math.max(1,Math.round(canvas.width*s)),h=c.height=Math.max(1,Math.round(canvas.height*s));
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,w,h);
 const data=g.getImageData(0,0,w,h).data,gray=new Uint8ClampedArray(w*h);
 for(let i=0;i<gray.length;i++)gray[i]=.299*data[4*i]+.587*data[4*i+1]+.114*data[4*i+2];
 return {gray,w,h}
}
function features(gray,w,h,t){
 const parts=globalThis.AtlasParts20.detect(gray,w,h,+t);
 const hist=new Uint32Array(256);
 for(let x of gray)hist[x]++;
 function pos(p){let k=p*w*h,i=0;while(i<255&&(k-=hist[i])>0)i++;return i}
 if(pos(.60)<100){gray=gray.map(x=>255-x);hist.fill(0);for(let v of gray)hist[v]++}
 const high=pos(.88),low=pos(.02),offset=Math.max(9,(high-low)*.13);
 // Weighted ink and oriented edges in integral images.
 const stride=w+1,L=stride*(h+1),S=Array.from({length:5},()=>new Float32Array(L));
 let x0=w,y0=h,x1=0,y1=0;
 const scale=1/Math.max(high-low,46),r=new Float64Array(5);
 for(let y=0;y<h;y++){
  r.fill(0);
  for(let x=0;x<w;x++){
   let i=y*w+x,j=(y+1)*stride+x+1;
   const ink=clip((high-offset-gray[i])*scale*1.18);
   if(ink>.22){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
   r[0]+=ink;
   if(y&&x&&y<h-1&&x<w-1){
    let dx=gray[i+1]-gray[i-1],dy=gray[i+w]-gray[i-w],a=Math.abs(dx),b=Math.abs(dy);
    r[a>2.2*b?1:b>2.2*a?2:dx*dy>0?3:4]+=clip((a+b-12)*scale);
   }
   for(let k=0;k<5;k++)S[k][j]=S[k][j-stride]+r[k]
  }
 }
 const bounds=x0<x1&&y0<y1?[x0/w,y0/h,(x1-x0+1)/w,(y1-y0+1)/h]:[0,0,1,1];
 function vec(box){
  let [x,y,b,d]=boxOf(box),X=Math.round(x*w),Y=Math.round(y*h),W=Math.round((x+b)*w)-X,H=Math.round((y+d)*h)-Y;
  if(W<12||H<12)return null;
  function rect(k,i=0,j=0,N=1){
   const a=X+Math.round(i*W/N),c=X+Math.round((i+1)*W/N),u=stride*(Y+Math.round(j*H/N)),v=stride*(Y+Math.round((j+1)*H/N)),z=S[k];
   return Math.max(0,z[v+c]-z[v+a]-z[u+c]+z[u+a])
  }
  const mass=rect(0),density=mass/(W*H);
  if(mass<12||density<.006||density>.72)return null;
  let out=new Uint8Array(K);
  for(let i=0;i<16;i++)out[i]=Math.min(255,Math.round(113*Math.sqrt(rect(0,i%4,i>>2,4)*16/mass)));
  let total=0;
  for(let i=1;i<=4;i++)total+=rect(i);
  if(total<10)return null;
  for(let i=0;i<4;i++){
   let s=0,ar=[];
   for(let k=1;k<=4;k++){let v=rect(k,i%2,i>>1,2);ar.push(v);s+=v}
   for(let j=0;j<4;j++)out[16+i*4+j]=Math.round(255*ar[j]/(s+total*.02))
  }
  out[32]=Math.round(clip(.5+Math.log2(W/H)/7)*255);
  out[33]=Math.round(clip(Math.sqrt(density)*1.45)*255);
  out[34]=Math.round(clip(total/(W*H))*255);
  const counts=[0,0,0,0,0];
  for(let f of parts){
   const [l,u,r,g]=f.box;
   if(Math.min(l+r,x+b)-Math.max(l,x)<r*.42||Math.min(u+g,y+d)-Math.max(u,y)<g*.42)continue;
   counts[names.indexOf(f.kind)]++
  }
  for(let j=0;j<5;j++)out[35+j]=Math.round(220*(1-Math.exp(-counts[j]/[6,4,4,1.5,1.5][j])));
  return out
 }
 return {parts,bounds,vec}
}
function patches(gray,w,h,t){
 const f=features(gray,w,h,t),[x,y,W,H]=f.bounds,out=[],seen=new Set();
 function add(box){
  const area=box.map(v=>Math.round(clip(v)*255)),key=area.join(',');
  if(seen.has(key))return;seen.add(key);
  const v=f.vec(area.map(x=>x/255));if(v)out.push([...area,...v])
 }
 function grid(a,b,n,m){
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)add([x+W*(1-a)*i/(n-1),y+H*(1-b)*j/(m-1),W*a,H*b])
 }
 add(f.bounds);
 grid(.54,.54,3,3);grid(.34,.38,4,3);
 if(+t===3)grid(.28,.94,5,2);else grid(.36,.72,4,2);
 grid(.72,.36,2,3);
 // Look for small passages or cores, as well as broad sliding windows.
 for(const p of f.parts.filter(v=>v.kind==='core'||v.kind==='stair').slice(0,4)){
  let [l,u,r,g]=p.box,a=Math.min(1,Math.max(.18,r*3)),b=Math.min(1,Math.max(.18,g*3));
  add([Math.max(0,Math.min(1-a,l+r/2-a/2)),Math.max(0,Math.min(1-b,u+g/2-b/2)),a,b])
 }
 return out
}
function decode(buffer,t){
 const bytes=new Uint8Array(buffer),header=new DataView(buffer);
 if(header.getUint32(0,true)!==MAGIC||header.getUint32(4,true)!==+t)throw Error('Wrong regional data');
 let n=header.getUint32(8,true),pos=12,rows=[];
 for(let i=0;i<n;i++){
  const uid=header.getUint32(pos,true).toString(16).padStart(8,'0'),count=bytes[pos+4];pos+=5;
  rows.push({uid,start:pos,end:pos+ROW*count});pos+=ROW*count
 }
 if(pos!==bytes.length)throw Error('Invalid regional data');
 return {bytes,rows}
}
const weights=Array.from({length:K},(_,i)=>i<16?1:i<32?1.5:[4.2,3,1.5,1.0,1.3,1.25,1.4,1.3][i-32]);
function match(index,v,uid){
 if(!v)return [];
 let {bytes,rows}=index,arr=[];
 for(let row of rows){
  if(row.uid===uid)continue;
  let best=Infinity,win=-1;
  for(let j=row.start;j<row.end;j+=ROW){
   let p=j+4,d=0;
   for(let k=0;k<K;k++)d+=weights[k]*Math.abs(bytes[p+k]-v[k]);
   if(d<best){win=j;best=d}
  }
  if(win>=0)arr.push({uid:row.uid,d:best,win})
 }
 arr.sort((a,b)=>a.d-b.d);
 return arr.slice(0,5).map(a=>({uid:a.uid,box:[0,1,2,3].map(i=>bytes[a.win+i]/255)}))
}
const cache={},whole={};
async function search(canvas,t,box,uid){
 if(![2,3].includes(+t))return [];
 const {gray,w,h}=image(canvas),v=features(gray,w,h,t).vec(box);if(!v)return [];
 const index=await (cache[t]??=fetch('./patch20-'+t+'.bin').then(r=>{if(!r.ok)throw Error('No regional data');return r.arrayBuffer()}).then(b=>decode(b,t)).catch(err=>{delete cache[t];throw err}));
 const local=match(index,v,uid);
 if(!uid)return local;
 const prior=await (whole[t]??=fetch('./explore19-'+t+'.json').then(r=>{if(!r.ok)throw Error('Missing whole drawing index');return r.json()}).catch(()=>{delete whole[t];return null}));
 const ids=prior?.queries?.[uid]?.all;
 if(!ids?.length)return local;
 const keep=new Set(ids),other=match({rows:index.rows.filter(r=>keep.has(r.uid)),bytes:index.bytes},v,uid);
 const order=[other[0],local[0],other[1],local[1],local[2],...local,...other];
 return [...new Map(order.filter(Boolean).map(row=>[row.uid,row])).values()].slice(0,5)
}
function parts(canvas,t){const {gray,w,h}=image(canvas);return features(gray,w,h,t).parts}
globalThis.AtlasRegion20={parts,search,patches,features,decode,match,MAGIC};
})();
