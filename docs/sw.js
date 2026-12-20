const cacheName='diploma-atlas-6ab243da171b76', files=["app.js","atlas-180.png","atlas-192.png","atlas-512.png","atlas.css","atlas.js","tour-images.js","orbit.mp3","parallax.mp3","boards.js","discover.css","discover.js","axes-data.js","axes.js","axes.css","atlas.json","d3.min.js","guide.html","index.html","manifest.webmanifest","pretendard.woff2","RobotoMono.ttf","previews.bin"];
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
  return (await cache.match(new URL(file,base)))||fetch(r)
 })())
});