const DrawingStructure=((clean,P,S)=>{
// Geometry cues in centred 256px drawings. A gap suggests a possible
// connection. No room use, accessibility, or circulation is asserted.
function geometry(gray,t){
 const N=128, area=N*N, dark=new Uint8Array(area), result=new Uint8Array(16);
 let mass=0,left=N,right=0,top=N,bottom=0;
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
  const i=y*512+x*2;
  if(Math.min(gray[i],gray[i+1],gray[i+256],gray[i+257])>161)continue;
  dark[y*N+x]=1;mass++;left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
 }
 const width=right-left+1,height=bottom-top+1;
 if(mass<60||width<12||height<8)return result;
 const put=(i,v)=>result[i]=Math.round(255*Math.max(0,Math.min(1,v)));
 if(t===2){
  // Label whitespace components after bridging short wall gaps. Recover
  // candidate connections by tracing across each bridge, including outside.
  const labels=new Int32Array(area),queue=new Int32Array(area);
  const bridges=[],dirs=[1,-1,N,-N];
  for(let i=0;i<area;i++)if(dark[i]){
   labels[i]=-1;
   for(const step of [1,N]){
    if(step===1&&i%N>N-6)continue;
    for(let k=2;k<=5;k++){
     if(dark[i+step])break;
     if(!dark[i+k*step])continue;
     for(let j=1;j<k;j++)labels[i+j*step]=-1;
     bridges.push([i+step*(k>>1),step===1?N:1]);break
    }
   }
  }
  const rooms=[null];
  for(let i=0;i<area;i++)if(!labels[i]){
   const id=rooms.length;
   let a=0,b=1,x0=N,x1=0,y0=N,y1=0;
   queue[0]=i;labels[i]=id;
   while(a<b){
    const pos=queue[a++],x=pos%N,y=pos>>7;
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    for(const delta of dirs){
     const j=pos+delta;
     if(labels[j]!==0||(delta===1&&x===127)||(delta===-1&&!x))continue;
     queue[b++]=j;labels[j]=id
    }
   }
   const w=x1-x0+1,h=y1-y0+1;
   rooms.push({id,b,x0,x1,y0,y1,links:new Set(),long:b>=20&&Math.max(w/h,h/w)>2.7&&b>.42*w*h})
  }
  for(const [i,d] of bridges){
   const side=s=>{for(let k=1;k<=3;k++){const j=i+k*s;if(dark[j])break;if(labels[j]>0)return rooms[labels[j]]}};
   const a=side(d),b=side(-d);
   if(a&&b&&a!==b&&a.b>=14&&b.b>=14){a.links.add(b.id);b.links.add(a.id)}
  }
  const inside=rooms.slice(2).filter(a=>a.b>=14),n=Math.max(1,inside.length),scale=width*height;
  const passages=inside.filter(a=>a.long),outer=inside.filter(a=>a.links.has(1));
  const voids=inside.filter(a=>a.b>.035*scale&&!a.long&&a.x0>left+3&&a.x1<right-3&&a.y0>top+3&&a.y1<bottom-3);
  // Small, densely enclosed, connected cells suggest compact service cores.
  const small=inside.filter(a=>a.b<.024*scale&&!a.long),cores=small.filter(a=>small.some(b=>b!==a&&Math.max(a.x0-b.x1,b.x0-a.x1,a.y0-b.y1,b.y0-a.y1)<5));
  const sum=(list,f)=>list.reduce((s,a)=>s+f(a),0);
  put(0,outer.length/6);put(1,outer.length/n);put(2,sum(outer,a=>+a.long)/Math.max(1,outer.length));
  put(3,sum(outer,a=>a.links.size-1)/12);
  put(4,passages.length/8);put(5,sum(passages,a=>a.b)*4/scale);
  put(6,sum(passages,a=>a.links.size)/12);put(7,Math.max(0,...passages.map(a=>Math.max((a.x1-a.x0)/width,(a.y1-a.y0)/height))));
  put(8,cores.length/n);put(9,cores.length/20);put(10,sum(cores,a=>+passages.some(b=>a.links.has(b.id)))/n);
  put(11,sum(cores,a=>a.b)*5/scale);
  put(12,voids.length/3);put(13,sum(voids,a=>a.b)*2/scale);
  put(14,sum(voids,a=>a.links.size)/8);put(15,sum(voids,a=>+passages.some(b=>a.links.has(b.id)))/3)
 }else{
  const slabs=[],ground=[],runs=new Uint8Array(area);
  for(let y=top;y<=bottom;y++){
   let len=0,total=0;
   for(let x=left;x<=right+1;x++){
    if(dark[y*N+x]){len++;continue}
    if(len>=6){total+=len;runs.fill(1,y*N+x-len,y*N+x)}
    len=0
   }
   if(total<width*.23)continue;
   const prev=slabs.at(-1);
   if(prev&&y-prev.y<4){if(total>prev.total)slabs[slabs.length-1]={y,total}}
   else slabs.push({y,total})
  }
  let skips=0,span=0,widest=0,stairs=0,shafts=0,vertical=0;
  for(let x=left;x<=right;x++){
   let base=0,line=0,longest=0;
   for(let y=bottom;y>=top;y--){
    const k=y*N+x;
    if(!base&&(runs[k]||dark[k]&&dark[k-1]&&dark[k+1]))base=y;
    line=dark[k]?line+1:0;longest=Math.max(line,longest);
    if(!dark[k]||dark[k-N]||dark[k+N]||x+8>right||y+5>bottom)continue;
    for(const sign of [-1,1]){
     let hits=0;
     for(let j=1;j<=4;j++)if(dark[k+2*j+sign*N*j]||dark[k+2*j+1+sign*N*j])hits++;
     if(hits===4)stairs++
    }
   }
   if(base)ground.push(base);
   if(longest>height*.55)shafts++;
   vertical+=longest/height;
   let open=false;
   for(let i=1;i<slabs.length-1;i++){
    const has=j=>runs[slabs[j].y*N+x];
    if(!has(i)&&has(i-1)&&has(i+1)){skips++;open=true}
   }
   span=open?span+1:0;widest=Math.max(widest,span)
  }
  const mean=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length),avg=mean(ground);
  const third=Math.ceil(ground.length/3),diff=ground.slice(1).map((v,i)=>Math.abs(v-ground[i]));
  put(0,Math.abs(mean(ground.slice(0,third))-mean(ground.slice(-third)))/height);
  put(1,mean(ground.map(y=>Math.abs(y-avg)))*4/height);put(2,diff.filter(x=>x>3).length/15);put(3,mean(diff)/4);
  put(4,slabs.length/10);put(5,mean(slabs.map(a=>a.total/width)));put(6,skips/width);put(7,widest/width);
  put(8,shafts/width*6);put(9,vertical/width);put(10,stairs/mass*15);put(11,stairs/width);
  const levels=slabs.slice(1).map((s,i)=>s.y-slabs[i].y);
  put(12,Math.max(0,...levels)/height);put(13,mean(levels)/height);
  put(14,ground.length/width);put(15,height/width)
 }
 return result
}
function features(q,x,t,base){
 const a=q.structure,b=x.structure,m=engine(t).dim;
 const diff=(v,w,j,k)=>{let sum=0;for(let i=j;i<k;i++)sum+=Math.abs(v[i]-w[i]);return sum/(k-j)};
 const v=engine(t).distance(a.subarray(0,m),b.subarray(0,m))??.20;
 const f=[base,v];
 for(let i=m;i<m+16;i+=4)f.push(diff(a,b,i,i+4)/255);
 const sig=q.signals&&x.signals&&q.signals.some(Boolean)&&x.signals.some(Boolean);
 f.push(sig?diff(q.signals,x.signals,0,t===2?10:16)/36:1,
        sig?diff(q.signals,x.signals,16,80)/36:.7,
        q.graph&&x.graph?diff(q.graph,x.graph,0,24)/255:.16,
        x.uncertainty??.5);
 return f
}
 function engine(t){return t===2?P:t===3?S:null}
 function extract(gray,t){
  const model=engine(t);
  if(!model||!gray)return null;
  const cropped=clean.normalize(gray,t);
  const out=new Uint8Array(model.dim+16);
  if(cropped.quality){
   out.set(model.extract(cropped.gray));
   out.set(geometry(cropped.gray,t),model.dim)
  }
  return out
 }
 function adjust(q,x,t){
  if(!q?.structure||!x?.structure||t===1)return 0;
  const m=engine(t).dim,d=engine(t).distance(q.structure.subarray(0,m),x.structure.subarray(0,m));
  return d==null?0:(d-.20)*(t===2?1:.75)
 }
 // Positive pairwise ranking coefficients and training means, by drawing type.
 const params={"2":[[0.6044084,0.029519,0.01,0.0115078,0.01,0.0283799,0.0857471,0.2633096,0.1793022,0.0618436],[0.8911105,0.203104,0.2332954,0.1076647,0.2084863,0.1134327,0.8698648,0.5753655,0.1326455,0.1886144]],"3":[[0.4884046,0.4756839,0.0110744,0.01,0.01,0.073914,0.0648612,0.4370467,0.0,0.0299022],[0.8709219,0.1763898,0.1798556,0.163983,0.1510013,0.1089275,0.9104931,0.5676071,0.1433635,0.0711791]]};
 function rerank(q,x,t,base){
  if(!params[t]||!q?.structure?.some(Boolean)||!x?.structure?.some(Boolean))return base;
  const [weights,means]=params[t],f=features(q,x,t,base);
  let value=means[0];
  for(let i=0;i<f.length;i++){
   if((i===6||i===7)&&(!q.signals?.some(Boolean)||!x.signals?.some(Boolean)))continue;
   if(i===9&&!x.signals?.some(Boolean))continue;
   value+=weights[i]*(f[i]-means[i])
  }
  return Math.max(.001,value)
 }
 function attach(pack,buffer,t){
  const model=engine(t),v=new DataView(buffer),n=pack.items.length;
  if(!model||v.getUint32(0)!==0x44413953||v.getUint8(4)!==t||v.getUint8(5)!==(model.dim+16)||
     v.getUint32(6,true)!==n||buffer.byteLength!==10+n*(4+(model.dim+16)))throw Error('Structure index');
  const all=new Map();
  for(let p=10;p<buffer.byteLength;p+=4+(model.dim+16)){
   const key=v.getUint32(p,true).toString(16).padStart(8,'0');
   if(!pack.map.has(key)||all.has(key))throw Error('Structure reference');
   all.set(key,new Uint8Array(buffer,p+4,(model.dim+16)))
  }
  for(const [u,desc]of all)pack.map.get(u).structure=desc;
  return pack
 }
 return {attach,extract,adjust,rerank}
})(typeof module==='object'?require('./clean.js'):DrawingClean,typeof module==='object'?require('./plan.js'):Plan9,typeof module==='object'?require('./section.js'):Section9);
if(typeof module==='object')module.exports=DrawingStructure;
