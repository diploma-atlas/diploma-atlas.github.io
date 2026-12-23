// Shared catalogue/query scorer. Keep drawing evidence independent from the text lens.
const AtlasFusion=((L,Shape)=>{
 const quant=g=>Uint8Array.from(g,x=>Math.round(Math.min(1,Math.max(0,x))*255));
 function describe(g,t){return quant(Shape.describe(g,160,160,t))}
 function attach(pack,buf){
  const dv=new DataView(buf),n=dv.getUint32(4,true);
  if(dv.getUint32(0)!==0x44415334||n!==pack.items.length||dv.getUint32(8,true)!==Shape.dim)throw Error('Spatial index mismatch');
  let p=12;
  const read=m=>{p+=m;return new Uint8Array(buf,p-m,m)};
  for(const x of pack.items){
   if(dv.getUint32(p,true)!==x.id)throw Error('Drawing order changed');
   p+=4;x.shape=read(Shape.dim);x.parts=[];
   const count=read(1)[0];
   for(let i=0;i<count;i++){
    const box=Array.from(read(4)),shape=read(Shape.dim);
    x.parts.push({box,shape,vec:new Int8Array(buf,p,L.dim)});p+=L.dim
   }
  }
  if(p!==buf.byteLength)throw Error('Truncated spatial index');
  return pack
 }
 function score(q,x,t,mode='all'){
  let best=Infinity,hit=x;
  function compare(y){
   const parts=mode.length===1?[]:null;
   const ink=L.distance(q.vec,y.vec,t,parts);
   if(mode==='lines')return ink;
   if(parts)return .75*parts[+mode]+.25*ink;
   if(!q.shape[0]&&!q.shape.some(Boolean)||!y.shape[0]&&!y.shape.some(Boolean))return Math.sqrt(ink)/50;
   const space=Shape.distance(q.shape,y.shape)/255;
   // Distances are in different units. Keep the best fragment only once per work.
   const ratio=mode==='space'?.78:.29;
   const value=(1-ratio)*Math.sqrt(ink)/50+ratio*space*5;
   return y===x?value:value*1.065+.024
  }
  best=compare(x);
  if(mode==='all'||mode==='space')for(const part of x.parts){
   const s=compare(part);if(s<best){best=s;hit=part}
  }
  return {score:best,hit}
 }
 function combine(visual,matched,total){
  // Bounded rerank. Text alone must never make an unrelated drawing an exact match.
  return total?visual*(1-.24*matched/total)+.085*(1-matched/total):visual
 }
 return {describe,attach,score,combine}
})(typeof module==='object'?require('./lines.js'):AtlasLines,typeof module==='object'?require('./space.js'):SpaceShape);
if(typeof module==='object')module.exports=AtlasFusion;
