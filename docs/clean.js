// Square luminance, 256 px. Preserve walls and whitespace inside the main panel.
// Gutter cuts are only for isolated edge strips. Never infer room use here.
const DrawingClean=(()=>{
 function normalize(input,t){
  if(input.length!==65536)throw Error('Expected 256px drawing');
  const freq=new Int32Array(256);
  for(const v of input)freq[v]++;
  const q=p=>{let z=p*65536;for(let i=0;i<256;i++)if((z-=freq[i])<=0)return i;return 255};
  const bg=q(.94),dark=q(.012),range=bg-dark;
  if(range<8)return {gray:input,rect:[0,0,255,255],quality:0};
  const cut=bg-Math.max(8,.47*range),X=new Uint16Array(256),Y=new Uint16Array(256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   if(input[y*256+x]<cut){X[x]++;Y[y]++}
  }
  function trim(hist){
   const intervals=[];
   let i=0;
   while(i<256){
    if(hist[i]<2){i++;continue}
    const a=i;let ink=0,b=i;
    while(i<256&&i-b<=6){ink+=hist[i];if(hist[i]>=2)b=i;i++}
    if(ink>=15)intervals.push([a,b,ink])
   }
   if(!intervals.length)return [0,255];
   const total=intervals.reduce((s,x)=>s+x[2],0);
   const small=x=>x[2]<.055*total&&x[1]-x[0]<=22;
   while(intervals.length>1&&small(intervals[0]))intervals.shift();
   while(intervals.length>1&&small(intervals.at(-1)))intervals.pop();
   return [Math.max(0,intervals[0][0]-4),Math.min(255,intervals.at(-1)[1]+4)]
  }
  const [x0,x1]=trim(X),[y0,y1]=trim(Y),w=x1-x0+1,h=y1-y0+1;
  if(Math.max(w,h)<72||Math.min(w,h)<15)return {gray:input,rect:[0,0,255,255],quality:0};
  const factor=Math.max(w,h)/252,out=new Uint8Array(65536).fill(255);
  const lut=Uint8Array.from({length:256},(_,i)=>Math.max(0,Math.min(255,255-(bg-i)*Math.min(3,205/range))));
  let active=0;
  for(let y=0;y<256;y++){
   const sy=Math.round((y-127.5)*factor+(y0+y1)*.5);if(sy<y0||sy>y1)continue;
   for(let x=0;x<256;x++){
    const sx=Math.round((x-127.5)*factor+(x0+x1)*.5);if(sx<x0||sx>x1)continue;
    const val=lut[input[sy*256+sx]];
    out[y*256+x]=val;if(val<165)active++
   }
  }
  const fill=active*factor*factor/(w*h);
  return {gray:out,rect:[x0,y0,x1,y1],quality:fill<.007||fill>.63?0:1}
 }
 return {normalize}
})();
if(typeof module==='object')module.exports=DrawingClean;
