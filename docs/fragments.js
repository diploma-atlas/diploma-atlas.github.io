// Public, lazy-loaded previews for regions extracted from composite plates.
const AtlasFragments=(()=>{
 const names=['','중정형','분동형','선형','집합형','','아트리움형','단차형','적층형'];
 function attach(pack,buffer,t,valid){
  const view=new DataView(buffer),n=view.getUint32(4,true),extra=view.getUint32(8,true),m=view.getUint32(12,true);
  if(view.getUint32(0)!==0x44414635||pack.items.length!==n||m!==146)throw Error('Unexpected drawing catalogue');
  let pos=16,start=16+n+(9+m+32)*extra;
  for(const x of pack.items)x.kind=view.getUint8(pos++);
  for(let i=0;i<extra;i++){
   const u=view.getUint32(pos,true).toString(16).padStart(8,'0'),len=view.getUint32(pos+4,true),kind=view.getUint8(pos+8);
   if(!valid(u)||pack.map.has(u)||!len||start+len>buffer.byteLength)throw Error('Invalid region');
   pos+=9;
   const x={u,t,id:'region-'+t+'-'+u,kind,region:true,vec:new Int8Array(buffer,pos,m),shape:new Uint8Array(buffer,pos+m,32),parts:[],preview:new Uint8Array(buffer,start,len)};
   pack.items.push(x);pack.map.set(u,x);pos+=m+32;start+=len
  }
  if(start!==buffer.byteLength||pack.items.some(x=>x.kind&&!names[x.kind]))throw Error('Bad type index');
  return pack
 }
 return {attach,names}
})();
if(typeof module==='object')module.exports=AtlasFragments;
