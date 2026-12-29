// Drawing search and comparison. Only pre-built catalogue assets are requested.
// Mass distribution inside the ink bounds, independently of page margins.
// A descriptor never includes file names, text or the user's pixels.
// 160px line drawing descriptor. Proxies capture geometry at thumbnail scale.
// A graph vertex is a free-space core. An edge is a narrow unblocked passage.
// These are not asserted to be surveyed rooms or confirmed structural elements.
const Geometry16=(()=>{
 const N=160,L=N*N,D=[-1,1,-N,N],dim=192;
 function describe(gray,t){
  const out=new Uint8Array(dim),p=t===2;
  if(gray.length!==L)throw Error('Expected 160x160 gray pixels');
  const h=new Uint32Array(256);
  for(let i=0;i<L;i++)h[gray[i]]++;
  const q=v=>{let k=L*v;for(let i=0;i<256;i++)if((k-=h[i])<=0)return i;return 255};
  const white=q(.94),dark=q(.015),span=white-dark;
  if(span<10)return out;
  const cut=white-.27*span, ink=new Uint8Array(L),cols=new Uint8Array(L),line=new Uint8Array(L),queue=new Int32Array(L);
  for(let i=N;i<L-N;i++)if(i%N>0&&i%N<N-1&&gray[i]<=cut)ink[i]=1;
  // Suppress isolated glyphs and dust. Save compact dark objects as column candidates.
  let count=0,num=0,buttons=0,largest=0;
  const xs=new Uint32Array(N),ys=new Uint32Array(N);
  for(let i=N;i<L-N;i++)if(ink[i]===1){
   queue[0]=i;ink[i]=2;
   let end=1,x0=N,x1=0,y0=N,y1=0,m=0;
   for(let a=0;a<end;a++){
    const j=queue[a],x=j%N,y=j/N|0;
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);m+=white-gray[j];
    for(let k=j-N;k<=j+N;k+=N)for(let z=k-1;z<=k+1;z++)if(ink[z]===1){queue[end++]=z;ink[z]=2}
   }
   const w=x1-x0+1,b=y1-y0+1;
   if(Math.max(w,b)<7&&end<24){
    if(end>=3&&end>=.68*w*b&&Math.max(w,b)<=2*Math.min(w,b)&&m/end>span*.62){
     cols[((y0+y1)>>1)*N+((x0+x1)>>1)]=1;buttons++;
    }
    for(let a=0;a<end;a++)ink[queue[a]]=0;
   }else{
    count+=end;num++;largest=Math.max(largest,end);
    for(let a=0;a<end;a++){const j=queue[a];xs[j%N]++;ys[j/N|0]++}
   }
  }
  if(count<40)return out;
  function edge(a,k,step){let r=count*.009;while((r-=a[k])>0)k+=step;return k}
  const x0=edge(xs,0,1),y0=edge(ys,0,1),x1=edge(xs,N-1,-1),y1=edge(ys,N-1,-1);
  const w=x1-x0+1,b=y1-y0+1,area=w*b,top=y0*N+x0;
  if(Math.min(w,b)<5)return out;
  const flip=p&&b>w, X=flip?b:w,Y=flip?w:b;
  const put=(i,v)=>out[i]=Math.round(255*Math.min(1,Math.max(0,v||0)));
  const dist=new Uint8Array(L),acc=new Float32Array(100),runs=new Float32Array(16);
  const sx=new Float32Array(N),sy=new Float32Array(N);
  let mass=0,corners=0,dense=0,struts=0,open=0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const i=y*N+x;
   if(!ink[i]){
    dist[i]=Math.min(x===x0?220:dist[i-1],y===y0?220:dist[i-N])+1;
    continue;
   }
   const v=ink[i-N]&&ink[i+N],u=ink[i-1]&&ink[i+1];
   if(v&&u)dense++;
   if(v&&!!ink[i-1]!==!!ink[i+1]||u&&!!ink[i-N]!==!!ink[i+N])corners++;
   // Axis and diagonal runs. Long continuous runs get more weight.
   for(let a=0;a<4;a++){
    const step=a===0?1:a===1?N:a===2?N+1:N-1;
    if(ink[i-step])continue;
    let end=i+step,len=1;
    while(ink[end]){len++;end+=step}
    if(len<4)continue;
    const axis=a>1?2:(flip?1-a:a);
    const bin=len<8?0:len<16?1:len<32?2:len<64?3:4;
    runs[axis*5+bin]+=len;
    if(a<2&&len>9)for(let z=1;z<=5&&!ink[end];z++)if(ink[end+step*z]&&ink[end+step*(z+1)]&&ink[end+step*(z+2)]){open++;break}
    for(let z=i;z<end;z+=step)line[z]=Math.max(line[z],bin+1);
   }
  }
  let free=0,maxDist=0,deep=0,mean=0,incol=0;
  for(let y=y1;y>=y0;y--)for(let x=x1;x>=x0;x--){
   const i=y*N+x,rx=flip?y-y0:x-x0,ry=flip?x-x0:y-y0;
   if(cols[i])incol++;
   if(ink[i]){
    const v=(.32+.19*line[i])*(.5+.5*Math.min(1,(white-gray[i])/span));
    acc[(8*ry/Y|0)*8+(8*rx/X|0)]+=v;sx[rx]+=v;sy[ry]+=v;mass+=v;
    if(line[i]>=2)struts++;
   }else{
    const a=dist[i]=Math.min(dist[i],x===x1?220:dist[i+1]+1,y===y1?220:dist[i+N]+1);
    const r=Math.min(a,16);
    free++;mean+=r;deep+=a>=6;maxDist=Math.max(maxDist,a);
    acc[64+(6*ry/Y|0)*6+(6*rx/X|0)]+=r;
   }
  }
  for(let i=0;i<64;i++)put(i,Math.sqrt(acc[i]/(mass||1)*19));
  for(let i=64;i<100;i++)put(i,Math.sqrt(acc[i]*3/area));
  put(100,X/(X+Y));put(101,Math.sqrt(count/area));put(102,largest/count);put(103,Math.log1p(num)/5);
  put(104,Math.log1p(incol)/4);put(105,dense/count);put(106,Math.sqrt(corners/count));put(107,struts/count);
  put(108,mean/(free||1)/10);put(109,maxDist/36);put(110,deep/area);put(111,Math.log1p(open)/5);
  function profile(a,n,off){
   let peak=0,entropy=0,bands=0,above=false;
   for(let i=0;i<n;i++){
    let v=a[i]/(mass||1);peak=Math.max(peak,v);if(v>0)entropy-=v*Math.log(v);
    const hit=v*n>1.7;
    if(hit&&!above)bands++;above=hit;
   }
   put(112+off,Math.sqrt(peak));put(114+off,Math.sqrt(Math.max(0,1-entropy/Math.log(n))));
   put(116+off,Math.log1p(bands)/3.5);
   let best=0;
   // Translational repetition at normalized offsets.
   for(let j=1;j<=12;j++){
    const k=Math.max(1,Math.round(j*n/20));
    let r=0,e=0;
    for(let i=k;i<n;i++){r+=a[i]*a[i-k];e+=a[i]**2+a[i-k]**2}
    const c=2*r/(e||1);put(120+12*off+j-1,c);if(j>2)best=Math.max(best,c);
   }
   put(118+off,best)
  }
  profile(sx,X,0);profile(sy,Y,1);
  for(let j=0;j<15;j++)put(144+j,Math.sqrt(runs[j]/count));
  put(159,(runs[5]+runs[6]+runs[7]+runs[8]+runs[9])/(runs.slice(0,10).reduce((a,b)=>a+b,0)||1));
  // Two clearance thresholds split rooms and detect larger courts.
  const label=new Int32Array(L);
  for(let threshold=2;threshold<=4;threshold+=2){
   const off=threshold===2?160:176;label.fill(0);
   let n=0,size=0,inside=0,largest=0,innerMax=0,ext=0;
   const sizes=[0],border=[false];
   for(let y=y0;y<=y1;y++)for(let i=y*N+x0;i<=y*N+x1;i++)if(dist[i]>=threshold&&!label[i]){
    label[i]=++n;queue[0]=i;
    let end=1,touch=false;
    for(let a=0;a<end;a++){
     const j=queue[a],x=j%N;
     if(x===x0||x===x1||j<top+w||j>=y1*N)touch=true;
     for(let k=0;k<4;k++){
      const z=j+D[k];
      if(dist[z]>=threshold&&!label[z]){label[z]=n;queue[end++]=z}
     }
    }
    if(end<4){for(let a=0;a<end;a++)label[queue[a]]=-1;n--;continue}
    sizes.push(end);border.push(touch);largest=Math.max(largest,end);
    if(touch)ext++;else{inside+=end;innerMax=Math.max(innerMax,end)}
    size+=end;
   }
   let tail=0;
   for(let j=top;j<=y1*N+x1;j++)if(label[j]>0)queue[tail++]=j;
   const deg=new Uint16Array(n+1),edges=new Set();let outer=0;
   for(let a=0;a<tail;a++){
    const j=queue[a],u=label[j];
    for(let k=0;k<4;k++){
     const z=j+D[k],v=label[z];if(!dist[z]||v===u)continue;
     if(v<=0){label[z]=u;queue[tail++]=z;continue}
     if(u<v){
      const key=u*L+v;if(edges.has(key))continue;
      edges.add(key);deg[u]++;deg[v]++;if(border[u]!==border[v])outer++;
     }
    }
   }
   let high=0,isolated=0,ends=0,hub=0,small=0,large=0;
   for(let i=1;i<=n;i++){
    high=Math.max(high,deg[i]);isolated+=deg[i]===0;ends+=deg[i]===1;hub+=deg[i]>=3;
    small+=sizes[i]<area*.005;large+=sizes[i]>area*.04;
   }
   const den=n||1;
   [Math.log1p(n)/5,ext/den,size/area,inside/area,largest/area,innerMax/area,
    Math.log1p(edges.size)/5,outer/(edges.size||1),edges.size/den/2,high/10,
    isolated/den,ends/den,hub/den,small/den,large/den,tail/area].forEach((v,j)=>put(off+j,v));
  }
  return out;
 }
 return {dim,describe};
})();
// On-device form and feature inference. Network input consists only of image descriptors.
const DrawingVision=(()=>{
 function parse(buf,t,table){
  const h=new DataView(buf),n=h.getUint32(4,true),nh=h.getUint32(8,true),ny=h.getUint32(12,true);
  const nf=373,codes=t===2?'LBRUCHGYOPMKTNFDIE':'TSPWHAVDBMFKGULOR';
  if(h.getUint32(0,true)!==0x16470000+t||n!==table.size||nh!==160||ny!==48+codes.length||
     buf.byteLength!==16+4*(nf*(2+nh)+nh*(1+ny)+ny)+244*n)throw Error('vision size');
  let pos=16;
  function floats(len){const a=new Float32Array(buf,pos,len);pos+=4*len;if(!a.every(Number.isFinite))throw Error('weights');return a}
  const avg=floats(nf),inv=floats(nf),W=floats(nh*nf),B=floats(nh),V=floats(nh*ny),C=floats(ny),rows=new Map();
  for(let i=0;i<n;i++,pos+=244){
   const uid=h.getUint32(pos,true).toString(16).padStart(8,'0');
   if(rows.has(uid)||!table.has(uid))throw Error('vision key');
   rows.set(uid,{geom:new Uint8Array(buf,pos+4,192),latent:new Int8Array(buf,pos+196,48)})
  }
  function project(g,p){
   const a=Float32Array.from(avg,(v,i)=>Math.max(-4,Math.min(4,((i<192?g[i]:p[i-192])-v)*inv[i])));
   function dense(x,w,b,relu){
    const y=new Float32Array(b);
    for(let j=0,l=0;j<y.length;j++){
     let v=y[j];for(let k=0;k<x.length;k++)v+=x[k]*w[l++];
     y[j]=relu?Math.max(0,v):v
    }
    return y
   }
   return dense(dense(a,W,B,true),V,C,false)
  }
  return {rows,project,codes}
 }
 function diff(g,b,t){
  let best=Infinity;
  for(let i=0;i<(t===2?4:2);i++){
   let v=0;
   for(let j=0;j<64;j++)v+=Math.abs(g[j]-b[j^((i&1?7:0)+(i&2?56:0))]);
   let k=0;for(let y=0;y<6;y++)for(let x=0;x<6;x++)k+=Math.abs(g[64+6*y+x]-b[64+6*(i&2?5-y:y)+(i&1?5-x:x)]);
   best=Math.min(best,v/64+.6*k/36)
  }
  let v=0,h=0;for(let i=100;i<160;i++)v+=Math.abs(g[i]-b[i]);
  for(let i=160;i<192;i++)h+=Math.abs(g[i]-b[i]);
  return [best,v/60,h/32]
 }
 function rank(list,t,gray,table,model,code){
  const g=Geometry16.describe(gray,t),a=PaperLayout.describe(gray);
  if(!a||!g?.some(Boolean))return null;
  const views=PaperLayout.views(a,t),q=model.project(g,a);
  const out=[],avg=new Float64Array(6),sd=new Float64Array(6);
  let matches=0;
  for(const item of list){
   const f=table.get(item.u),b=model.rows.get(item.u);
   if(!b||!f)return null;
   const match=code&&f.code===code;
   if(match)matches++;
   const paper=f.vec.some(Boolean)?PaperLayout.distance(views,f.vec):100;
   let dot=0;for(let j=0;j<48;j++)dot-=q[j]*b.latent[j];
   const values=[item.dist,paper,...diff(g,b.geom,t),dot];
   for(let j=0;j<6;j++){avg[j]+=values[j];sd[j]+=values[j]**2}
   const hint=q[48+model.codes.indexOf(f.code)]*(f.code==='X'?0:1);
   out.push({item,values,hint,match,ok:b.geom.some(Boolean)})
  }
  for(let j=0;j<6;j++){avg[j]/=list.length;sd[j]=Math.sqrt(Math.max(0,sd[j]/list.length-avg[j]**2))+1e-6}
  const weights=t===2?[.12,.16,.16,.13,.08,.35]:[.14,.15,.17,.14,.06,.34];
  for(const r of out){
   let score=0;
   for(let j=0;j<6;j++)score+=weights[j]*(r.values[j]-avg[j])/sd[j];
   r.score=score-(r.match?50:0)-(code?0:.92*r.hint)+(r.ok?0:5)
  }
  out.sort((a,b)=>a.score-b.score);
  return {results:out.map(r=>r.item),matched:matches,shape:true}
 }
 return {parse,rank}
})();

