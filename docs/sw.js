const cacheName='diploma-atlas-d7edcb8f6041a9', files=["analytics-share.js","metrics.js","folio.js","intent.js","library.js","folio.css","intent.css","library.css","regions.json","clean.js","plan.js","section.js","flow.js","structure.js","relations.js","parts20.js","region20.js","desk.js","lines.js","space.js","split.js","fusion.js","fragments.js","desk.css","app.js","atlas-180.png","atlas-192.png","atlas-512.png","atlas.css","atlas.js","tour-images.js","orbit.mp3","parallax.mp3","boards.js","discover.css","discover.js","axes-data.js","axes.js","axes.css","atlas.json","d3.min.js","guide.html","index.html","manifest.webmanifest","pretendard.woff2","RobotoMono.ttf","previews.bin","study-views.bin"];
const base=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await Promise.all(files.map(async f=>{
  if((f==='previews.bin'||f==='study-views.bin')&&self.navigator.connection?.saveData)return;
  const key=new URL(f,base);
  let res=await fetch(f==='index.html'?base:key,{cache:f==='previews.bin'?'default':'reload'});
  if(res.redirected&&res.url.startsWith(base))res=await fetch(res.url,{cache:'reload',redirect:'error'});
  if(!res.ok||res.redirected)throw Error('Unavailable: '+f);
  await c.put(key,res);
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('diploma-atlas-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||!u.href.startsWith(base))return;
 let file=u.pathname.slice(new URL(base).pathname.length)||'index.html';
 
 // The large drawing index is optional. Cache it only after a search.
 if(file==='intent-matches27.json'||file==='semantic24.json'||file==='design24-2.json'||file==='design24-3.json'||file==='patch20-2.bin'||file==='patch20-3.bin'||file==='explore19-2.json'||file==='explore19-3.json'||file==='drawing-neighbors.json'||/^(?:geometry|sheets|spatial|fragments|relations|detail|rooms|structure|flow|matches|layout|vision)[123]\.bin$/.test(file)){
  e.respondWith((async()=>{
   const cache=await caches.open(cacheName);
   const hit=r.headers.has('Range')?null:await cache.match(r);
   if(hit)return hit;
   const response=await fetch(r,{cache:'no-cache'});
   if(response.ok && !r.headers.has('Range') && !response.redirected && !self.navigator.connection?.saveData){
    try{await cache.put(r,response.clone())}catch{}
   }
   return response
  })());
  return
 }
 if(!files.includes(file))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  if(r.mode==='navigate'){
   try{const response=await fetch(r);if(response.ok||response.type==='opaqueredirect')return response}catch{}
  }
  const cached=await cache.match(new URL(file,base));
  if(!cached)return fetch(r);
  // Native media players probe and seek with single byte-range requests.
  const range=r.headers.get('Range');
  if(!range||!file.endsWith('.mp3'))return cached;
  const parts=/^bytes=(\d*)-(\d*)$/i.exec(range);
  if(!parts||(!parts[1]&&!parts[2]))return fetch(r);
  const blob=await cached.blob(),size=blob.size;
  const start=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]));
  const end=parts[1]&&parts[2]?Math.min(size-1,Number(parts[2])):size-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(blob.slice(start,end+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
   'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size
  }})
 })())
});
