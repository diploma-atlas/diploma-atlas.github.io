// Dark-on-light, centred and padded to 256×256. Each measurement is a
// geometric cue, not a claim that a specific space or floor was detected.
const Section9=(()=>{
 const N=256,dim=48,clip=x=>Math.max(0,Math.min(1,x));
 const avg=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length);
 function q(a,f){return a.length?[...a].sort((x,y)=>x-y)[Math.round((a.length-1)*f)]:0}
 function extract(gray){
  const none=new Uint8Array(dim);
  if(gray?.length!==N*N)return none;
  // Centre local contrast on edges. A solid ground hatch must not be
  // mistaken for a stack of slabs, even on a grey sheet.
  const hist=new Int32Array(256);
  for(let i=0;i<gray.length;i++)hist[gray[i]]++;
  function tone(z){let s=z*gray.length;for(let i=0;i<N;i++)if((s-=hist[i])<=0)return i;return 255}
  const bg=tone(.96),dark=tone(.008),swing=bg-dark;
  if(swing<7)return none;
  const cut=Math.max(5,Math.min(swing*.39,(bg-tone(.05))*1.15+11)),edge=Math.max(4,Math.min(cut*.7,25));
  const mask=new Uint8Array(N*N),rows=new Float32Array(N),cols=new Float32Array(N);
  let n=0;
  for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){
   const i=y*N+x,a=gray[i];
   if(a>bg-cut)continue;
   const jump=Math.max(gray[i-2],gray[i+2],gray[i-512],gray[i+512])-a;
   if((jump<edge&&a>bg-cut*1.6)||jump<edge*.45)continue;
   mask[i]=1;n++;rows[y]++;cols[x]++
  }
  if(n<120||n>27000)return none;
  function extent(line,lo,hi,f){
   let sum=0;
   for(let i=lo;i<=hi;i++)sum+=line[i];
   let a=lo,b=hi;
   for(let m=sum*f;a<b&&m>line[a];a++)m-=line[a];
   for(let m=sum*f;a<b&&m>line[b];b--)m-=line[b];
   return [a,b]
  }
  // Split vertically separated panels at deep gutters. Prefer the panel
  // containing both long horizontal marks and a substantial drawing.
  let [top,bottom]=extent(rows,2,253,.009);
  const panels=[];
  let last=top,begin=top;
  for(let y=top;y<=bottom;y++){
   if(rows[y]<3)continue;
   if(y-last>Math.max(9,(bottom-top)*.085)){
    panels.push([begin,last]);begin=y
   }
   last=y
  }
  panels.push([begin,last]);
  let best=0,total=0;
  for(const [a,b] of panels){
   if(b-a<10)continue;
   const score=rows.subarray(a,b+1).reduce((s,v)=>s+v*Math.sqrt(v),0);
   total+=score;
   if(score>best){best=score;top=a;bottom=b}
  }
  cols.fill(0);n=0;
  for(let y=top;y<=bottom;y++)for(let x=2;x<254;x++)if(mask[y*N+x]){cols[x]++;n++}
  const [left,right]=extent(cols,2,253,.018),W=right-left+1,H=bottom-top+1;
  if(W<12||H<10||n<110)return none;
  const line=new Float32Array(N),span=new Float32Array(N),strength=new Float32Array(N);
  const hits=new Uint8Array(N*N);
  // Mark runs of ink across the cut, allowing single-pixel interruptions.
  const minRun=Math.max(5,Math.round(W*.037));
  for(let y=top;y<=bottom;y++){
   let a=-10,b=-10,longest=0,amount=0;
   for(let x=left;x<=right+3;x++){
    if(x<=right&&mask[y*N+x]){if(a<0)a=x;b=x}
    else if(a>=0&&x-b>1){
     const len=b-a+1;
     if(len>=minRun){longest=Math.max(longest,len);amount+=len;hits.fill(1,y*N+a,y*N+b+1)}
     a=-10
    }
   }
   span[y]=longest/W;line[y]=amount/W;
   strength[y]=.38*span[y]+.62*line[y]
  }
  const peak=Math.max(...strength);
  if(peak<.12)return none;
  const candidates=[];
  for(let y=top;y<=bottom;y++)if(strength[y]>=Math.max(.085,peak*.21)&&
      strength[y]>=strength[y-1]&&strength[y]>strength[y+1])candidates.push(y);
  const levels=[];
  for(const y of candidates.sort((a,b)=>strength[b]-strength[a])){
   if(levels.every(z=>Math.abs(y-z)>=Math.max(3,H*.033)))levels.push(y)
  }
  if(!levels.length)return none;
  // A long low stroke with visible extensions on both sides is a
  // plausible grade line. Other levels may continue beneath that line.
  function gradeScore(y){
   const z=(y-top)/H;
   let margin=0;
   if(z>.28){
    for(let x=2;x<left;x++)margin+=mask[y*N+x];
    for(let x=right+1;x<254;x++)margin+=mask[y*N+x]
   }
   return strength[y]*(.45+z+Math.min(.75,margin*3/W))
  }
  const grade=levels.reduce((a,b)=>gradeScore(b)>gradeScore(a)?b:a);
  levels.sort((a,b)=>a-b);
  const gaps=levels.slice(1).map((y,i)=>y-levels[i]),med=q(gaps,.5);
  const regular=med&&gaps.length>=2?avg(gaps.map(g=>Math.min(g,med)/Math.max(g,med))):0;
  const bands=Array.from({length:4},()=>[]);
  for(let y of levels)bands[Math.min(3,Math.floor(4*(y-top)/H))].push(y);
  const cover=levels.map(y=>line[y]),continuity=levels.map(y=>span[y]/line[y]);
  const roof=[],sides=[],voids=[],pillars=[0,0,0,0];
  let below=0;
  for(let x=left;x<=right;x++){
   let run=0;
   for(let y=top;y<=bottom;y++){
    if(mask[y*N+x]){
     if(y>grade+1)below++;
     run++;
     if(run>=4)pillars[Math.floor(4*(y-top)/H)]++
    }else run=0
   }
  }
  for(let j=0;j<8;j++){
   const x0=left+Math.floor(W*j/8),x1=left+Math.floor(W*(j+1)/8),hist=new Uint16Array(N);
   let mass=0;
   for(let y=top;y<=bottom;y++)for(let x=x0;x<x1;x++)if(mask[y*N+x]){hist[y]++;mass++}
   const [a]=extent(hist,top,bottom,.04);
   roof.push(mass>=6?(a-top)/H:1);
   const across=[];
   for(const y of levels)if(y!==grade){
    let covered=0;for(let x=x0;x<x1;x++)covered+=hits[y*N+x];
    across.push(covered/(x1-x0))
   }
   voids.push(across.length?1-avg(across):.5);
   if(j===0||j===7){
    let iy=grade;
    for(let y=top+Math.floor(.35*H);y<=bottom;y++)if(hist[y]*(.7+(y-top)/H)>hist[iy]*(.7+(iy-top)/H))iy=y;
    sides.push(iy)
   }
  }
  const cap=roof.slice(1,-1),centroid=avg(roof.slice(3,5));
  const delta=cap.slice(1).map((v,i)=>Math.abs(v-cap[i]));
  const confidence=clip(peak*1.8)*clip(n/340)*(.65+.35*best/(total||1))*clip(1.65-1.8*n/(W*H));
  // Slots 0–9 reliability, proportions and vertical rhythm; 10–21 slab and pier
  // support in four height bands; 22–26 grade; 27–39 roof; 40–47 slab gaps.
  const vector=[
   confidence,.5+Math.log2(W/H)/8,avg(rows.subarray(top,bottom+1))/W,avg(cover),
   Math.log2(1+levels.length)/4,peak,regular,med/H,Math.max(0,...gaps)/H,avg(continuity),
   ...bands.map(g=>Math.max(0,...g.map(y=>line[y]))),
   ...bands.map(g=>avg(g.map(y=>span[y]/line[y]))),
   ...pillars.map(x=>x*23/(W*H)),
   (grade-top)/H,span[grade],Math.abs(sides[1]-sides[0])/H,below/n,levels.filter(y=>y>grade).length/levels.length,
   avg(delta)*3,.5+avg([cap[0],cap[5]])-centroid,avg(delta.map(v=>+(v<.04))),
   Math.abs(avg(cap.slice(0,3))-avg(cap.slice(3))),Math.max(...cap)-Math.min(...cap),
   ...roof,...voids
  ];
  return Uint8Array.from(vector,x=>Math.round(255*clip(x)))
 }
 function distance(a,b){
  if(a?.length!==dim||b?.length!==dim||a[0]<48||b[0]<48)return null;
  let normal=0,flipped=0,den=0;
  for(let i=1;i<dim;i++){
   const weight=i===1?6:i===4?5:i<=9?2:i<22?1:i<27?1.35:i<32 ? .8 : 1;
   const j=i>=40?87-i:i>=32?71-i:i;
   normal+=weight*Math.abs(a[i]-b[i]);
   flipped+=weight*Math.abs(a[i]-b[j]);
   den+=weight
  }
  return Math.min(normal,flipped)/(den*255)
 }
 return {dim,extract,distance}
})();
if(typeof module==='object')module.exports=Section9;
