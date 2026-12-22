const cacheName='diploma-atlas-67828fbdb77dd0', files=["app.js","atlas-180.png","atlas-192.png","atlas-512.png","atlas.css","atlas.js","tour-images.js","orbit.mp3","parallax.mp3","boards.js","discover.css","discover.js","axes-data.js","axes.js","axes.css","atlas.json","d3.min.js","guide.html","index.html","manifest.webmanifest","pretendard.woff2","RobotoMono.ttf","previews.bin"];
const base=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await Promise.all(files.map(async f=>{
  if(f==='previews.bin'&&self.navigator.connection?.saveData)return;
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