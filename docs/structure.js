const DrawingStructure=((clean,P,S)=>{
 function engine(t){return t===2?P:t===3?S:null}
 function extract(gray,t){
  const model=engine(t);
  if(!model||!gray)return null;
  const cropped=clean.normalize(gray,t);
  return cropped.quality?model.extract(cropped.gray):new Uint8Array(model.dim)
 }
 function adjust(q,x,t){
  if(!q?.structure||!x?.structure||t===1)return 0;
  const d=engine(t).distance(q.structure,x.structure);
  return d==null?0:(d-.20)*(t===2?1:.75)
 }
 function attach(pack,buffer,t){
  const model=engine(t),v=new DataView(buffer),n=pack.items.length;
  if(!model||v.getUint32(0)!==0x44413953||v.getUint8(4)!==t||v.getUint8(5)!==model.dim||
     v.getUint32(6,true)!==n||buffer.byteLength!==10+n*(4+model.dim))throw Error('Structure index');
  const all=new Map();
  for(let p=10;p<buffer.byteLength;p+=4+model.dim){
   const key=v.getUint32(p,true).toString(16).padStart(8,'0');
   if(!pack.map.has(key)||all.has(key))throw Error('Structure reference');
   all.set(key,new Uint8Array(buffer,p+4,model.dim))
  }
  for(const [u,desc]of all)pack.map.get(u).structure=desc;
  return pack
 }
 return {attach,extract,adjust}
})(typeof module==='object'?require('./clean.js'):DrawingClean,typeof module==='object'?require('./plan.js'):Plan9,typeof module==='object'?require('./section.js'):Section9);
if(typeof module==='object')module.exports=DrawingStructure;
