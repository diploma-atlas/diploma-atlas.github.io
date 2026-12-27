'use strict';
// Local references share canonical work IDs with Discovery and the drawing desk.
const Folio=(()=>{
 const labels=['전체','배치도','평면도','단면도'],key='atlas.opened-works.1';
 let api,listed=[],seen=new Set(),indexTask,cropTask;
 const get=u=>by[u],canon=u=>get(u)&&Discover.mainUid(get(u));
 const plate=(u,t)=>'./plates/'+t+u+'.webp';
 function track(u){
  u=canon(u);if(!u)return;
  seen.delete(u);seen.add(u);
  if(seen.size>2000)seen.delete(seen.values().next().value);
  try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}
 }
 function clearSeen(){seen.clear();try{localStorage.removeItem(key)}catch{}}
 function thumbnail(img,u){
  const show=()=>{
   if(!img.isConnected)return;
   const row=get(u),src=row&&(previewURL(row)||previewSource(row,480));
   img.referrerPolicy='no-referrer';
   img.onerror=()=>img.replaceWith('미리보기 없음');
   if(!src){img.onerror();return}
   img.onload=()=>{if(src.startsWith('blob:'))sharpenCover(img,row)};
   img.src=src
  };
  if(previewTask&&!previewBytes)previewTask.then(show);else show()
 }
 function bridge(){
  if(api)return api;
  try{seen=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(get))}catch{}
  api={thumbnail,rows:D.rows.filter(r=>r.main),sources:S,source:u=>S[get(u)?.source]||'',
   image:u=>get(u)&&(previewURL(get(u))||previewSource(get(u),480)||get(u).cover)||'',
   tags:u=>Four.tags(u),tag:c=>Four.tag(c),open:u=>details(get(u)),plate,viewPlate:(u,t)=>viewer([{u,t:+t}]),
   seen:u=>seen.has(u),saved:u=>Discover.hasSaved(u),savedIds:()=>Discover.savedIds(),
   save:u=>{Discover.bookmark(u,document.activeElement);return Discover.hasSaved(u)},
   drawings:us=>gallery(us,'선택한 작품'),board:(u,t=0)=>AtlasLibrary.add(u,t)};
  return api
 }
 function catalogue(){
  return indexTask??=fetch('./plates.bin').then(async r=>{
   if(!r.ok)throw Error('plates');
   const v=new DataView(await r.arrayBuffer()),map=new Map();
   if(v.getUint32(0)!==0x504c5438||(v.byteLength-4)%9)throw Error('format');
   for(let p=4;p<v.byteLength;p+=9){
    const t=v.getUint8(p),u=v.getUint32(p+1,true).toString(16).padStart(8,'0');
    if(!get(u)||!labels[t])continue;
    if(!map.has(u))map.set(u,[]);
    map.get(u).push({t,u})
   }
   return map
  }).catch(e=>{indexTask=null;throw e})
 }
 function modal(cls,label){
  const el=document.createElement('dialog');el.className='faDialog '+cls;el.setAttribute('aria-label',label);
  document.body.append(el);el.addEventListener('keydown',e=>e.stopPropagation());
  el.addEventListener('close',()=>el.remove(),{once:true});el.showModal();return el
 }
 function action(cmd,text,extra=''){return '<button type="button" data-folio="'+cmd+'" '+extra+'>'+text+'</button>'}
 const k=x=>x.t+x.u;
 const saveLabel=x=>AtlasLibrary.has(x.u,x.t)?'보드에 담김':'도면 담기';
 function board(x,btn){
  AtlasLibrary.add(x.u,x.t);
  if(!AtlasLibrary.has(x.u,x.t))return;
  btn.textContent=saveLabel(x);
  document.querySelectorAll('[data-folio="add"][data-sheet="'+k(x)+'"]').forEach(b=>b.textContent=btn.textContent)
 }
 function header(label,tools=''){
  return '<div class="faHead"><h2>'+esc(label)+'</h2><div>'+tools+action('close','닫기')+'</div></div>'
 }
 function viewer(start,list=start){
  const box=modal('faReader',start.length>1?'두 도면 비교':'도면 확대');
  let items=start.slice(),pos=Math.max(0,list.findIndex(x=>k(x)===k(items[0]))),zoom=1;
  function paint(){
   box.innerHTML=header(items.length===2?'두 도면 비교':'도면 확대',
    (items.length===1&&list.length>1?action('prev','이전')+'<span>'+(pos+1)+' / '+list.length+'</span>'+action('next','다음'):'')+
    '<label>확대 <input type="range" min="1" max="5" step=".05" value="1"></label>'+action('fit','맞춤'))+
    '<div class="faPanels">'+items.map((x,j)=>{
     const r=get(x.u);track(x.u);
     return '<div class="faPanel"><div class="faInfo"><strong>'+esc(r.title)+'</strong><span>'+esc(api.source(x.u))+' · '+r.year+' · '+labels[x.t]+'</span></div>'+
      '<div class="faGlass" tabindex="0" aria-label="확대 도면 이동"><div><img alt="'+esc(r.title+' '+labels[x.t])+'" src="'+plate(x.u,x.t)+'" draggable="false"></div></div>'+
      '<div class="faFoot">'+action('add',saveLabel(x),'data-sheet="'+k(x)+'" data-pos="'+j+'"')+'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">기관 원문</a><span class="faCrops"></span></div></div>'
    }).join('')+'</div>';
   const panels=[...box.querySelectorAll('.faGlass')],slider=box.querySelector('input');
   function setScale(v,where){
    zoom=v;slider.value=v;
    panels.forEach((p,i)=>{
     const x=where?.[i]?.[0]??(p.scrollLeft+p.clientWidth/2)/p.scrollWidth;
     const y=where?.[i]?.[1]??(p.scrollTop+p.clientHeight/2)/p.scrollHeight;
     p.style.setProperty('--scale',v);p.scrollLeft=p.scrollWidth*x-p.clientWidth/2;p.scrollTop=p.scrollHeight*y-p.clientHeight/2
    })
   }
   slider.oninput=()=>setScale(+slider.value);
   panels.forEach((p,i)=>{
    let drag;
    const img=p.querySelector('img');
    img.onerror=()=>{p.textContent='도면을 읽지 못했습니다. 기관 원문을 확인해 주세요.'};
    p.onpointerdown=e=>{if(e.pointerType==='touch'||e.button!==0)return;drag=[e.clientX+p.scrollLeft,e.clientY+p.scrollTop];p.setPointerCapture(e.pointerId)};
    p.onpointermove=e=>{if(drag){p.scrollLeft=drag[0]-e.clientX;p.scrollTop=drag[1]-e.clientY}};
    p.onlostpointercapture=()=>drag=null;
    p.ondblclick=()=>setScale(zoom===1?2.5:1);
    crops(items[i]).then(parts=>{
     if(!p.isConnected||!parts?.length)return;
     const wrap=p.parentElement.querySelector('.faCrops');
     wrap.textContent='구역 확대 ';wrap.title='여백으로 추정한 범위입니다. 맞춤을 누르면 전체 도면으로 돌아갑니다.';
     parts.forEach(([x,y,w,h],j)=>{
      const b=document.createElement('button');b.textContent=j+1;b.setAttribute('aria-label','자동 구역 '+(j+1)+' 확대');
      b.onclick=()=>{
       if(!img.naturalWidth)return;
       const fit=Math.min(p.clientWidth/img.naturalWidth,p.clientHeight/img.naturalHeight);
       const a=img.naturalWidth*fit/p.clientWidth,c=img.naturalHeight*fit/p.clientHeight,where=[];
       where[i]=[.5+((x+w/2)/1000-.5)*a,.5+((y+h/2)/1000-.5)*c];
       setScale(Math.min(5,Math.max(1.1,Math.floor(19600/Math.max(w*a,h*c))/20)),where)
      };wrap.append(b)
     })
    })
   });
   function step(n){if(list.length<2||items.length!==1)return;pos=(pos+n+list.length)%list.length;items=[list[pos]];zoom=1;paint();box.focus()}
   box.onkeydown=e=>{if(e.target===slider||zoom>1)return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
   box.onclick=e=>{
    const b=e.target.closest('[data-folio]');if(!b)return;
    switch(b.dataset.folio){
     case 'close':box.close();break;
     case 'fit':setScale(1);break;
     case 'prev':step(-1);break;case 'next':step(1);break;
     case 'add':board(items[+b.dataset.pos],b);break
    }
   }
  }
  paint()
 }
 async function crops(x){
  if(!x)return [];
  const data=await (cropTask??=fetch('./regions.json').then(r=>r.ok?r.json():{}).catch(()=>({})));
  return data[k(x)]||[]
 }
 async function gallery(us,scope,initial=0){
  const box=modal('faGallery','도면 모아보기');
  const rows=[...new Set(us.map(canon).filter(Boolean))];
  box.innerHTML=header('도면 모아보기')+'<p role="status">도면 목록을 불러오고 있습니다.</p>';
  box.querySelector('button').onclick=()=>box.close();
  let db;
  try{db=await catalogue()}catch{box.querySelector('p').textContent='도면 목록을 불러올 수 없습니다. 연결을 확인하고 다시 열어 주세요.';return}
  if(!box.open)return;
  const sheets=rows.flatMap(u=>db.get(u)||[]);
  const selected=new Map();
  let type=initial,visible=[],n=0;
  box.innerHTML=header('도면 모아보기',action('library','레퍼런스 보드'))+
   '<div class="faStrip">'+labels.map((v,t)=>action('filter',v+' <span>'+fmt(t?sheets.filter(x=>x.t===t).length:sheets.length)+'</span>','data-kind="'+t+'"')).join('')+
   '<span>'+esc(scope)+' '+fmt(rows.length)+'작품</span></div>'+
   '<div class="faCompare"><span aria-live="polite">도면을 누르면 확대됩니다. 비교할 두 장을 고르세요.</span>'+action('clear','선택 해제','hidden')+action('compare','나란히 보기','disabled')+'</div>'+
   '<div class="faGrid"></div>'+action('more','더 보기');
  const grid=box.querySelector('.faGrid');
  function show(){
   n=0;grid.replaceChildren();visible=sheets.filter(x=>!type||x.t===type);
   box.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.kind===type)));
   if(!visible.length)grid.innerHTML='<p>이 조건에 맞는 도면이 없습니다.</p>';
   more()
  }
  function more(){
   const end=Math.min(n+24,visible.length);
   grid.insertAdjacentHTML('beforeend',visible.slice(n,end).map((x,i)=>{
    const r=get(x.u);
    return '<article data-at="'+(n+i)+'">'+action('look','<img loading="lazy" decoding="async" src="'+plate(x.u,x.t)+'" alt="'+esc(r.title+' '+labels[x.t])+'">','class="faPic"')+
     '<div class="faCaption">'+action('work',esc(r.title))+'<small>'+labels[x.t]+'　'+esc(api.source(x.u))+' · '+r.year+'</small></div><div class="faBtns">'+
     action('add',saveLabel(x),'data-sheet="'+k(x)+'"')+action('choose','비교 선택','aria-pressed="'+selected.has(k(x))+'"')+'</div></article>'
   }).join(''));
   n=end;box.querySelector('[data-folio=more]').hidden=n===visible.length;
   sync()
  }
  function sync(){
   box.querySelector('[data-folio=compare]').disabled=selected.size!==2;
   box.querySelector('[data-folio=clear]').hidden=!selected.size;
   box.querySelector('.faCompare span').textContent=selected.size?
    [...selected.values()].map(x=>get(x.u).title+' · '+labels[x.t]).join('  /  '):'도면을 누르면 확대됩니다. 비교할 두 장을 고르세요.';
   for(const b of grid.querySelectorAll('[data-folio=choose]')){
    const on=selected.has(k(visible[b.closest('article').dataset.at]));
    b.setAttribute('aria-pressed',String(on));b.textContent=on?'선택 취소':'비교 선택';b.disabled=!on&&selected.size===2
   }
  }
  box.onclick=e=>{
   const b=e.target.closest('[data-folio]');if(!b)return;
   const x=visible[b.closest('article')?.dataset.at];
   switch(b.dataset.folio){
    case 'close':box.close();break;
    case 'filter':type=+b.dataset.kind;show();break;
    case 'add':board(x,b);break;
    case 'look':viewer([x],visible);break;
    case 'work':box.close();details(get(x.u));break;
    case 'more':more();break;
    case 'library':box.close();go('library');break;
    case 'clear':selected.clear();sync();break;
    case 'choose':if(selected.has(k(x)))selected.delete(k(x));else if(selected.size<2)selected.set(k(x),x);sync();break;
    case 'compare':if(selected.size===2)viewer([...selected.values()]);break
   }
  };show()
 }
 function archive(){
  const host=id('referenceIntent');AtlasIntent.mount(host,bridge());
  const params=new URLSearchParams(location.search);
  if(!archive.opened&&params.get('view')==='list'&&params.get('desk')==='plates'){
   archive.opened=true;gallery(listed.map(r=>r.uid),'검색 결과')
  }
 }
 function work(r){
  const u=canon(r.uid);if(!u)return;track(u);
  const host=document.querySelector('#detail .dcWork');if(!host)return;
  const c=document.createElement('button');c.type='button';c.textContent=AtlasLibrary.has(u,0)?'보드에 담김':'레퍼런스 보드에 담기';c.onclick=()=>board({u,t:0},c);host.append(c);
  catalogue().then(db=>{
   if(!host.isConnected||!db.has(u))return;
   const b=document.createElement('button');b.type='button';b.textContent='도면 보기 '+db.get(u).length;
   b.onclick=()=>gallery([u],'이 작품');host.prepend(b)
  }).catch(()=>{})
 }
 function init(){bridge();document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-shelf]');if(!btn)return;
  if(btn.dataset.shelf==='library'){go('library');return}
  if(btn.dataset.shelf==='item'){board({u:btn.dataset.uid,t:+btn.dataset.kind},btn);return}
  if(tab==='saved')gallery(Discover.savedIds(),'저장한 작품');
  else gallery(listed.map(r=>r.uid),'검색 결과')
 })}
 return {init,work,track,clearSeen,archive,setRows:a=>listed=a,library:()=>AtlasLibrary.mount(id('referenceLibrary'),bridge())}
})();