const PaperLayout=(()=>{
 const size=160,dim=1+144+24+12;
 function describe(gray){
  const hist=new Uint32Array(256);
  for(const g of gray)hist[g]++;
  function quantile(p){let k=p*gray.length;for(let i=0;i<256;i++)if((k-=hist[i])<=0)return i;return 255}
  const hi=quantile(.93),range=hi-quantile(.025);
  if(range<9)return null;
  const xx=new Float32Array(size),yy=new Float32Array(size),ink=new Float32Array(gray.length);
  let sum=0;
  for(let i=0;i<ink.length;i++){
   const v=Math.min(1,Math.max(0,(hi-gray[i])/range-.1));
   xx[i%size]+=v;yy[i/size|0]+=v;sum+=v;ink[i]=v
  }
  if(sum<30||sum>size*size*.65)return null;
  function edge(a,j,step){let m=.012*sum;while((m-=a[j])>0)j+=step;return j}
  const x0=edge(xx,0,1),x1=edge(xx,159,-1),y0=edge(yy,0,1),y1=edge(yy,159,-1);
  const w=x1-x0+1,h=y1-y0+1;if(Math.min(w,h)<4)return null;
  const a=new Float32Array(dim);
  function add(i,j,f){if(i>=0&&i<12&&j>=0&&j<12)a[1+i+12*j]+=f}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=x+160*y,v=ink[k];if(!v)continue;
   const px=(x-x0+.5)*12/w-.5,py=(y-y0+.5)*12/h-.5,i=Math.floor(px),j=Math.floor(py),b=px-i,c=py-j;
   add(i,j,v*(1-b)*(1-c));add(i+1,j,v*b*(1-c));add(i,j+1,v*(1-b)*c);add(i+1,j+1,v*b*c);
   if(x>0&&x<159&&y>0&&y<159){
    const dx=ink[k+1]-ink[k-1],dy=ink[k+160]-ink[k-160];
    a[169+((Math.round(Math.atan2(dy,dx)*12/Math.PI)+12)%12)]+=Math.hypot(dx,dy)
   }
  }
  for(let i=0;i<144;i++){a[145+i%12]+=a[i+1];a[157+(i/12|0)]+=a[i+1]}
  for(const [p,n]of [[1,144],[145,12],[157,12],[169,12]]){
   let mass=0;for(let i=p;i<p+n;i++)mass+=a[i];
   for(let i=p;i<p+n;i++)a[i]=Math.round(Math.sqrt(a[i]*n/(mass||1))*64)
  }
  a[0]=128+Math.round(30*Math.log(w/h));
  return Uint8ClampedArray.from(a)
 }
 function views(a,t){
  const out=[];
  for(let s=0;s<(t===2?8:2);s++){
   const b=new Uint8Array(dim),swap=s&4,fx=s&1,fy=s&2;
   b[0]=swap?Math.min(255,256-a[0]):a[0];
   for(let j=0;j<12;j++){
    const v=fy?11-j:j,u=fx?11-j:j;
    b[145+j]=a[swap?157+u:145+u];b[157+j]=a[swap?145+v:157+v];
    b[169+j]=a[169+((swap?6:0)+12+(!!fx!==!!fy?-j:j))%12];
    for(let i=0;i<12;i++){const k=fx?11-i:i;b[1+i+12*j]=a[1+(swap?v+12*k:k+12*v)]}
   }
   out.push(b)
  }
  return out
 }
 function distance(rot,b){
  let best=Infinity;
  for(const a of rot){
   let m=0,p=0,h=0;
   for(let i=1;i<145;i++)m+=Math.abs(a[i]-b[i]);
   for(let i=145;i<169;i++)p+=Math.abs(a[i]-b[i]);
   for(let i=169;i<181;i++)h+=Math.abs(a[i]-b[i]);
   const d=m/144+p/24+.45*h/12+.34*Math.abs(a[0]-b[0]);
   if(d<best)best=d
  }
  return best
 }
 return {describe,views,distance,dim}
})();
const DrawingDesk=(()=>{
 const modal=document.createElement('dialog');
 modal.id='lineDesk';modal.setAttribute('aria-labelledby','ldTitle');document.body.append(modal);
 const $=s=>modal.querySelector(s),labels=['전체','배치도','평면도','단면도'];
 const keys=['선의 분포','선 방향','가로·세로 밀도','반복 간격','비례와 여백'];
 const formNames={
  2:{L:'선형 배치',B:'양쪽에 방이 있는 복도',R:'반복 단위',U:'열린 중정·꺾인 경계',C:'닫힌 중정·고리',H:'대공간',G:'기둥 격자',Y:'중심 대칭·방사형',O:'원형·곡선',P:'분리된 여러 동',M:'연결된 군집',K:'사선·꺾인 날개',T:'단위 주거·작은 방',N:'중심 코어',F:'개방형 구획',D:'촘촘한 구획',I:'교량·기반 시설',E:'경관·도시 조직'},
  3:{T:'타워',S:'경사지·테라스',P:'경사 지붕',W:'반복 지붕',H:'큰 경간',A:'아트리움·수직 보이드',V:'들어 올린 매스',D:'지하·절개',B:'교량',M:'여러 동',F:'수평 적층',K:'엇갈린 층',G:'지형',U:'도시 맥락',L:'낮고 긴 매스',O:'아치',R:'경사로'}
 };
 let cue='';
 async function layouts(pack,t){
  return pack.layouts??=binary('layout'+t).then(buf=>{
   const h=new DataView(buf),n=h.getUint32(4,true),stride=5+PaperLayout.dim,rows=new Map();
   if(h.getUint32(0,true)!==0x31504c00+t||!n||buf.byteLength!==8+n*stride)throw Error('layout');
   for(let i=8;i<buf.byteLength;i+=stride){
    const id=h.getUint32(i,true).toString(16).padStart(8,'0'),code=String.fromCharCode(h.getUint8(i+4));
    if(!pack.map.has(id)||rows.has(id)||!(code==='X'||formNames[t][code]))throw Error('layout id');
    rows.set(id,{code,vec:new Uint8Array(buf,i+5,PaperLayout.dim)})
   }
   return rows
  }).catch(()=>{delete pack.layouts;return null})
 }
 function byForm(list,t,gray,table,code){
  const a=PaperLayout.describe(gray),views=a&&PaperLayout.views(a,t);
  const rows=list.map(item=>{
   const entry=table.get(item.u);
   const d=views&&entry?.vec.some(Boolean)?PaperLayout.distance(views,entry.vec):100;
   return {item,d,match:entry?.code===code}
  });
  const n=rows.length;
  function norm(key){
   const vals=rows.map(key),avg=vals.reduce((a,b)=>a+b,0)/n;
   const sd=Math.sqrt(vals.reduce((sum,v)=>sum+(v-avg)**2,0)/n)+1e-6;
   return v=>(v-avg)/sd
  }
  const shape=norm(x=>x.d),base=norm(x=>x.item.dist),w=views?(t===2?.40:.32):0;
  for(const row of rows)row.score=(1-w)*base(row.item.dist)+w*shape(row.d)-(row.match?50:0);
  rows.sort((a,b)=>a.score-b.score);
  return {results:rows.map(r=>r.item),matched:rows.filter(r=>r.match).length,shape:!!a}
 }
 const storage='da-drawing-desk-v1',imageURL=new Map(),idx={},packs={};
 let mode='layout',include=false,kind=0,regions=[],part=-1,filters={R:'',O:'',S:''};
 let basket=[],notes={},screen='find',type=2,view=0,query=null,queryUID='',source=null,crop=null,drag=null,
     turn=0,own=0,sort='all',persist=true;
 function read(){
  try{
   const a=JSON.parse(localStorage.getItem(storage)||'{}');
   if(Array.isArray(a.works))basket=Array.from(new Set(a.works.filter(x=>typeof x==='string'&&/^[0-9a-f]{8}$/i.test(x)&&by[x]?.main))).slice(0,4);
   for(const u of basket)if(typeof a.notes?.[u]==='string')notes[u]=a.notes[u].slice(0,700);
  }catch{persist=false}
 }
 function save(){
  try{localStorage.setItem(storage,JSON.stringify({works:basket,notes}));persist=true}catch{persist=false}
  sync()
 }
 const uid=r=>Discover.mainUid(r)||r.uid;
 function options(t,any=false){return labels.map((s,i)=>i||any?choose(i,i?s:'세 도면 함께',t):'').join('')}
 function btn(cmd,title,extra='',cl=''){return '<button type="button" data-ld="'+cmd+'" class="'+cl+'" '+extra+'>'+title+'</button>'}
 const toolbar=()=>'<div class="ldTools"><button data-shelf="all">도면 모아보기</button><button data-shelf="library">레퍼런스 보드</button>'+btn('find','닮은 도면 찾기')+btn('design','닮은 설계 찾기')+btn('board','비교 보드 <span data-ld-count>'+basket.length+'</span>')+'</div>';
 function sync(){
  document.querySelectorAll('[data-ld-count]').forEach(e=>e.textContent=basket.length);
  document.querySelectorAll('button[data-ld="pick"]').forEach(b=>{
   const on=basket.includes(b.dataset.uid);
   b.setAttribute('aria-pressed',on);b.textContent=on?'비교에서 빼기':basket.length>=4?'보드 가득 참':'비교에 담기';
   b.disabled=!on&&basket.length>=4
  });
  if(!persist&&$('#ldMsg'))$('#ldMsg').textContent='기기 저장이 차단되어 현재 화면에서만 유지됩니다.'
 }
 const pick=u=>btn('pick',basket.includes(u)?'비교에서 빼기':'비교에 담기','data-uid="'+u+'" aria-pressed="'+basket.includes(u)+'"');
 function work(r){
  const u=uid(r),host=document.querySelector('#detail .dcWork');
  if(!host||!by[u]?.main)return;
  host.insertAdjacentHTML('beforeend',pick(u)+btn('board','비교 보드 <span data-ld-count></span>')+btn('design','닮은 설계 찾기','data-uid="'+u+'"')+btn('seed','닮은 도면 찾기','data-uid="'+u+'"'));sync()
 }
 // Use the offline full-sheet shortlist only in the unfiltered catalog view.
 // Uploaded images, fragments and advanced comparisons keep their own distances.
 async function shortlist(pack,t,uid){
  if(!pack.shortlist){
   pack.shortlist=binary('matches'+t).then(buffer=>{
    const view=new DataView(buffer);
    const count=view.getUint32(4,true);
    if(view.getUint32(0,true)!==0x314d4100+t||buffer.byteLength!==8+16*count)throw Error('matches');
    const ids=new Map();
    const key=p=>view.getUint32(p,true).toString(16).padStart(8,'0');
    for(let i=0;i<count;i++){
     const p=8+i*16;
     ids.set(key(p),[key(p+4),key(p+8),key(p+12)])
    }
    return ids
   }).catch(()=>{delete pack.shortlist;return null})
  }
  const table=await pack.shortlist;
  return table?.get(uid)
 }
 const elementNotes={
  all:'도면 전체에서 비슷한 작품을 최대 5개 추천합니다. 축척이나 주변 건물 표기가 결과에 영향을 줄 수 있습니다.',
  void:'선에서 멀리 떨어진 여백의 위치와 둘러싸인 빈 영역의 크기를 비교합니다. 중정이나 층간 보이드인지는 원문에서 확인하세요.',
  links:'좁은 틈을 통해 여백이 이어지거나 갈라지는 모양을 비교합니다. 실제 출입구와 통행 가능 여부는 원문에서 확인하세요.',
  partition:'여백이 몇 개로 나뉘는지, 크기와 경계선이 어떻게 다른지 비교합니다. 나뉜 영역의 수가 실제 방 수와 다를 수 있습니다.',
  levels:'긴 수평선과 선이 밀집하는 높이의 반복을 비교합니다. 도면의 수평선만으로 실제 층수를 알 수는 없습니다.',
  profile:'도면을 세로로 나눠 각 구간의 위아래에 선이 모이는 위치를 비교합니다. 수목이나 주변 건물이 윤곽에 포함될 수 있습니다.'
 };
 function elementNote(t,key){
  if(key==='rhythm')return (t===2?'가로·세로로 선이 반복되는 간격과 밀도를 비교합니다.':'가로 방향의 반복 간격과 수직선의 길이를 비교합니다.')+' 반복이 약한 도면끼리도 비슷하게 보일 수 있습니다.';
  return elementNotes[key]||'실제 공간 구성은 원문에서 확인하세요.'
 }
 // Only an explicit request for catalog recommendations reads this table.
 async function explore19(pack,t){
  return pack.explore19??=fetch('./explore19-'+t+'.json').then(async response=>{
   if(!response.ok)throw Error('explore19');
   const {elements,queries}=await response.json();
   if(!Array.isArray(elements)||!elements.every(e=>typeof e?.id==='string'&&e.id&&typeof e.label==='string'&&e.label)||
      !elements.some(e=>e.id==='all')||new Set(elements.map(e=>e.id)).size!==elements.length||
      !queries||typeof queries!=='object'||Array.isArray(queries))throw Error('explore19 format');
   return {elements,queries}
  }).catch(()=>{delete pack.explore19;return null})
 }
 async function binary(name){
  const res=await fetch('./'+name+'.bin');if(!res.ok)throw Error(name);return res.arrayBuffer()
 }
 function index(t){
  return idx[t]??=binary('geometry'+t).then(b=>{
   const h=new DataView(b),n=h.getUint32(4,true),m=h.getUint32(8,true);
   if(h.getUint32(0)!==0x44414c33||m!==AtlasLines.dim||b.byteLength!==12+8*m+n*(16+m))throw Error('index');
   const items=[],map=new Map();
   for(let i=0;i<n;i++){
    const p=12+8*m+i*(16+m),u=h.getUint32(p,true).toString(16).padStart(8,'0');
    const x={u,t,id:h.getUint32(p+4,true),start:h.getUint32(p+8,true),len:h.getUint32(p+12,true),vec:new Int8Array(b,p+16,m)};
    if(by[u]){items.push(x);map.set(u,x)}
   }
   return binary('spatial'+t).then(z=>AtlasFusion.attach({items,map,mean:new Float32Array(b,12,m),inv:new Float32Array(b,12+m*4,m)},z))
  }).then(async pack=>{
    const extra=await binary('fragments'+t).catch(()=>null);
    if(!extra){pack.basic=true;return pack}
    AtlasFragments.attach(pack,extra,t,u=>by[u]?.main);
    try{DrawingRelations.attach(pack,await binary('relations'+t),t)}
    catch{pack.noRelations=true;return pack}
    if(t!==1){
     try{DrawingRelations.rooms(pack,await binary('rooms'+t),t)}
     catch{/* Offline with a previous cache. Keep the geometry ranking. */}
    }
    return pack
   }).catch(e=>{delete idx[t];throw e})
 }
 // Probe once per file. Hosts without range support may return the full pack.
 async function detailBytes(x){
  const key=(x.hdSize?'detail':'sheets')+x.t,start=x.hdSize?x.hdStart:x.start,len=x.hdSize||x.len,end=start+len;
  async function chunk(){
   const res=await fetch('./'+key+'.bin',{headers:{Range:'bytes='+start+'-'+(end-1)}});
   if(!res.ok)throw Error('detail');
   const bytes=await res.arrayBuffer();
   if(res.status===206){
    if(bytes.byteLength!==len)throw Error('partial');
    return {start,bytes}
   }
   return {full:bytes}
  }
  const probe=await(packs[key]??=chunk().catch(e=>{delete packs[key];throw e}));
  const data=(probe.full||probe.start===start)?probe:await chunk();
  const part=data.full?data.full.slice(start,end):data.bytes;
  if(part.byteLength!==len||new DataView(part).getUint32(8)!==0x57454250)throw Error('image');
  return part
 }
 async function photo(x){
  const epoch=turn;
  if((x.hdSize||!x.region)&&!imageURL.has(x.id)){
   try{
    const bytes=await detailBytes(x);
    if(turn===epoch&&!imageURL.has(x.id))imageURL.set(x.id,URL.createObjectURL(new Blob([bytes],{type:'image/webp'})))
   }catch{/* Fall through to the small preview. */}
   if(turn!==epoch)throw Error('stale')
  }
  if(x.region&&!imageURL.has(x.id))imageURL.set(x.id,URL.createObjectURL(new Blob([x.preview],{type:'image/webp'})));
  if(!imageURL.has(x.id)){
   const b=await(packs[x.t]??=binary('sheets'+x.t).catch(e=>{delete packs[x.t];throw e}));
   if(turn!==epoch||b.byteLength<x.start+x.len)throw Error('preview');
   if(!imageURL.has(x.id))imageURL.set(x.id,URL.createObjectURL(new Blob([b.slice(x.start,x.start+x.len)],{type:'image/webp'})))
  }
  return imageURL.get(x.id)
 }
 function clean(){
  stopImages();directory=null;
  for(const url of imageURL.values())URL.revokeObjectURL(url);
  imageURL.clear()
 }
 const sheet=x=>'<button data-ld="zoom" data-t="'+x.t+'" data-uid="'+x.u+'" class="ldPaper" '+(x.box?'data-box="'+x.box.join(',')+'" ':'')+'aria-label="'+esc(by[x.u].title)+' '+labels[x.t]+' 확대"><span>도면 불러오는 중</span></button>';
 // Read a small directory only on the drawing desk. The large images
 // are independent static resources, never part of the app's install cache.
 let directory,observer,queue=[],busy=0;
 const limit=()=>navigator.connection?.saveData?1:matchMedia('(max-width:720px)').matches?2:3;
 async function large(x){
  const keys=await(directory??=binary('plates').then(buf=>{
   const v=new DataView(buf),keys=new Map();
   if(v.getUint32(0)!==0x504c5438||(buf.byteLength-4)%9)throw Error('Plates');
   for(let i=4;i<buf.byteLength;i+=9)keys.set(v.getUint8(i)+v.getUint32(i+1,true).toString(16).padStart(8,'0'),v.getUint32(i+5,true));
   return keys
  }).catch(()=>{directory=null;return null}));
  const k=x.t+x.u;
  return keys?.has(k)?'./plates/'+k+'.webp?v='+keys.get(k):''
 }
 async function picture(x,valid,priority=false){
  const path=await large(x);
  if(!valid())return;
  const img=new Image();img.alt=labels[x.t];img.decoding='async';img.fetchPriority=priority?'high':'auto';
  if(path){
   try{img.src=path;await img.decode();return img}catch{/* keep the small pack as an offline fallback */}
  }
  if(!valid())return;
  img.src=await photo(x);await img.decode();return img
 }
 function drain(){
  while(queue.length&&busy<limit()){
   const job=queue.shift();
   if(!job.valid()){job.finish();continue}
   busy++;job.run().finally(()=>{busy--;job.finish();drain()})
  }
 }
 function stopImages(){
  observer?.disconnect();
  for(const j of queue)j.finish();
  queue=[]
 }
 async function hydrate(){
  stopImages();
  const seq=turn;
  function load(el){
   return new Promise(finish=>{
    const valid=()=>seq===turn&&el.isConnected&&modal.open;
    const run=async()=>{
     try{
      const x=(await index(+el.dataset.t)).map.get(el.dataset.uid);
      if(!valid())return;
      const img=await picture(x,valid,!!el.closest('#ldSeed'));
      if(!img||!valid())return;
      if(el.dataset.box){
       const wrap=document.createElement('div');wrap.className='ldBound';
       el.replaceChildren(wrap);wrap.append(img);frame(wrap,el.dataset.box.split(',').map(Number))
       }else{
       el.replaceChildren(img);
       if(screen==='find'&&flowActive&&x.flow)el.append(overlay(x.flow,img))
      }
     }catch{if(valid())el.textContent='미리보기 없음 · 원문 보기'}
    };
    queue.push({el,valid,run,finish});drain()
   })
  }
  const buttons=[...modal.querySelectorAll('.ldPaper')];
  if(screen==='board'||!window.IntersectionObserver)return Promise.all(buttons.map(load));
  observer=new IntersectionObserver((entries,io)=>{
   if(seq!==turn||io!==observer)return;
   for(const {target,isIntersecting} of entries){
    if(isIntersecting&&!target.querySelector('img')){
     if(!target.dataset.queued){
      target.dataset.queued='1';
      load(target).then(()=>{if(target.querySelector('img'))io.unobserve(target)})
     }
    }else if(!isIntersecting){
     const i=queue.findIndex(j=>j.el===target);
     if(i>=0){queue.splice(i,1)[0].finish();delete target.dataset.queued}
    }
   }
  },{rootMargin:'100px 0px'});
  for(const el of buttons)el.closest('#ldSeed')?load(el):observer.observe(el)
 }
 const label=u=>esc(S[by[u].source])+' · '+by[u].year;
 const title=u=>btn('detail',esc(by[u].title),'data-uid="'+u+'"','ldName')+'<small>'+label(u)+'</small>';
 function message(text){if($('#ldMsg'))$('#ldMsg').textContent=text}
 function reset(){
  own++;cue='';source=crop=drag=query=null;queryUID='';regions=[];part=-1
 }
 const prefKey='atlas:compare:25', axes25=['건축적 조작','공간 구성','프로그램','담론','설명문','공통 어휘','도면 형태'];
 const prefs={active:false,rows:{}};let transient=false;
 try{
  const obj=JSON.parse(localStorage.getItem(prefKey)||'{}');
  for(const [key,x] of Object.entries(obj.rows||{})){
   if(/^[23][a-f0-9]{16}$/.test(key)&&[1,-1].includes(x?.y)&&[-1,0,1,2,3,6].includes(x.r))prefs.rows[key]={y:x.y,r:x.r}
  }
  prefs.active=obj.active===true
 }catch{transient=true}
 function keepPrefs(){
  try{localStorage.setItem(prefKey,JSON.stringify(prefs));transient=false}catch{transient=true}
 }
 function weigh25(rows){
  const count=axes25.map(()=>0);
  for(const item of rows)if(item.r>=0)count[item.r]++;
  return count.map(n=>Math.log1p(n))
 }
 function diversify26(order,rows,rejected){
  // Optional, local to this comparison. Never override explicit feedback.
  const vector=x=>x.f.match(/../g).map(v=>+v/99);
  const excluded=rejected.map(vector);
  const value=x=>{
   const own=rows[x.key]?.y;
   if(own)return own*3;
   const v=vector(x);
   return v.reduce((a,b)=>a+b,0)/7+.1*Math.min(...excluded.map(y=>Math.hypot(...v.map((s,i)=>s-y[i]))))
  };
  return order.slice().sort((x,y)=>Math.round(value(y)*1e8)-Math.round(value(x)*1e8))
 }
 function apply25(list,rows){
  const weights=weigh25(Object.values(rows)),total=weights.reduce((s,v)=>s+v,0);
  const score=row=>{
   const focus=total?weights.reduce((s,v,j)=>s+v*+row.f.slice(2*j,2*j+2)/99,0)/total:0;
   return (rows[row.key]?.y||0)*3+focus-.09*row.n
  };
  return list.slice().sort((a,b)=>score(b)-score(a)||a.n-b.n)
 }
 // Use only labels found in each work's automatic classification.
 // Count overlapping labels for the same concept once when ranking.
 const designIntents=[
  ['all','기본 추천'],
  ['mass','매스 구성·배치','동과 동 사이의 간격을 비교해 보세요. 건물이 갈라지거나 한 덩어리로 이어지는 곳은 어디인가요?',
   '분동·군집 배치/군집|매스 분절·변형/분절|선형축·가로형/선형축|격자·반복 단위형/격자|고가·하부 개방형/들어 올리기/띄우기|층별 분화·적층/적층|타워|기단|파빌리온|중정·안마당형'],
  ['inside','내부 공간 연결','한 방에서 다음 방까지 가려면 어떤 공간을 거치나요? 문과 복도, 홀의 위치를 비교해 보세요.',
   '연속실·공간 시퀀스/연속실|전이 공간·단계적 경계/전이공간|복도|중앙홀|회랑|내포형·집 속의 집/내포|개방 평면·단일 대공간|층간 보이드·아트리움/보이드|관통 동선형'],
  ['flow','동선·진입','바깥에서 주된 공간까지 길을 따라가 보세요. 어디에서 방향을 바꾸거나 다른 길과 만나나요?',
   '통로 개설·횡단 연결|관통 동선형/통과동선|동선망·거점 연결/보행망|순환·고리 동선/순환동선|전이 공간·단계적 경계/전이공간|골목|브리지|지하통로|계단|경사로|복도|회랑'],
  ['court','중정·외부 공간','건물과 열린 공간이 만나는 경계를 따라가 보세요. 어떤 방이나 통로에서 바깥으로 바로 나갈 수 있나요?',
   '중정·안마당형/중정|광장|테라스|발코니|데크|옥상|공원|수변|공공 외부공간·생태 경관'],
  ['section','단면·층간 관계','지면에서 위아래 층으로 이어지는 길을 찾아보세요. 층 사이로 시선이 통하는 곳은 어디인가요?',
   '층간 보이드·아트리움/보이드|층별 분화·적층/적층|단차·계단식 단면/단차|지하·매입형/지하|고가·하부 개방형/필로티/들어 올리기|계단|경사로|테라스|경사지'],
  ['structure','구조·구축','기둥과 벽이 놓이는 간격을 비교해 보세요. 넓은 공간의 지붕과 바닥은 무엇이 받치나요?',
   '골조|기둥|벽체|강구조|목구조|막구조|흙구축|조적|콘크리트|볼트|아치|돔|필로티|무주공간|모듈 제작·조립/모듈화|가변화·해체 설계'],
  ['reuse','기존 건축 개입','기존 건물에서 남긴 부분과 바꾼 부분의 경계를 찾아보세요. 새 용도를 위해 어디를 열거나 덧붙였나요?',
   '기존 구조·부위 존치/존치|기존 공간 안에 삽입|개보수·보강/보수|용도 전환·재가동/전용|부분 철거·도려내기|증축·덧붙임/증축']
 ];
 function focusDesign(order,rows,intent,tags,terms,seed){
  const groups=intent[3].split('|').map(group=>group.split('/'));
  const clues=i=>tags[i].flat().map(n=>terms[n]);
  const base=clues(seed);
  function evidence(row){
   const labels=clues(row.j),shared=[],only=[];
   for(const group of groups){
    const hit=group.find(x=>labels.includes(x)&&base.includes(x));
    if(hit)shared.push(hit);
    else{
     const first=group.find(x=>labels.includes(x));
     if(first)only.push(first)
    }
   }
   return {...row,shared,only}
  }
  const vote=row=>rows?.[row.key]?.y||0;
  return order.map(evidence).sort((a,b)=>vote(b)-vote(a)||b.shared.length-a.shared.length||
   Number(!!b.only.length)-Number(!!a.only.length))
 }
 let designUID='',designType=null,designIntent=designIntents[0],manualType=null;
 let lastDesign=null,resumeDesign=null;
 function designState(){
  return modal.open&&screen==='design'&&lastDesign?{...lastDesign}:null
 }
 function restoreDesign(saved){
  if(!saved||!by[saved.uid]?.main)return false;
  designUID=saved.uid;
  manualType=saved.manual&&[0,2,3].includes(saved.type)?saved.type:null;
  designIntent=designIntents.find(x=>x[0]===saved.intent)||designIntents[0];
  resumeDesign={...saved};open('design');return true
 }
 function publishDesign(peer='',wide=false){
  lastDesign={uid:designUID,type:designType,intent:designIntent[0],manual:manualType!==null&&designType===manualType,peer,wide};
  window.dispatchEvent(new CustomEvent('atlas:design-state',{detail:designState()}))
 }
 // Only explicit choices carry over to the next work. A held drawing
 // remains available for inspection, after all supported alternatives.
 function designRoute(packs,id,related,manual){
  const opt=[2,3].filter(t=>packs[t-2]?.[id]?.[0]?.length);
  if(related.length)opt.push(0);
  const held=t=>!!t&&packs[t-2][id][2]==='hold';
  const available=opt.filter(t=>!held(t));
  const preferred=available[0]??opt[0]??null;
  const type=opt.includes(manual)?manual:preferred;
  return {opt,available,held,type,preferred}
 }
 const studyCache={};
 function studyFile(file){
  return studyCache[file]??=fetch('./'+file+'.json').then(res=>{
   if(!res.ok)throw Error('index');return res.json()
  }).catch(err=>{delete studyCache[file];throw err})
 }
 async function studio(){
  const holder=$('.ldSpace'),epoch=turn;
  let restore=resumeDesign;resumeDesign=null;lastDesign=null;
  holder.innerHTML='<p role="status">작품 색인을 불러오고 있습니다.</p>';
  try{
   const data=await studyFile('semantic24');
   if(epoch!==turn||!modal.open)return;
   const {u,labels:terms,tags,related}=data,indices=new Map(u.map((v,i)=>[v,i]));
   const list=u.map((v,i)=>({i,v,s:[by[v].title,by[v].author,S[by[v].source],by[v].year].join(' ').toLowerCase()}));
   holder.innerHTML='<div class="ds24"><div class="dsControls"><label>기준작 검색<input type="search" id="dsQuery" placeholder="작품명, 작가, 기관" autocomplete="off"></label><div class="dsSelect"><label for="dsPick">기준작</label><select id="dsPick"></select></div><label>비교 자료<select id="dsType"></select></label></div><fieldset id="dsIntent" hidden><legend>어떤 점을 비교할까요?</legend><div></div></fieldset><p id="dsCount" role="status"></p><div id="dsControls25"></div><div id="dsChoices" aria-label="비교할 작품"></div><div id="dsPair"></div></div>';
   const field=$('#dsQuery'),sel=$('#dsPick'),types=$('#dsType'),pair=$('#dsPair'),choices=$('#dsChoices'),state=$('#dsCount');
   const intentBox=$('#dsIntent');
   for(const intent of designIntents){
    const b=document.createElement('button');b.type='button';b.dataset.intent=intent[0];b.textContent=intent[1];
    b.setAttribute('aria-pressed',String(intent===designIntent));
    intentBox.querySelector('div').append(b)
   }
   let focus=indices.get(designUID)??indices.get(queryUID)??indices.get('3c293481')??0;
   let request=0,delay;
   const next=document.createElement('button');
   next.type='button';next.hidden=true;sel.after(next);
   const axis=['건축적 조작','공간 구성','프로그램','담론'];
   function stage(i,t,tag){
    const id=u[i];
    return '<article class="dsStage"><div class="dsLegend">'+tag+'</div>'+
     (t?btn('zoom','<span>도면 확대</span>','data-t="'+t+'" data-uid="'+id+'"','ldPaper'):btn('detail','','data-uid="'+id+'" aria-label="작품 상세 보기"','dsCover'))+
      title(id)+'<div class="ldActions">'+pick(id)+(i===focus?'':btn('design','기준작으로 선택','data-uid="'+id+'"'))+'</div></article>'
   }
   function preview(host,i,t){
    const r=by[u[i]],img=new Image();img.alt=r.title;img.decoding='async';
    const target=host.querySelector('button');
    if(t){
     img.src='./plates/'+t+u[i]+'.webp';target.setAttribute('aria-label',r.title+' '+labels[t]+' 확대')
    }else{
     const src=previewURL(r)||r.cover;
     if(!src){target.textContent='작품 상세 보기';return}
     img.referrerPolicy='no-referrer';img.src=src
    }
    img.onerror=()=>{target.textContent='미리보기 없음'};target.replaceChildren(img)
   }
   function reading(a,b,t){
    const shared=[1,0,2,3].flatMap(j=>a[j].filter(n=>b[j].includes(n)).map(n=>terms[n]));
    const cue=[
     [/중정|회랑/,'마당에 면한 방과 통로를 따라가 보세요. 어디에서 바깥으로 나갈 수 있나요?'],
     [/보이드|아트리움|중앙홀/,'중심의 빈 공간을 둘러싼 층과 계단을 비교해 보세요. 어디까지 시선이 이어지나요?'],
     [/격자|모듈|반복/,'반복되는 한 칸의 경계를 따라가 보세요. 통로와 공용실이 그 리듬을 어디에서 바꾸나요?'],
     [/적층|단차|경사|계단|테라스/,'높이가 달라지는 곳의 출입구와 계단을 찾아보세요. 어느 층에서 외부로 이어지나요?'],
     [/통로|동선|축|연결|가로/,'진입부에서 주요 공간까지 길을 따라가 보세요. 동선이 갈라지거나 다시 만나는 지점은 어디인가요?'],
     [/지하|지형|매입|굴착/,'지면과 건물이 만나는 선을 따라가 보세요. 낮은 층으로 빛과 사람이 들어오는 방식은 어떻게 다른가요?'],
     [/분동|군집|분절/,'동 사이의 간격과 연결부를 비교해 보세요. 이동하는 길이 머무를 공간으로 넓어지는 곳이 있나요?'],
     [/삽입|존치|전환|보강|증축/,'기존 구조와 새로 더한 부분이 만나는 경계를 찾아보세요. 어느 쪽이 이동 경로를 결정하나요?'],
     [/주거|주택/,'공용 동선에서 세대 안으로 들어갈 때 거치는 문과 완충 공간을 비교해 보세요.']
    ].find(([pattern])=>shared.some(label=>pattern.test(label)));
    const prompt=cue?.[1]||(t===3?'지면과 첫 층이 만나는 곳에서 위층으로 이동하는 경로를 비교해 보세요.':t===2?'입구에서 가장 큰 방까지 이어지는 통로와 문턱을 비교해 보세요.':'작품 상세에서 주된 활동과 그 활동을 담는 공간이 어떻게 연결되는지 비교해 보세요.');
    return '<div class="dsGuide"><strong>살펴볼 공간</strong><span>'+prompt+'</span></div>'
   }
   function compare(item,t,why,ai,held){
    const i=item.j,a=tags[focus],b=tags[i];
    const clues=item.shared?.length?item.shared:item.only;
    function intentGuide(){
     const evidence=item.shared.length?'두 작품의 공통 단서 · '+item.shared.join(' · '):
      item.only.length?'비교작에만 나온 단서 · '+item.only.join(' · '):
      '이 비교작의 자동 분류에서 관련 단서를 찾지 못했습니다.';
     return '<div class="dsGuide"><strong>'+designIntent[1]+'</strong><span><b class="dsBasis">'+esc(evidence)+'</b>'+designIntent[2]+'</span></div>'
    }
    const guide=clues?intentGuide():reading(a,b,t);
    const row=(j)=>{
     const common=a[j].filter(n=>b[j].includes(n)),left=a[j].filter(n=>!common.includes(n)),right=b[j].filter(n=>!common.includes(n));
     const show=ns=>ns.length?ns.map(n=>clues?.includes(terms[n])?'<mark>'+esc(terms[n])+'</mark>':esc(terms[n])).join(' · '):'—';
     return '<tr><th scope="row">'+axis[j]+'</th><td>'+show(common)+'</td><td>'+show(left)+'</td><td>'+show(right)+'</td></tr>'
    };
    pair.innerHTML='<div class="dsTwo">'+stage(focus,t,'기준작')+stage(i,t,'비교작')+'</div>'+
     '<div class="dsEvidence"><h3>닮은 점과 다른 점</h3>'+
     (why&&!ai?'<p><b>두 설명에 나온 단서</b> '+esc(why)+'</p><small>기존 상태와 설계 제안이 섞여 있을 수 있습니다. 도면에서 실제 쓰임을 확인해 보세요.</small>':why?'<p><b>AI가 고른 참고 사례입니다.</b> '+esc(why)+'</p>':'<p>'+(held?'설계상 공통점이 불확실한 비교 후보입니다.':ai?'AI가 도면과 확인 가능한 설명을 대조해 선택했습니다.':item.n>=100?'작품 설명의 분류 단서로 찾은 사례입니다.':t?'자동으로 찾은 비교 후보입니다.':'작품의 설명문과 분류 단서를 비교했습니다.')+'</p>')+
     guide+'<div class="dsTable"><table><thead><tr><th>비교 기준</th><th>닮은 점</th><th>기준작에만</th><th>비교작에만</th></tr></thead><tbody>'+axis.map((_,j)=>row(j)).join('')+'</tbody></table></div>'+
     '<small>표는 자동 분류 결과입니다. ‘—’는 확인한 표현이 없다는 뜻입니다. 실제 구성은 도면과 작품 원문에서 확인해 주세요.</small></div>';
    pair.querySelectorAll('article').forEach((node,j)=>preview(node,j?i:focus,t));sync()
   }
   async function update(){
    const token=++request,id=u[focus];designUID=id;lastDesign=null;intentBox.hidden=true;
    $('#dsControls25').replaceChildren();state.textContent='비교할 자료를 확인하고 있습니다.';pair.replaceChildren();choices.replaceChildren();types.replaceChildren();
    const packs=await Promise.all([2,3].map(t=>studyFile('design24-'+t).catch(()=>null)));
    if(token!==request||turn!==epoch||!holder.isConnected)return;
    const route=designRoute(packs,id,related[focus],manualType),{opt,type:t}=route;
    const resume=restore?.uid===id&&restore.type===t?restore:null;restore=null;
    const controls=$('#dsControls25');
    controls.hidden=false;
    if(!opt.length){
     designType=null;
     types.add(new Option('자료 없음',''));types.disabled=true;
     controls.innerHTML=btn('detail','기준작 상세 보기','data-uid="'+id+'"');
     if(!packs.includes(null))publishDesign();
     if(!packs.includes(null))window.AtlasMetrics?.noResults();state.textContent=packs.includes(null)?'도면 자료를 불러오지 못했습니다. 연결을 확인해 주세요.':'비교에 필요한 도면과 분류 단서가 부족해 추천을 보류했습니다.';return}
    types.disabled=false;
    types.replaceChildren(...opt.map(t=>new Option(t?labels[t]+(route.held(t)?' · 보류':' + 설명문'):'설명문과 분류',t)));
    if(opt.length>1)types.add(new Option('자동 선택','auto'));
    types.value=String(t);
    function changeType(value){
     const fromHold=route.held(designType);
     manualType=value==='auto'?null:+value;
     types.value=String(manualType??route.preferred);paint();
     if(fromHold&&!route.held(designType))window.AtlasMetrics?.fallbackMove?.()
    }
    function paint(saved){
     const k=+types.value;designType=k;
     const [ids,why,grade,features]=k?packs[k-2][id]:[related[focus],'','text',[]];
     const held=grade==='hold',items=ids.map((j,n)=>({j,n,key:k+id+u[j],f:features[n]}));
     const restored=items.find(x=>u[x.j]===saved?.peer);
     let expanded=!held||!!restored,current=-1,other=false,byIntent=false;
     let wide=null, serial=0, scopeMessage='', lastDisplay='';
     controls.hidden=false;intentBox.hidden=false;
     intentBox.onclick=e=>{
      const intent=designIntents.find(x=>x[0]===e.target.dataset.intent);
      if(!intent||intent===designIntent)return;
      designIntent=intent;current=-1;byIntent=false;wide=null;scopeMessage='';serial++;
      for(const b of intentBox.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===e.target));
      render()
     };
     function render(keep=-1,reopen=false){
      choices.replaceChildren();controls.replaceChildren();
      const ratings=Object.values(prefs.rows),w=weigh25(ratings),priority=axes25.filter((_,i)=>w[i]>0).sort((a,b)=>w[axes25.indexOf(b)]-w[axes25.indexOf(a)]);
      const custom=k&&prefs.active&&ratings.length>0;
      const order=custom?apply25(items,prefs.rows):items;
      const rejected=custom?items.filter(x=>prefs.rows[x.key]?.y===-1):[];
      const canExplore=rejected.length>0&&items.filter(x=>!prefs.rows[x.key]).length>1;
      if(!canExplore)other=false;
      const baseline=other?diversify26(order,prefs.rows,rejected):order;
      const focused=designIntent!==designIntents[0];
      const ranked=focused?focusDesign(baseline,custom?prefs.rows:null,designIntent,tags,terms,focus):baseline;
      const linked=focused&&ranked.some(row=>row.shared.length||row.only.length);
      let ordered=focused&&!byIntent?baseline.map(item=>ranked.find(row=>row.n===item.n)):ranked;
      if(focused&&k){
       const trigger=document.createElement('button');
       trigger.id='dsIntentWide';trigger.type='button';
       trigger.textContent=wide?'기존 후보로 돌아가기':labels[k]+' 전체에서 더 찾기';
       trigger.setAttribute('aria-pressed',String(!!wide));
       trigger.onclick=async()=>{
        const click=++serial;
        scopeMessage='';
        if(wide){wide=null;current=-1;render();controls.querySelector('#dsIntentWide')?.focus({preventScroll:true});return}
        trigger.disabled=true;trigger.textContent='비교할 작품을 찾고 있습니다.';
        try{
         const catalog=await studyFile('intent-matches27');
         if(click!==serial||!trigger.isConnected||epoch!==turn||!modal.open)return;
         const extra=(catalog[k]?.[designIntent[0]]?.[focus]||[]).filter(j=>j!==focus&&!ids.includes(j)&&packs[k-2]?.[u[j]]&&prefs.rows[k+id+u[j]]?.y!==-1);
         const rows=extra.map((j,n)=>({j,n:100+n,key:k+id+u[j]}));
         const matches=focusDesign(rows,custom?prefs.rows:null,designIntent,tags,terms,focus).filter(x=>x.shared.length||x.only.length);
         if(matches.length)wide=matches.slice(0,5);
         else{scopeMessage='추가로 확인할 수 있는 작품이 없습니다.';window.AtlasMetrics?.noResults()}
        }catch{if(click!==serial||!trigger.isConnected)return;scopeMessage='추가 검색 자료를 불러오지 못했습니다. 다시 시도해 주세요.'}
        const restoredWide=reopen&&wide?wide.find(x=>u[x.j]===saved.peer):null;
        current=-1;render(restoredWide?.n);
        if(!reopen)controls.querySelector('#dsIntentWide')?.focus({preventScroll:true})
       };
       controls.append(trigger);
       if(reopen){trigger.click();return}
       if(wide)ordered=wide
      }
      if(!wide&&expanded&&linked&&ranked.some((row,i)=>row.n!==baseline[i].n)){
       const toggle=document.createElement('button');
       toggle.id='dsIntentSort';toggle.type='button';
       toggle.textContent=byIntent?'기본 순서로 보기':'분류 단서 많은 순으로 보기';
       toggle.setAttribute('aria-pressed',String(byIntent));
       toggle.onclick=()=>{byIntent=!byIntent;current=-1;render();controls.querySelector('#dsIntentSort')?.focus({preventScroll:true})};
       controls.append(toggle)
      }
      const top=ordered[0];
      const blurb=held?labels[k]+'에서 공간 구성이나 설계 방법이 충분히 닮은 작품을 찾지 못해 추천을 보류했습니다.':
       !k?'작품 설명에서 공통 단서를 찾았습니다. 도면은 대조하지 않았습니다.':
       custom&&top.n!==0?'이 기기에 남긴 판단을 반영했습니다.':
       grade==='checked'?'두 AI 평가자가 모두 참고할 만하다고 본 작품을 먼저 표시합니다.':
       grade==='ranked'?'같은 종류의 도면을 비교했습니다. 공간 구성과 설계 방법을 살펴보세요.':
       grade==='strong'?'AI가 공개 자료에서 공통된 설계 방법을 찾았습니다.':
       '일부 공간이나 설계 방법을 참고할 수 있는 후보입니다.';
      let summary=blurb;
      if(focused&&expanded){
       const shared=ordered.filter(x=>x.shared.length).length,only=ordered.filter(x=>x.only.length).length;
       summary=(held?'추천 보류 · ':'')+designIntent[1]+' · '+(shared?
        '후보 '+ordered.length+'개 중 '+shared+'개에 기준작과 같은 분류 단서가 있습니다.':
        only?'공통 단서는 없습니다. 후보 '+ordered.length+'개 중 '+only+'개에서만 관련 단서를 찾았습니다.':
        '후보에서 관련 단서를 찾지 못해 기존 순서를 유지합니다.');
       if(linked&&byIntent)summary+=' 공통 단서가 많은 작품부터 보여 줍니다.';
       if(custom&&items.some(x=>prefs.rows[x.key]))summary+=' 직접 남긴 평가를 우선합니다.';
       if(!k)summary+=' 도면은 대조하지 않았습니다.'
      }
      if(wide)summary=designIntent[1]+' · '+labels[k]+' '+Object.keys(packs[k-2]).length.toLocaleString('ko-KR')+'장 중 관련 분류 단서가 있는 다른 작품입니다. 실제 공간 관계는 도면에서 확인해 주세요.';
      if(!wide&&!held&&route.held(opt[0])&&manualType!==k){
       summary=(k?'평면 추천을 보류해 단면으로 비교합니다. ':'도면 추천을 보류했습니다. ')+summary
      }
      if(scopeMessage)summary=scopeMessage+' '+summary;
      state.textContent=summary+(packs.includes(null)?' 일부 도면 자료를 읽지 못했습니다.':'');
      if(k&&!wide){
       const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;controls.append(b);return b};
       if(held){
        for(const alt of route.available){
         const count=alt?packs[alt-2][id][0].length:related[focus].length;
         const name=alt?labels[alt]+' 추천':'설명문 후보';
         const jump=button(name+' '+count+'개 보기',()=>{changeType(String(alt));types.focus({preventScroll:true})});
         jump.className='dsAlternative';
        }
        if(route.available.includes(0))state.textContent+=' 설명문 후보는 도면으로 대조하지 않았습니다.';
        const toggle=button(expanded?'비교 후보 접기':'비교 후보만 살펴보기',()=>{expanded=!expanded;render();controls.querySelector('[aria-expanded]')?.focus({preventScroll:true})});
        toggle.setAttribute('aria-expanded',String(expanded));
        controls.insertAdjacentHTML('beforeend',btn('detail','기준작 상세 보기','data-uid="'+id+'"'))
       }
       if(ratings.length){
        const toggle=button('내 기준 적용',()=>{prefs.active=!prefs.active;keepPrefs();render()});
        toggle.setAttribute('aria-pressed',String(prefs.active));
        if(canExplore){
         const alt=button('다른 접근 우선',()=>{other=!other;render()});
         alt.setAttribute('aria-pressed',String(other));
         alt.title='맞지 않는다고 표시한 후보와 비교 단서가 다른 작품을 먼저 살펴봅니다.'
        }
        const summary=document.createElement('span');summary.textContent='판단 '+ratings.length+'건'+(priority.length?' · '+priority.slice(0,3).join(' · '):'');controls.append(summary);
        button('기록 지우기',()=>{if(confirm('이 기기에 남긴 설계 비교 판단만 모두 지울까요?')){prefs.rows={};prefs.active=false;keepPrefs();render()}})
       }
      }
      if(!expanded&&!wide){
       if(!lastDisplay)window.AtlasMetrics?.noResults();else window.AtlasMetrics?.recommended([]);
       lastDisplay='held';pair.replaceChildren();current=-1;publishDesign();return
      }
      const selected=ordered.find(x=>x.n===keep)||top;
      function activate(row,b){
       for(const node of choices.children)node.setAttribute('aria-pressed',node===b?'true':'false');
       const ai=k&&!held&&grade!=='ranked'&&row.n===0;
       if(current!==row.n){compare(row,k,row.n===0&&!held?why:'',ai,held&&!wide);current=row.n}
       publishDesign(u[row.j],!!wide);
       pair.querySelector('.dsRate')?.remove();
       if(!k||wide)return;
       const bar=document.createElement('div');bar.className='dsRate';
       bar.innerHTML='<div class="dsDo"><strong>설계에 참고할 만한가요?</strong><button type="button" value="1">참고돼요</button><button type="button" value="-1">맞지 않아요</button><button type="button" value="0">취소</button></div><label>중요하게 본 기준<select><option value="-1">선택 안 함</option></select></label><small></small>';
       const reason=bar.querySelector('select'),note=bar.querySelector('small');
       [0,1,2,3,6].forEach(j=>reason.add(new Option(axes25[j],j)));
       const prev=prefs.rows[row.key];reason.value=String(prev?.r??-1);
       function record(y){
        if(y===0)delete prefs.rows[row.key];
        else prefs.rows[row.key]={y,r:+reason.value};
        if(!Object.keys(prefs.rows).length)prefs.active=false;
        keepPrefs();render(row.n)
       }
       for(const b of bar.querySelectorAll('button')){
        b.hidden=b.value==='0'&&!prev;
        if(b.value!=='0')b.setAttribute('aria-pressed',String(prev?.y===+b.value));
        b.onclick=()=>record(+b.value)
       }
       reason.onchange=()=>{if(prev)record(prev.y)};
       note.textContent=other?'이번 비교에서만 맞지 않는다고 표시한 후보와 다른 단서를 우선합니다.':transient?'저장 권한이 없어 이 창에서만 기억합니다.':'이 기기에만 저장합니다. 내 기준을 켜면 평가한 후보와 자주 선택한 기준에 따라 후보 순서를 조정합니다. ‘맞지 않아요’를 누른 후보는 뒤로 갑니다.';
       pair.querySelector('.dsEvidence').before(bar)
      }
      let activeButton;
      ordered.forEach(row=>{
       const {j,n}=row, b=document.createElement('button');b.type='button';b.textContent=by[u[j]].title;
       const rat=k&&prefs.rows[row.key];
       const prefix=rat?(rat.y>0?'참고됨 · ':'맞지 않음 · '):k&&n===0&&!held?(grade==='ranked'?'자동 추천 · ':'AI 대조 · '):'';
       const sub=document.createElement('small');sub.textContent=prefix+S[by[u[j]].source]+' · '+by[u[j]].year;
       b.append(sub);
       if(focused){
        const clue=document.createElement('small');clue.className='dsClue';
        clue.textContent=row.shared.length?'공통 · '+row.shared.join(' · '):row.only.length?'비교작만 · '+row.only.slice(0,2).join(' · '):'관련 단서 없음';
        b.append(clue)
       }
       b.onclick=()=>activate(row,b);choices.append(b);
       if(row===selected)activeButton=b
      });
      activate(selected,activeButton);
      const display=(wide?'more':'base')+ordered.map(r=>r.n).join(',');
      window.AtlasMetrics?.recommended(!held||wide?ordered.map(row=>u[row.j]):[],u[focus]+'-'+k);
      lastDisplay=display;
      if(keep<0)choices.scrollLeft=0;
      else if(choices.scrollWidth>choices.clientWidth){const dx=activeButton.getBoundingClientRect().left-choices.getBoundingClientRect().left;choices.scrollLeft+=dx}
     }
     render(restored?.n,!!(saved?.wide&&saved.peer&&k&&designIntent!==designIntents[0]))
    }
    types.onchange=()=>changeType(types.value);paint(resume);
    if(!resume&&manualType!==t&&route.held(opt[0])&&!route.held(t))window.AtlasMetrics?.fallbackMove?.(true)
   }
   function populate(){
    const term=field.value.trim().toLowerCase(),hits=term?list.filter(it=>it.s.includes(term)):list;
    next.hidden=true;
    if(!hits.length){++request;lastDesign=null;intentBox.hidden=true;window.AtlasMetrics?.noResults();$('#dsControls25').replaceChildren();sel.replaceChildren();types.replaceChildren();state.textContent='일치하는 작품이 없습니다.';pair.replaceChildren();choices.replaceChildren();return}
    if(!hits.some(it=>it.i===focus))focus=hits[0].i;
    const pageSize=120;
    let offset=Math.floor(hits.findIndex(it=>it.i===focus)/pageSize)*pageSize;
    function showPage(){
     const visible=hits.slice(offset,offset+pageSize);
    sel.setAttribute('title',hits.length+'작품 중 '+visible.length+'작품 표시');sel.replaceChildren(...visible.map(({i,v})=>new Option(by[v].title+' · '+by[v].year,i)));sel.value=String(focus);
     next.hidden=hits.length<=pageSize;
     next.textContent=(offset+pageSize<hits.length?'다음 목록':'처음 목록')+' · '+(offset+1)+'–'+(offset+visible.length)+' / '+hits.length;
     update()
    }
    next.onclick=()=>{offset=offset+pageSize<hits.length?offset+pageSize:0;focus=hits[offset].i;showPage()};showPage()
   }
   field.oninput=()=>{clearTimeout(delay);delay=setTimeout(()=>{if(epoch===turn)populate()},180)};
   sel.onchange=()=>{focus=+sel.value;update()};populate()
  }catch(err){if(epoch===turn)holder.textContent='설계 검색 색인을 열지 못했습니다. 연결을 확인한 후 다시 열어 주세요.'}
 }
 function open(page){
  ++turn;screen=page;modal.dataset.page=page;clean();
  if(!modal.open)modal.showModal();
  const heading=page==='board'?'비교 보드':(page==='design'?'닮은 설계 찾기':'닮은 도면 찾기')+' <span class="ldBeta">베타</span>';
  const links=(page==='design'?btn('toDrawing','닮은 도면 찾기'):btn('design','닮은 설계 찾기'))+
    (page==='board'?btn('find','닮은 도면 찾기'):btn('board','비교 보드 <span data-ld-count></span>'));
  modal.innerHTML='<div class="ldBar"><h2 id="ldTitle">'+heading+'</h2><div>'+links+btn('close','닫기')+'</div></div><div id="ldMsg" role="status"></div><div class="ldSpace"></div>';
  modal.scrollTop=0;
  if(page==='find')find();else if(page==='design')studio();else board();
  sync();$('[data-ld="close"]').focus({preventScroll:true})
 }
 function kindSelect(){
  const kinds=type===3?[6,7,8]:[1,2,3,4];
  if(!kinds.includes(kind))kind=0;
  return '<label>도면 유형<select id="ldKind">'+choose(0,'모든 유형',kind)+kinds.map(j=>choose(j,AtlasFragments.names[j]+' 후보',kind)).join('')+'</select></label>'
 }
 function lenses(){
  return '<div id="ldLenses"><div hidden><label>찾는 형태<select id="ldForm"></select></label></div><div id="ldKindBox">'+kindSelect()+'</div>'+[['R','담론'],['S','공간 구성'],['O','설계 방법']].map(([a,n])=>
    '<label>'+n+'<select data-lens="'+a+'">'+choose('','선택 안 함',filters[a])+Four.keys.filter(k=>k[0]===a).map(k=>choose(k,Four.tag(k),filters[a])).join('')+'</select></label>'
   ).join('')+'</div>'
 }
 function find(){
  const box=$('.ldSpace');
  box.innerHTML='<div class="ldSearch"><section class="ldInput"><label>비교할 도면<select id="ldType">'+options(type)+'</select></label>'+
   '<input id="ldFile" type="file" hidden accept="image/png,image/jpeg,image/webp">'+
   '<div class="ldDrop">'+btn('file','<strong>도면 이미지 선택</strong><small>여기에 놓거나 붙여넣으세요<br>JPG · PNG · WebP　20 MB 이하</small>','','ldChoose')+
   '<canvas width="640" height="640" aria-label="도면에서 비교할 범위를 드래그하세요" hidden></canvas><div id="ldSeed"></div></div>'+
   '<div id="ldRegions" class="ldActions"></div><div class="ldActions" id="ldAdjust"></div><p id="ldHelp"></p>'+
   lenses()+'<p id="ldLensHelp"></p>'+
   '<p>이미지는 이 브라우저에서만 처리합니다. 검색 창을 닫거나 작품 상세를 열면 입력 이미지가 지워집니다.</p>'+
   '<details><summary>어떤 특징을 보나요?</summary><p>공간 연결 그래프는 평면 전체에서 선이 끊기는 위치를 찾아 가장 뚜렷하게 연결된 한 묶음을 비교합니다. 공간마다 연결된 수와 이웃 관계, 다른 공간까지 거치는 단계가 비슷한지 봅니다. 문과 창, 가구를 혼동하거나 비스듬한 벽을 놓칠 수 있습니다. 연결이 비슷하면 순위에 조금 더 반영합니다. 연결을 판독하기 어려운 작품은 기존 검색 점수를 유지합니다.</p><p>평면 연결 학습과 단면 구성 학습은 도면 3,000쌍의 유사성 판정을 바탕으로 비교 기준의 비중을 조정한 실험 기능입니다. 문이나 코어의 위치, 층간 이동 경로는 선만으로 확정하기 어렵습니다. 도면 전체를 기준으로 선택하면 사용할 수 있습니다.</p><p>같은 종류의 도면에서 선의 방향과 간격, 둘러싸인 여백, 선의 연결과 분산을 함께 봅니다. 닫힌 여백의 크기와 인접 관계, 가늘고 긴 구역의 비중, 수평선의 반복도 비교합니다. </p><p>목록에서 평면도나 단면도를 기준으로 고르면 중정, 복도, 반복되는 층과 단차 같은 공간 구성의 단서도 비교합니다. 직접 올린 평면도와 단면도는 이 기기에서만 분석합니다. ‘공간 구성’에서 ‘선과 공간’을 선택하고 보류 자료와 담론·공간 구성·설계 방법 조건을 해제하면 ‘찾는 형태’가 보입니다. 형태를 지정하면 AI가 해당 형태로 분류한 도면을 우선합니다. 평면은 회전과 반전, 단면은 좌우 반전도 비교합니다. 실의 용도나 출입 가능 여부는 판단하지 않습니다.</p><p>평면도에서는 ‘공간 연결 실험’, 단면도에서는 ‘층과 지형 실험’을 선택해 순위를 비교할 수 있습니다. 실험 모드는 도면 전체가 기준일 때 표시됩니다. 판독이 어려운 쌍은 기존 점수를 유지합니다.</p><p> 도판에 여백으로 나뉜 구역이 보이면 전체와 구역을 각각 비교합니다. 구역에 글이나 사진이 섞일 수 있습니다. 담론과 공간 구성, 설계 방법은 작품 설명의 분류를 참고합니다. 도면 유형은 이미지에서 추정한 후보입니다. 분동형은 떨어진 여러 동, 집합형은 반복 단위가 이어진 모습에 주목합니다. 실제 동선과 구조는 원문에서 확인하세요.</p></details></section>'+
   '<section class="ldOutput"><div class="ldModes" role="group" aria-label="검색 기준">'+[['layout','공간 구성'],['method','설계 방법'],['both','둘 다 닮은 작품']].map(([id,title])=>'<button type="button" data-mode="'+id+'" aria-pressed="'+(mode===id)+'">'+title+'</button>').join('')+'</div><p id="ldReason"></p><div class="ldLine"><h3 id="ldHeading"></h3><select id="ldSort" aria-label="비교할 특징">'+choose('all','선과 공간',sort)+choose('space','공간 특징 강조',sort)+choose('lines','기존 선 비교',sort)+keys.map((k,i)=>choose(i,k,sort)).join('')+'</select></div><label id="ldElementBox" hidden>비교할 건축 요소<select id="ldElement" aria-describedby="ldReason"></select></label><div id="ldScope"><label><input type="checkbox" id="ldInclude"> <span></span></label><small></small></div><div id="ldResults" aria-live="polite"></div></section></div>';
  $('.ldModes').onclick=e=>{
   const el=e.target.closest('[data-mode]');if(!el||mode===el.dataset.mode)return;
   mode=el.dataset.mode;update()
  };
  $('#ldInclude').onchange=e=>{include=e.target.checked;update()};
  $('#ldType').onchange=e=>{cue='';include=false;type=+e.target.value;manualType=type===1?null:type;if(!source)part=-1;kind=0;$('#ldKindBox').innerHTML=kindSelect();update()};
  for(const el of modal.querySelectorAll('[data-lens]'))el.onchange=()=>{filters[el.dataset.lens]=el.value;update()};
  $('#ldRegions').onclick=e=>{
   const b=e.target.closest('[data-part]');if(!b)return;
   part=Number(b.dataset.part);
   if(source)crop=part<0?null:regions[part];
   update()
  };
  $('#ldKindBox').onchange=e=>{kind=+e.target.value;update()};
  $('#ldSort').onchange=e=>{sort=e.target.value;update()};
  $('#ldElement').onchange=()=>update();
  $('#ldFile').onchange=e=>load(e.target.files[0]);
  const zone=$('.ldDrop');
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag')};
  zone.ondragleave=()=>zone.classList.remove('drag');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');load(e.dataTransfer.files[0])};
  const c=$('canvas'),point=e=>{
   const b=c.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(640,(e.clientX-b.left)*640/b.width))),Math.round(Math.max(0,Math.min(640,(e.clientY-b.top)*640/b.height)))]
  };
  c.onpointerdown=e=>{if(!source||!e.isPrimary)return;c.setPointerCapture(e.pointerId);drag=point(e)};
  c.onpointermove=e=>{if(drag)paint(point(e))};
  c.onpointercancel=()=>{drag=null;paint()};
  c.onpointerup=e=>{
   if(!drag)return;
   const [a,b]=drag,[x,y]=point(e);drag=null;
   if(Math.min(Math.abs(x-a),Math.abs(y-b))>=25){part=-2;crop=[Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b)]}
   update()
  };
  update()
 }
 let showFlow=true,flowActive=false;
 function symbols(g,segment,point){
  for(const [a,b,x,y] of g.edges){
   const p=g.nodes[a],q=g.nodes[b];segment(p[0],p[1],x,y,q[0],q[1])
  }
  for(const [x,y] of g.nodes)point(x,y)
 }
 function overlay(g,img){
  const w=img.naturalWidth,h=img.naturalHeight,unit=256/Math.max(w,h);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','ldFlowGraph');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox',[(256-w*unit)/2,(256-h*unit)/2,w*unit,h*unit].join(' '));
  let path='',nodes='';
  symbols(g,(a,b,x,y,c,d)=>{path+='M'+a+' '+b+'L'+x+' '+y+' '+c+' '+d},(x,y)=>{
   nodes+='<circle cx="'+x+'" cy="'+y+'" r="2.65"/>'
  });
  svg.innerHTML='<path d="'+path+'" stroke="white" stroke-width="2.7"/><path d="'+path+'" stroke="#eb471d" stroke-width="1.35"/>'+nodes;
  return svg
 }
 function paint(to){
  const g=$('canvas').getContext('2d');g.drawImage(source,0,0,640,640);
  let region=crop;
  if(to&&drag)region=[Math.min(drag[0],to[0]),Math.min(drag[1],to[1]),Math.abs(to[0]-drag[0]),Math.abs(to[1]-drag[1])];
  if(!to&&flowActive&&showFlow&&query?.flow){
   const [x,y,w,h]=region||[0,0,640,640],unit=Math.max(w,h)/256;
   g.save();g.translate(x+w/2-128*unit,y+h/2-128*unit);g.scale(unit,unit);
   symbols(query.flow,(a,b,x,y,c,d)=>{
    g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.lineTo(c,d);
    g.strokeStyle='white';g.lineWidth=2.7;g.stroke();g.strokeStyle='#eb471d';g.lineWidth=1.35;g.stroke()
   },(x,y)=>{
    g.beginPath();g.arc(x,y,2.65,0,Math.PI*2);g.fillStyle='#eb471d';g.fill();g.strokeStyle='white';g.lineWidth=.85;g.stroke()
   });
   g.restore()
  }
  if(!region)return;
  const [x,y,w,h]=region;
  g.fillStyle='#03070bb0';g.beginPath();g.rect(0,0,640,640);g.rect(x,y,w,h);g.fill('evenodd');
  g.strokeStyle='#f75829';g.lineWidth=3;g.strokeRect(x,y,w,h)
 }
 async function load(file){
  if(!file)return;
  if(source&&drag)drag=null;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024){message('20 MB 이하의 JPG, PNG, WebP 파일을 선택하세요.');return}
  const seq=++own;message('도면을 읽고 있습니다.');
  try{
   const img=new Image(),url=URL.createObjectURL(file);
   try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
   if(seq!==own||!modal.open||screen!=='find')return;
   if(Math.min(img.naturalWidth,img.naturalHeight)<64)throw Error();
   const c=document.createElement('canvas');c.width=c.height=1600;
   const g=c.getContext('2d'),s=1600/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;
   g.fillStyle='white';g.fillRect(0,0,1600,1600);g.imageSmoothingQuality='high';g.drawImage(img,(1600-w)/2,(1600-h)/2,w,h);
   cue='';source=c;crop=drag=null;queryUID='';detect();update()
  }catch{if(seq===own)message('이미지를 읽을 수 없습니다. 가로·세로가 64픽셀 이상인 다른 이미지를 선택하세요.')}
 }
 function grayscale(size=160){
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d'),[x,y,w,h]=crop||[0,0,640,640],s=size/Math.max(w,h);
  g.fillStyle='white';g.fillRect(0,0,size,size);g.imageSmoothingQuality='high';
  g.drawImage(source,x*2.5,y*2.5,w*2.5,h*2.5,(size-w*s)/2,(size-h*s)/2,w*s,h*s);
  const a=g.getImageData(0,0,size,size).data,gray=new Uint8ClampedArray(size*size);
  for(let i=0;i<gray.length;i++)gray[i]=a[4*i]*.299+a[4*i+1]*.587+a[4*i+2]*.114;
  return gray
 }
 function detect(){
  part=-1;
  regions=PlateSplit.regions(grayscale(),160,160).map(({x,y,w,h})=>[x*4,y*4,w*4,h*4])
 }
 function partButtons(boxes){
  const root=$('#ldRegions');
  root.hidden=!boxes.length;
  root.innerHTML=boxes.length?['전체 도판',...boxes.map((_,i)=>'구역 '+(i+1))].map((n,i)=>'<button data-part="'+(i-1)+'" aria-pressed="'+(part===i-1)+'">'+n+'</button>').join(''):''
 }
 function frame(el,box){
  if(!box)return;
  const [x,y,w,h]=box;
  el.insertAdjacentHTML('beforeend','<span class="ldFrame" aria-hidden="true" style="left:'+x/1.6+'%;top:'+y/1.6+'%;width:'+w/1.6+'%;height:'+h/1.6+'%"></span>')

 }
 async function update(){
  const seq=++turn,results=$('#ldResults'),heading=$('#ldHeading');
  message('');$('#ldFile').value='';
  flowActive=false;modal.classList.remove('ldFlowOn');
  const q=queryUID;
  if(persist)message('');
  $('.ldChoose').hidden=!!(source||q);
  $('canvas').hidden=!source;
  $('#ldSeed').innerHTML='';
  $('#ldAdjust').innerHTML=(source&&type!==1?btn('region','영역 비교'):'')+(source||q?btn('file','다른 이미지')+btn('clear','비우기'):'')+(source?btn('rotate','90° 회전')+btn('reset','범위 초기화')+'<p>도면 방향과 여백에 따라 결과가 달라집니다. 위아래를 맞추고 비교할 도면 한 장만 남겨 주세요.</p>':'');
  $('#ldHelp').textContent=source?(regions.length?'비교할 범위를 드래그하거나 나뉜 구역을 선택하세요.':'필요한 부분을 드래그하면 선택한 범위로 다시 검색합니다.'):q?'도면을 눌러 원문을 확인하세요. 구역은 도판의 여백을 기준으로 나눴습니다.':'선이 뚜렷한 도면 한 장이 좋습니다. 치수, 범례, 제목은 잘라내세요.';
  if(source)paint();
  partButtons(source?regions:[]);
  $('#ldRegions').hidden=!source||!regions.length;
  const method=mode!=='layout',basis=Four.tags(q);
  const wishes=['O','S','R'].flatMap(k=>filters[k]?[filters[k]]:method?basis.filter(x=>x[0]===k):[]);
  const ops=wishes.filter(x=>x[0]==='O');
  for(const el of modal.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',String(mode===el.dataset.mode));
  for(const el of modal.querySelectorAll('[data-lens]')){
   const k=el.dataset.lens;
   el.options[0].textContent=method&&basis.some(x=>x[0]===k)?'기준작에서 가져오기':'선택 안 함'
  }
  const selector=$('#ldSort');
  selector.hidden=mode==='method';
  const canTry=type!==1&&part<0;
  let learned=selector.querySelector('option[value="learned"]');
  if(canTry){
   if(!learned){learned=new Option('','learned');selector.add(learned,1)}
   learned.textContent=type===2?'평면 연결 학습':'단면 구성 학습'
  }else{
   learned?.remove();if(sort==='learned')sort='all'
  }
  let option=selector.querySelector('option[value="structure"]');
  if(canTry){
   if(!option){
    option=new Option('','structure');
    selector.add(option,1)
   }
   option.textContent=type===2?'공간 연결 실험':'층과 지형 실험'
  }else{
   option?.remove();if(sort==='structure')sort='all'
  }
  let route=selector.querySelector('option[value="flow"]');
  if(canTry&&type===2){
   if(!route)selector.add(new Option('공간 연결 그래프','flow'),1)
  }else{
   route?.remove();if(sort==='flow')sort='all'
  }
  const supportsVision=source&&formNames[type]&&mode==='layout'&&!include&&!wishes.length;
  const optionVision=selector.querySelector('option[value="vision"]');
  if(supportsVision){
   if(!optionVision)selector.add(new Option('공간 조직 비교 · 실험','vision'),1)
  }else{
   optionVision?.remove();
   if(sort==='vision')sort='all'
  }
  const useVision=supportsVision&&sort==='vision';
  const form=$('#ldForm'),canForm=supportsVision&&(sort==='all'||useVision);
  form.closest('div').hidden=!canForm;
  if(canForm){
   form.innerHTML=choose('','지정하지 않음',cue)+Object.entries(formNames[type]).map(([k,n])=>choose(k,n,cue)).join('');
   form.onchange=()=>{cue=form.value;update()};
   $('#ldHelp').textContent+=' 찾는 형태를 지정하거나 비교 기준에서 ‘공간 조직 비교 · 실험’을 고를 수 있습니다.'
  }
  const element=$('#ldElement');
  if(sort!=='explore19'||element.dataset.type!==String(type))$('#ldElementBox').hidden=true;
  selector.value=sort;
  $('#ldInclude').checked=include;
  $('#ldScope span').textContent=type===1?'지도·분석도와 보류 자료 포함':'복합 도판과 보류 자료 포함';
  $('#ldScope small').textContent='';
  $('#ldLensHelp').textContent=wishes.length?'비교 조건　'+wishes.map(Four.tag).join(' · '):'필요한 조건을 선택하면 일치하는 작품을 우선합니다.';
  $('#ldReason').textContent=mode==='layout'?'도면의 선과 여백, 구역 배치를 비교합니다.':mode==='method'?'설명문에서 설계 방법이 겹치는 작품을 찾습니다. 공간 구성과 담론도 같이 봅니다.':'도면이 가까운 상위 10% 안에서 설계 방법이 겹치는 작품을 찾습니다.';
  heading.textContent='도면 색인을 읽고 있습니다';results.innerHTML='';
  try{
   const pack=await index(type);if(turn!==seq)return;
   if(pack.basic){
    message('추가 도판을 읽지 못해 기존 도면만 보여드립니다. 온라인에서 다시 열어 주세요.');
    kind=0;$('#ldKind').value=0;$('#ldKind').disabled=true
   }else $('#ldKind').disabled=false;
   const ref=pack.map.get(q);
   const canExplore=ref&&!ref.flag&&!source&&canTry&&mode==='layout'&&!kind&&!include&&!wishes.length&&!pack.basic&&!pack.noRelations;
   const beta=selector.querySelector('option[value="explore19"]');
   if(canExplore){
    if(!beta)selector.add(new Option('건축 요소별 추천 · 베타','explore19'),1);
    if(sort!=='explore19')$('#ldHelp').textContent+=' 비교 기준에서 ‘건축 요소별 추천 · 베타’를 선택할 수 있습니다.'
   }else{
    beta?.remove();
    if(sort==='explore19'){
     sort='all';$('#ldElementBox').hidden=true;
     message('건축 요소별 추천을 종료했습니다. 목록의 평면도·단면도에서 전체 도판을 선택하고 검색 조건을 해제하면 다시 이용할 수 있습니다.')
    }
   }
   selector.value=sort;
   if(q){
    if(ref&&type!==1)$('#ldAdjust').insertAdjacentHTML('afterbegin',btn('region','영역 비교','data-uid="'+q+'"'));
    if(!ref?.parts[part])part=-1;
    partButtons(ref?.parts||[]);
    $('#ldSeed').innerHTML=(ref?sheet({...ref,box:ref.parts[part]?.box}):'')+title(q);
    if(!ref){window.AtlasMetrics?.noResults();heading.textContent='이 작품에 비교할 '+labels[type]+'가 없습니다';results.textContent='다른 도면 종류를 선택하거나 이미지를 직접 넣어 보세요.';return}
   }
   const gray=source?grayscale():null,raw=gray?AtlasLines.extract(gray):null;
   if(source&&!raw){heading.textContent='선이 충분히 보이지 않습니다';results.textContent='범위를 바꾸거나 더 선명한 도면을 선택하세요.';return}
   query=ref?(ref.parts[part]||ref):raw?{vec:AtlasLines.encode(raw,pack.mean,pack.inv),shape:AtlasFusion.describe(gray,type),graph:DrawingRelations.describe(gray,type)}:null;
   if((sort==='structure'||sort==='learned'||sort==='flow')&&query&&mode!=='method'){
    const basic=' 기존 선과 공간 기준으로 표시합니다.';
    try{
     if(!pack.structureReady){
      const raw=await binary('structure'+type);
      if(seq!==turn)return;
      DrawingStructure.attach(pack,raw,type);pack.structureReady=true
     }
     if(source)query.structure=DrawingStructure.extract(grayscale(256),type);
     if(!query.structure?.some(Boolean))$('#ldReason').textContent='기준 도면에서 비교할 공간 특징이 뚜렷하지 않습니다.'+basic;
     else if(sort==='learned'||sort==='flow')$('#ldReason').textContent+=(type===2?' 벽의 틈과 긴 통로, 작은 실의 밀집과 안쪽 빈 공간을 비교합니다.':' 지면 높이의 변화, 층 사이의 빈 공간과 계단처럼 이어지는 선을 비교합니다.')+' 실제 동선은 원본에서 확인해 주세요.';
     else $('#ldReason').textContent+=(type===2?' 닫힌 공간들의 크기와 인접 관계를 더 봅니다.':' 층의 반복과 지붕선, 지면의 높이 차를 더 봅니다.')
    }catch{
     if(seq!==turn)return;
     $('#ldReason').textContent='공간 분석 자료를 불러오지 못했습니다.'+basic
    }
   }
   const graphMode=type===2&&sort==='flow'&&mode!=='method';
   if(graphMode){
    const reason=$('#ldReason');
    try{
     if(!pack.flowReady){
      const flow=await binary('flow2');if(seq!==turn)return;
      PlanFlow.attach(pack,flow);pack.flowReady=true
     }
     if(source&&query)query.flow=PlanFlow.profile(PlanFlow.extract(grayscale(256)));
     flowActive=!!query?.flow||!query;
     if(flowActive){
      const g=query?.flow;
      reason.textContent=g?'기준 평면에서 공간 '+g.nodes.length+'곳과 연결 '+g.edges.length+'개를 추정했습니다. ':'연결을 추정할 수 있는 평면을 골라 보세요. ';
      reason.append('점은 공간, 선은 벽의 틈을 사이에 둔 연결 후보입니다. 실제 동선은 원본에서 확인해 주세요.');
      const toggle=document.createElement('button');
      toggle.type='button';toggle.className='ldFlowToggle';
      function refresh(){
       modal.classList.toggle('ldFlowOn',showFlow);
       toggle.setAttribute('aria-pressed',String(showFlow));
       toggle.textContent=showFlow?'연결선 숨기기':'연결선 보기';
       if(source)paint()
      }
      toggle.onclick=()=>{showFlow=!showFlow;refresh()};reason.append(toggle);refresh()
     }else reason.textContent='세 공간 이상 이어지는 부분을 찾지 못했습니다. '+(pack.structureReady&&query.structure?.some(Boolean)?'평면 연결 학습':'선과 공간')+' 기준으로 표시합니다.'
    }catch{
     if(seq!==turn)return;
     flowActive=false;
     reason.textContent='연결 자료를 읽지 못했습니다. '+(pack.structureReady&&query?.structure?.some(Boolean)?'평면 연결 학습':'선과 공간')+' 기준으로 표시합니다.'
    }
   }
   const available=pack.items.filter(x=>x.u!==q&&(!kind||x.kind===kind));
   const unknown=pack.noRelations||pack.basic;
   $('#ldInclude').disabled=!!unknown;
   let list=available.filter(x=>include||!x.flag);
   if(flowActive&&!query)list=list.filter(x=>x.flow);
   const total=list.length,held=available.filter(x=>x.flag).length;
   $('#ldScope small').textContent=unknown?'분류 파일을 불러오지 못해 전체 자료를 표시합니다.':fmt(held)+(include?'개 포함':'개 제외');
   if(ref?.flag)$('#ldReason').textContent+=' 기준 도면은 '+DrawingRelations.names[ref.flag]+' 후보입니다. 원문을 확인하세요.';
   if(!total){window.AtlasMetrics?.noResults();heading.textContent='조건에 맞는 후보가 없습니다';results.textContent='다른 도면 유형을 고르거나 보류 자료를 포함해 보세요.';hydrate();return}
   if(method&&!ops.length){
    heading.textContent='어떤 설계 방법을 찾으세요?';
    const prompt=document.createElement('button');prompt.className='ldPrompt';prompt.textContent='설계 방법 선택';
    prompt.onclick=()=>{const el=$('[data-lens="O"]');el.scrollIntoView({block:'center'});el.focus()};
    results.append(prompt);$('#ldReason').textContent=q?'기준작에 설계 방법 분류가 없습니다. 직접 선택해 주세요.':'이미지에서 설계 의도를 추측하지 않습니다. 설계 방법을 선택하거나 예시 작품을 기준으로 지정하세요.';
    if(!query&&mode==='method'){
     const quick=document.createElement('button');quick.className='ldPrompt';quick.textContent='예시 작품 보기';quick.onclick=()=>{mode='layout';update()};results.append(quick)
    }
    hydrate();return
   }
   if(mode==='both'&&!query){
    heading.textContent='비교할 도면이 필요합니다';
    results.textContent='도면을 선택하거나 공간 구성에서 기준작을 골라 주세요.';return
   }
   const exploring=sort==='explore19';
   if(exploring){
    heading.textContent='건축 요소별 추천을 읽고 있습니다';
    $('#ldReason').textContent='목록에서 선택한 도면 전체를 기준으로 최대 5작품을 추천합니다.';
    const data=await explore19(pack,type);
    if(seq!==turn)return;
    if(!data){
     heading.textContent='추천 자료를 불러오지 못했습니다';
     results.innerHTML=btn('retry','다시 시도','','ldPrompt');
     hydrate();return
    }
    if(element.dataset.type!==String(type)){
     element.dataset.type=type;
     element.innerHTML=data.elements.map(e=>choose(e.id,e.label,'all')).join('')
    }
    const row=data.queries[q],ids=row?.[element.value];
    $('#ldElementBox').hidden=!row;
    if(row){
     $('#ldReason').textContent=elementNote(type,element.value)
    }
    list=Array.isArray(ids)?[...new Set(ids)].map(id=>pack.map.get(id)).filter(x=>x&&x!==ref&&!x.flag).slice(0,5):[];
    if(!list.length){
     window.AtlasMetrics?.noResults();
     heading.textContent=Array.isArray(ids)&&!ids.length?'비슷하다고 판단할 근거가 부족합니다':'이 도면의 추천 자료가 없습니다';
     results.innerHTML='<div class="ldNoPicks">'+(row?'다른 건축 요소를 선택하거나 ':'')+'기존 검색으로 비교해 보세요. '+btn('basic','선과 공간으로 보기','','ldPrompt')+'</div>';
     hydrate();return
    }
    heading.textContent=labels[type]+' 추천 '+list.length+'작품'
   }else if(query||wishes.length){
    const metric=useVision?'all':sort;
    list=DrawingRelations.rank(list,query,type,mode,metric,wishes,u=>Four.tags(u),AtlasFusion);
    if(canForm&&(cue||useVision)){
     const table=!unknown&&await layouts(pack,type);
     if(seq!==turn)return;
     if(table&&list.length){
      let model=null;
      if(useVision){
       $('#ldReason').textContent='도면의 공간 구성을 비교하고 있습니다.';
       pack.vision??=binary('vision'+type).then(b=>DrawingVision.parse(b,type,table)).catch(()=>{delete pack.vision;return null});
       model=await pack.vision;
       if(seq!==turn)return
      }
      const result=model&&DrawingVision.rank(list,type,gray,table,model,cue);
      const ranked=result||(cue&&byForm(list,type,gray,table,cue));
      if(ranked&&(!cue||ranked.matched))list=ranked.results;
      const lead=!cue?'':ranked.matched?'‘'+formNames[type][cue]+'’로 분류된 '+fmt(ranked.matched)+'작품을 우선합니다. ':'선택한 형태가 없어 선과 여백으로 비교합니다. ';
      const note=result?'굵은 선과 빈 공간의 연결을 추정합니다. 실제 벽과 동선은 원본을 확인해 주세요.':
       useVision?(model?'구조를 판독하기 어려워 기본 비교로 표시합니다.':'공간 조직 자료를 읽지 못해 기본 비교로 표시합니다. 다른 기준을 골랐다가 다시 시도해 주세요.'):
       ranked?.shape?'바깥 여백을 줄여 선의 분포와 공간 구성을 비교합니다.':'선과 여백을 기준으로 비교합니다.';
      $('#ldReason').textContent=lead+(cue&&!ranked.matched?'':note)
     }else $('#ldReason').textContent='형태 자료를 읽지 못해 선과 여백으로 비교합니다. 형태를 다시 선택해 주세요.'
    }
    if(ref&&query===ref&&!ref.flag&&!unknown&&!include&&!kind&&!wishes.length&&mode==='layout'&&sort==='all'&&[2,3].includes(type)){
     const ids=await shortlist(pack,type,q);
     if(seq!==turn)return;
     if(ids&&new Set(ids).size===3){
      const picks=ids.map(id=>list.find(row=>row.u===id));
      if(picks.every(Boolean)){
       list=picks.concat(list.filter(row=>!ids.includes(row.u)));
       $('#ldReason').textContent='처음 세 작품은 AI가 도면을 비교해 골랐습니다. 첫 작품은 주된 공간 구성을 한 번 더 비교해 선정했습니다. 이후에는 선과 여백을 기준으로 보여드립니다.'
      }
     }
    }
    heading.textContent=(flowActive?'평면도':labels[type])+' '+fmt(list.length)+'작품'+(method?' · 방법 일치':query?' 중 가까운 순서':' · 조건 일치순');
    if(!list.length){window.AtlasMetrics?.noResults();heading.textContent='공통된 설계 방법을 찾지 못했습니다';results.textContent='다른 설계 방법을 선택하거나 공간 구성으로 비교해 보세요.';hydrate();return}
    list=list.slice(0,12)
   }else{
    heading.textContent=labels[type]+' 예시 · '+fmt(total)+'작품';
    const pool=list.filter(x=>!basket.includes(x.u));
    const sources=new Set(),selected=[];
    for(let i=0;i<pool.length&&selected.length<6;i++){
     const x=pool[flowActive?i:(17+i*113)%pool.length],s=by[x.u].source;
     if(!sources.has(s)){sources.add(s);selected.push(x)}
    }
    list=selected.length?selected:pool.slice(0,6)
   }
   results.innerHTML=list.map((x,i)=>{
    let similar='';
    if(!exploring&&query&&mode!=='method'){
     const diff=[],sd=[];
     AtlasLines.distance(query.vec,x.hit.vec,type,diff);
     const closest=(names,arr)=>names[arr.indexOf(Math.min(...arr))];
     similar=closest(keys,diff);
     if(sort!=='lines'&&sort.length!==1&&query.shape.some(Boolean)&&x.hit.shape.some(Boolean)){
      SpaceShape.distance(query.shape,x.hit.shape,sd);
      similar+=' · '+closest(SpaceShape.names,sd)
     }
    }
    const net=flowActive&&pack.map.get(x.u)?.flow;
    const graphNote=net?'<p class="ldFlowNote">공간 '+net.nodes.length+'곳 · 연결 '+net.edges.length+'개 추정</p>':flowActive?'<p class="ldFlowNote">연결 단서 부족 · 기존 기준 적용</p>':'';
    const note=graphNote+(x.flag?'<small class="ldTint">'+DrawingRelations.names[x.flag]+' 후보</small> ':'')+(x.kind?'<p class="ldKind">'+AtlasFragments.names[x.kind]+' 후보</p>':'')+(x.region?'<small>복합 도판에서 추출</small> ':'')+(x.box?'<small class="ldTint">일부 구역 비교</small> ':'')+(wishes.length?'<p class="ldMatch">'+(x.matches.length?'일치　'+x.matches.map(Four.tag).join(' · '):'선택 조건 일치 없음')+'</p>':'');
    return '<article>'+sheet(flowActive?{...x,box:null}:x)+title(x.u)+note+(similar?'<p>가까운 특징　'+similar+'</p>':'')+'<div class="ldActions">'+pick(x.u)+'<button data-shelf="item" data-kind="'+type+'" data-uid="'+x.u+'">도면 담기</button>'+btn('seed','기준으로','data-uid="'+x.u+'"')+(type!==1?btn('region','영역 비교','data-uid="'+x.u+'"'):'')+'</div></article>'
   }).join('');
   window.AtlasMetrics?.recommended(query||wishes.length?list.map(x=>x.u):[],type+'-'+(queryUID||''));
   sync();hydrate()
  }catch(e){if(seq===turn){heading.textContent='도면 색인을 불러오지 못했습니다';results.innerHTML=btn('retry','다시 시도')}}
 }
 function add(u){
  if(!by[u]?.main)return;
  if(basket.includes(u)){
   if(notes[u]&&!confirm('비교 보드에서 빼면 이 보드에 적은 메모도 지워집니다. 계속할까요?'))return;
   basket=basket.filter(x=>x!==u);delete notes[u]
  }else if(basket.length<4)basket.push(u);
  save();if(modal.open&&screen==='board')board()
 }
 function board(){
  const seq=++turn,box=$('.ldSpace');
  const works=basket.map(u=>by[u]);message('');
  box.innerHTML='<div class="ldPrintCaption">Diploma Atlas　/　졸업설계 담론 지도　·　도면별 축척이 다릅니다. 작품명 아래의 링크에서 원문을 확인하세요.</div><div class="ldBoardBar"><div><label>도면 선택<select id="ldView">'+options(view,true)+'</select></label>'+
    btn('print','인쇄 · PDF 저장','disabled')+'</div><span>최대 4작품 · 비교 메모와 선택은 이 브라우저에 저장됩니다.</span></div>'+
    '<div class="ldLookup"><input id="ldQ" type="search" placeholder="작품명이나 설계자로 추가" aria-label="보드에 추가할 작품 검색" maxlength="150">'+btn('saved','저장한 작품에서 추가')+'</div><div id="ldMatches"></div>'+
    '<p class="ldScrollHint">옆으로 밀어 다른 작품도 비교하세요.</p><div id="ldScroll"><div id="ldGrid" style="--cols:'+Math.max(2,basket.length)+'"></div></div>'+
    '<p class="ldFine">도면마다 축척이 다릅니다. 원문에서 치수와 방향을 확인하세요. 자동 분류된 도면이 없으면 빈칸으로 표시합니다.</p>';
  $('#ldView').onchange=e=>{view=+e.target.value;board()};
  $('#ldQ').oninput=()=>match(false);
  const grid=$('#ldGrid');
  if(!works.length){
   $('.ldScrollHint').hidden=true;
   grid.innerHTML='<p class="ldEmpty">나란히 볼 작품을 추가하세요. 도면 검색 결과와 작품 상세에서도 보드에 담을 수 있습니다.</p>';
   sync();return
  }
  const row=(s,fn,cl='')=>'<div class="ldRow '+cl+'"><h3>'+s+'</h3>'+works.map((x,i)=>'<div>'+fn(x,i)+'</div>').join('')+'</div>';
  let str=row('작품',(x,i)=>title(x.uid)+'<a class="ldCitation" href="./?view=work&amp;id='+x.uid+'">'+esc([x.author,x.id].filter(Boolean).join(' · '))+'</a>'+'<div class="ldActions">'+(i?btn('left','앞으로','data-uid="'+x.uid+'"'):'')+btn('pick','빼기','data-uid="'+x.uid+'"')+'</div>','ldColumns');
  const types=view?[view]:[1,2,3];
  for(const t of types)str+=row(labels[t],r=>'<div data-cell="'+t+'-'+r.uid+'">불러오는 중</div>','ldDrawings');
  const common=works.length>1?Four.tags(works[0].uid).filter(k=>works.every(x=>Four.tags(x.uid).includes(k))):[];
  for(const [name,prefix]of [['공간 구성','S'],['설계 방법','O'],['프로그램','P']]){
   str+=row(name,x=>Four.tags(x.uid).filter(k=>k[0]===prefix).map(k=>'<span class="'+(common.includes(k)?'ldCommon':'')+'">'+esc(Four.tag(k))+'</span>').join(' · ')||'—')
  }
  str+=row('메모',r=>'<textarea aria-label="'+esc(r.title)+' 비교 메모" data-memo="'+r.uid+'" maxlength="700" placeholder="참고할 점을 적어 두세요.">'+esc(notes[r.uid]||'')+'</textarea><div class="ldPrintNote">'+esc(notes[r.uid]||'')+'</div>');
  grid.innerHTML=str;
  $('.ldScrollHint').hidden=basket.length<3;
  for(const el of grid.querySelectorAll('textarea'))el.oninput=()=>{notes[el.dataset.memo]=el.value;el.nextElementSibling.textContent=el.value;save()};
  sync();
  if(common.some(x=>'SOP'.includes(x[0])))message('모든 작품이 공유하는 분류를 주황색으로 표시했습니다.');
  Promise.allSettled(types.map(async t=>{
   try{
    const pack=await index(t);if(seq!==turn)return;
    for(const r of works){
     const x=pack.map.get(r.uid);
     $('[data-cell="'+t+'-'+r.uid+'"]').innerHTML=x?sheet(x)+'<div class="ldSource" data-doc="'+x.id+'"></div>':'<span class="ldNo">자료 없음</span>'
    }
   }catch{
    if(turn===seq)for(const r of works)$('[data-cell="'+t+'-'+r.uid+'"]').innerHTML=btn('retry','다시 불러오기')
   }
  })).then(async()=>{
   if(seq!==turn)return;
   await hydrate();
   if(seq!==turn)return;
   await Promise.allSettled([...grid.querySelectorAll('img')].map(img=>img.decode()));
   if(seq!==turn)return;
   $('[data-ld="print"]').disabled=false;
   try{
    for(const el of grid.querySelectorAll('[data-doc^="region-"]'))el.innerHTML=origin(el.dataset.doc.split('-')[2]);
    const ev=(await getDrawingIndex()).evidence;
    if(seq===turn)for(const el of modal.querySelectorAll('[data-doc]:not([data-doc^=region-])'))el.innerHTML=drawingLink(ev[el.dataset.doc],'도면')
   }catch{if(seq===turn)message('기관 원문 링크를 불러오지 못했습니다.')}
  })
 }
 function match(saved){
  const term=$('#ldQ').value.trim().toLowerCase();
  const out=$('#ldMatches');
  if(!saved&&!term){out.replaceChildren();return}
  const rows=(saved?Discover.savedIds().map(u=>by[u]):all).filter(r=>r?.main&&!basket.includes(r.uid)&&(saved||[r.title,r.author,r.id].some(s=>s?.toLowerCase().includes(term))));
  out.innerHTML=rows.slice(0,saved?120:12).map(r=>'<div><span>'+esc(r.title)+'　<small>'+label(r.uid)+'</small></span>'+pick(r.uid)+'</div>').join('')||'<p>추가할 작품이 없습니다.</p>';
  sync()
 }
 function origin(u){
  return '<a href="'+esc(by[u].url)+'" rel="noopener noreferrer" target="_blank">작품 원문</a>'
 }
 // Use the untouched input for analysis. Display canvases alone carry annotations.
 async function compareRegion(t,u,input,initial){
  const dialog=document.createElement('dialog');
  dialog.className='ldZoom ldRegion';dialog.setAttribute('aria-labelledby','ldRegionTitle');
  dialog.innerHTML='<div class="ldBar"><h3 id="ldRegionTitle">'+labels[t]+' · 영역 비교 (베타)</h3><button>닫기</button></div>'+
   '<div class="ldRegionBody"><div class="ldSelectArea" hidden>'+
   '<p id="ldRegionHint">도면을 드래그해 비교할 범위를 정하세요. 방향키로 이동하고 Shift와 방향키로 크기를 바꿀 수 있습니다.</p>'+
   '<canvas tabindex="0" class="ldRegionEdit" aria-label="도면 범위 선택" aria-describedby="ldRegionHint"></canvas></div>'+
   '<div class="ldRegionTools"><button class="ldRun">비슷한 영역 찾기</button><button class="ldRestore">범위 초기화</button>'+
   '<button class="ldReselect" hidden>영역 다시 선택</button><button class="ldContext" hidden aria-pressed="false">전체 도면 보기</button>'+
   '<button class="ldParts" aria-pressed="false">추정 요소 보기</button></div>'+
   '<p class="ldRegionKey" hidden></p><p role="status">도면을 불러오고 있습니다.</p>'+
   '<div class="ldRegionResults" hidden><div class="ldRegionPair">'+
   '<div><strong>선택 영역</strong><canvas aria-label="기준 도면"></canvas><div></div></div>'+
   '<div><strong>유사 영역 후보</strong><canvas aria-label="비교 도면"></canvas><div></div></div></div>'+
   '<p>'+ (u?'전체 구성이 닮은 작품도 함께 찾습니다. ':'')+'주황색 테두리는 선과 여백이 비슷한 구역입니다. 전체 도면에서 연결 방식을 확인하세요.</p>'+
   '<div class="ldRegionChoices" role="group" aria-label="비교할 작품 선택"></div></div></div>';
  const el=s=>dialog.querySelector(s),edit=el('.ldRegionEdit'),msg=el('[role=status]'),run=el('.ldRun'),
   restore=el('.ldRestore'),context=el('.ldContext'),again=el('.ldReselect'),toggle=el('.ldParts'),
   choices=el('.ldRegionChoices'),pair=dialog.querySelectorAll('.ldRegionPair canvas'),legend=el('.ldRegionKey');
  const colors={wall:['벽','#e65418'],room:['실','#188ada'],column:['기둥','#a842cc'],stair:['계단','#0ba282'],core:['코어','#d22a65']};
  const detections=new WeakMap(),clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
  let box=initial||[.25,.25,.5,.5],overlay=false,full=false,anchor=null,epoch=0,match=null;
  el('.ldRegionTools').hidden=true;
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclose=()=>dialog.remove();el('button').onclick=()=>dialog.close();
  document.body.append(dialog);dialog.showModal();
  async function plate(id){
   const img=new Image();img.src='./plates/'+t+id+'.webp';await img.decode();
   const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
   c.getContext('2d').drawImage(img,0,0);return c
  }
  try{input??=await plate(u)}catch{msg.textContent='도면을 불러오지 못했습니다. 연결을 확인하고 다시 열어 주세요.';return}
  if(!dialog.open)return;
  function draw(out,src,rect,zoom){
   const W=src.width,H=src.height,[x,y,w,h]=rect.map((v,i)=>v*(i%2?H:W));
   const p=zoom ? .08*Math.max(w,h):0,l=zoom?Math.max(0,x-p):0,top=zoom?Math.max(0,y-p):0;
   const width=zoom?Math.min(W,x+w+p)-l:W,height=zoom?Math.min(H,y+h+p)-top:H;
   const scale=Math.min(4,1800/Math.max(width,height));
   out.width=Math.max(1,Math.round(width*scale));out.height=Math.max(1,Math.round(height*scale));
   const g=out.getContext('2d');g.scale(out.width/width,out.height/height);g.translate(-l,-top);g.drawImage(src,0,0);
   const unit=Math.max(width,height)/420;
   if(overlay){
    if(!detections.has(src))detections.set(src,globalThis.AtlasRegion20.parts(src,t));
    for(const {kind,box:[a,b,c,d]} of detections.get(src)){
     if(!colors[kind]||!shown.has(kind))continue;
     const color=colors[kind][1];
     g.lineWidth=1.2*unit;g.strokeStyle=color;g.fillStyle=color+'22';
     g.fillRect(a*W,b*H,c*W,d*H);g.strokeRect(a*W,b*H,c*W,d*H)
    }
   }
   g.fillStyle='#05070b88';g.beginPath();g.rect(0,0,W,H);g.rect(x,y,w,h);g.fill('evenodd');
   g.strokeStyle='#fff';g.lineWidth=3*unit;g.strokeRect(x,y,w,h);
   g.strokeStyle='#ee4a1f';g.lineWidth=1.8*unit;g.strokeRect(x,y,w,h)
  }
  function redraw(){
   if(!again.hidden){
    draw(pair[0],input,box,!full);
    if(match)draw(pair[1],match.img,match.box,!full)
   }else draw(edit,input,box,false)
  }
  function editing(on){
   el('.ldSelectArea').hidden=run.hidden=restore.hidden=!on;
   el('.ldRegionResults').hidden=context.hidden=again.hidden=on;
   msg.textContent='';run.disabled=false;dialog.scrollTop=0;redraw();
   (on?edit:again).focus({preventScroll:true})
  }
  const shown=new Set(t===2?['wall','room','column']:['wall']);
  legend.innerHTML=Object.entries(colors).filter(([k])=>t===2||['wall','stair'].includes(k)).map(([k,[name,color]])=>
   '<label style="--mark:'+color+'"><input type="checkbox" value="'+k+'" '+(shown.has(k)?'checked':'')+'><span>'+name+' 후보</span></label>').join('')+
   '<small>선과 여백을 바탕으로 추정한 위치입니다. 가구나 치수선도 표시될 수 있습니다. '+(t===2?'계단과 코어는':'계단은')+' 오인식이 잦아 기본 표시에서 제외했습니다.</small>';
  legend.onchange=e=>{const k=e.target.value;if(!colors[k])return;if(e.target.checked)shown.add(k);else shown.delete(k);redraw()};
  toggle.onclick=()=>{
   overlay=!overlay;legend.hidden=!overlay;toggle.setAttribute('aria-pressed',overlay);
   toggle.textContent=overlay?'추정 요소 숨기기':'추정 요소 보기';redraw()
  };
  context.onclick=()=>{
   full=!full;context.setAttribute('aria-pressed',full);context.textContent=full?'영역 확대 보기':'전체 도면 보기';redraw()
  };
  function setBox(next){
   ++epoch;run.disabled=false;box=next;redraw();
   const [a,b,w,h]=box.map(v=>Math.round(100*v));
   msg.textContent='왼쪽 '+a+'% · 위 '+b+'%　너비 '+w+'% · 높이 '+h+'%'
  }
  restore.onclick=()=>{setBox([0,0,1,1]);edit.focus()};
  again.onclick=()=>{++epoch;match=null;editing(true)};
  const point=e=>{
   const r=edit.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]
  };
  edit.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   edit.setPointerCapture(e.pointerId);anchor=point(e)
  };
  edit.onpointermove=e=>{
   if(!anchor||!e.isPrimary)return;
   const [a,b]=anchor,[x,y]=point(e),w=Math.abs(a-x),h=Math.abs(b-y);
   if(Math.min(w,h)>=.02)setBox([Math.min(a,x),Math.min(b,y),w,h])
  };
  edit.onpointerup=e=>{if(e.isPrimary){edit.onpointermove(e);anchor=null}};
  edit.onpointercancel=()=>{anchor=null};
  edit.onkeydown=e=>{
   const step={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key];
   if(!step)return;
   e.preventDefault();const [dx,dy]=step,[x,y,w,h]=box;
   setBox(e.shiftKey?[x,y,clamp(w+dx,.02,1-x),clamp(h+dy,.02,1-y)]:[clamp(x+dx,0,1-w),clamp(y+dy,0,1-h),w,h])
  };
  function caption(c,id){
   const host=c.nextElementSibling;
   if(!id){host.textContent='내 이미지';return}
   const b=document.createElement('button');b.textContent=by[id].title+' · 작품 보기';
   b.onclick=()=>{dialog.close();modal.close();details(by[id])};host.replaceChildren(b)
  }
  async function select(row,b){
   const token=++epoch;
   for(const item of choices.children)item.setAttribute('aria-pressed',item===b);
   match=null;pair[1].width=1;caption(pair[1],row.uid);
   msg.textContent='비교 도면을 불러오고 있습니다.';
   try{
    const img=await plate(row.uid);
    if(!dialog.open||epoch!==token)return;
    match={img,box:row.box};msg.textContent='';redraw()
   }catch{if(token===epoch)msg.textContent='이 도면을 불러오지 못했습니다. 작품을 다시 선택해 주세요.'}
  }
  run.onclick=async()=>{
   const token=++epoch;run.disabled=true;msg.textContent='비슷한 영역을 찾고 있습니다.';
   try{
    const rows=await globalThis.AtlasRegion20.search(input,t,box,u);
    if(!dialog.open||token!==epoch)return;
    const hits=rows.filter(r=>by[r.uid]&&r.uid!==u);
    if(!hits.length){run.disabled=false;msg.textContent='비슷한 영역을 찾지 못했습니다. 선이 뚜렷한 부분으로 범위를 바꿔 보세요.';return}
    choices.replaceChildren();
    hits.forEach((row,i)=>{
     const b=document.createElement('button'),n=document.createElement('span');
     n.textContent=String(i+1).padStart(2,'0');b.append(n,by[row.uid].title);
     b.onclick=()=>select(row,b);choices.append(b)
    });
    caption(pair[0],u);editing(false);select(hits[0],choices.firstElementChild)
   }catch{if(token===epoch){run.disabled=false;msg.textContent='영역 자료를 읽지 못했습니다. 연결을 확인한 뒤 다시 시도하세요.'}}
  };
  el('.ldRegionTools').hidden=false;editing(true)
 }
 async function enlarge(t,u){
  const seq=turn,x=(await index(t)).map.get(u);if(turn!==seq||!x)return;
  const z=document.createElement('dialog');z.className='ldZoom';z.setAttribute('aria-label',labels[t]+' 확대');
  z.innerHTML='<div class="ldBar"><h3>'+esc(by[u].title)+' · '+labels[t]+'</h3><button>닫기</button></div><div class="ldZoomBar"><label>확대 <input type="range" min="1" max="5" step=".1" value="1"></label><span>축소 도면</span><div></div></div><div class="ldViewport"></div>';
  document.body.append(z);z.showModal();z.onclose=()=>z.remove();
  z.onkeydown=e=>e.stopPropagation();z.querySelector('button').onclick=()=>z.close();
  const container=z.querySelector('.ldViewport'),slider=z.querySelector('input'),note=z.querySelector('.ldZoomBar span');
  slider.oninput=()=>container.style.setProperty('--zoom',slider.value);
  let img;
  try{
   img=await picture(x,()=>z.open,true);
   if(!z.open)return;
   container.append(img);note.textContent=Math.max(img.naturalWidth,img.naturalHeight)+' px'
  }catch{note.textContent='미리보기를 가져올 수 없습니다'}
  try{
   if(x.region){z.querySelector('.ldZoomBar div').innerHTML=origin(u);note.textContent='복합 도판에서 자동 추출 · 원문에서 확인하세요';return}
   const ev=(await getDrawingIndex()).evidence[x.id];if(!z.open||!ev)return;
   z.querySelector('.ldZoomBar div').innerHTML=drawingLink(ev,'원문');
   if(ev[2]){note.textContent+=' · PDF에서 상세 확인';return}
   if(!z.open||navigator.connection?.saveData)return;
   const full=new Image();full.referrerPolicy='no-referrer';full.alt=labels[t];full.src=ev[1];
   await full.decode();if(z.open&&(!img||Math.max(full.naturalWidth,full.naturalHeight)>Math.max(img.naturalWidth,img.naturalHeight))){container.replaceChildren(full);note.textContent='기관 원본'}
  }catch{if(!img)note.textContent='기관 원본을 불러올 수 없습니다'}
 }
 document.addEventListener('click',e=>{
  const el=e.target.closest('[data-ld]');if(!el)return;
  e.preventDefault();e.stopPropagation();
  const {ld:cmd,uid:u,t}=el.dataset;
  switch(cmd){
   case 'find':case 'board':open(cmd);break;
   case 'close':modal.close();break;
   case 'clear':reset();kind=0;filters={R:'',O:'',S:''};find();break;
   case 'file':$('#ldFile').click();break;
   case 'pick':add(u);break;
   case 'saved':$('#ldQ').value='';match(true);break;
   case 'left':{const i=basket.indexOf(u);if(i>0){basket.splice(i-1,0,...basket.splice(i,1));save();board()}break}
   case 'detail':modal.close();details(by[u]);break;
   case 'print':window.print();break;
   case 'zoom':enlarge(+t,u);break;
   case 'region':compareRegion(type,u||'',u?null:source,u?null:crop?.map(n=>n/640));break;
   case 'design':
    designUID=u||(modal.open&&screen==='find'?queryUID:'')||designUID;
    open('design');break;
   case 'toDrawing':case 'seed':{
    const u=cmd==='toDrawing'?designUID:el.dataset.uid;
    if(!u){open('find');break}
    if(cmd==='toDrawing'&&designType)type=designType;
    const fromWork=!modal.open||screen==='design';
    reset();queryUID=u;if(fromWork){mode='layout';include=false;filters={R:'',S:'',O:''};kind=0}open('find');
    if(fromWork){
     const epoch=turn;
     (async()=>{
      for(const t of new Set([type,2,1,3])){
       const pack=await index(t);
       if(epoch!==turn)return;
       if(!pack.map.has(u))continue;
       if(t!==type){type=t;$('#ldType').value=t;kind=0;$('#ldKindBox').innerHTML=kindSelect();update()}
       return
      }
     })().catch(()=>{})
    }
    break
   }
   case 'reset':part=-1;crop=null;update();break;
   case 'rotate':{
    const c=document.createElement('canvas');c.width=c.height=source.width;
    const g=c.getContext('2d');g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(source,0,0);source=c;crop=null;detect();update();break
   }
   case 'basic':sort='all';update();$('#ldSort').focus();break;
   case 'retry':if(screen==='find')update();else board();break
  }
 },true);
 modal.onkeydown=e=>e.stopPropagation();
 modal.onpaste=e=>{if(screen==='find'&&e.clipboardData.files[0]){e.preventDefault();load(e.clipboardData.files[0])}};
 modal.onclose=()=>{if(modal.open)return;manualType=null;designIntent=designIntents[0];if(sort==='explore19')sort='all';++turn;reset();clean();modal.replaceChildren()};
 let deep=true;
 function initial(){
  if(!deep)return;
  deep=false;
  const params=new URLSearchParams(location.search),page=params.get('desk');
  if(page==='design'){
   if(by[params.get('work')]?.main)designUID=params.get('work');
   if(['0','2','3'].includes(params.get('type')))manualType=+params.get('type')
  }
  if(params.get('view')==='list'&&['find','board','design'].includes(page))open(page)
 }
 return {init:read,toolbar,work,sync,pick,initial,designState,restoreDesign}
})();
