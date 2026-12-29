'use strict';
// Personal boards never include image data. uid and plate type refer to the local catalogue.
window.AtlasLibrary=(()=>{
 const key='diploma-atlas.library.v1',kinds=['작품','배치도','평면도','단면도'];
 const valid=u=>typeof u==='string'&&/^[0-9a-f]{8}$/.test(u);
 const same=(x,u,t)=>x.uid===u&&x.t===t;
 const blank=()=>({version:1,active:0,boards:[{name:'첫 보드',items:[]}]});
 function cleanDesign(d){
  if(typeof d?.intent!=='string'||!valid(d?.uid)||![null,0,2,3].includes(d.type)||!Object.hasOwn(intents,d.intent))return null;
  return {uid:d.uid,type:d.type,intent:d.intent,manual:d.manual===true,peer:valid(d.peer)?d.peer:null,wide:d.wide===true}
 }
 function cleanPrefs(p){
  return p&&['saved','board'].includes(p.source)?{source:p.source,other:p.other===true,unseen:p.unseen!==false}:null
 }
 function validate(data){
  if(data?.version!==1||!Array.isArray(data.boards)||!data.boards.length||!Number.isInteger(data.active)||!data.boards[data.active])throw Error();
  const names=new Set();
  const boards=data.boards.map(b=>{
   if(typeof b.name!=='string'||!b.name.trim()||b.name.length>48||names.has(b.name)||!Array.isArray(b.items))throw Error();
   names.add(b.name);
   const keys=new Set();
   const items=b.items.map(({uid,t,size,note})=>{
    if(!valid(uid)||![0,1,2,3].includes(t)||![1,2,3].includes(size)||typeof note!=='string'||note.length>1200||keys.has(uid+t))throw Error();
    keys.add(uid+t);return {uid,t,size,note}
   });
   const resume=cleanDesign(b.resume),prefs=cleanPrefs(b.prefs);
   return {name:b.name,items,...(resume?{resume}:{}),...(prefs?{prefs}:{})}
  });
  return {version:1,active:data.active,boards}
 }
 let state,notice,timer,host,api,by,readOnly=false,unsaved=false,stored='',source='saved',other=false,unseen=true,limit=6,cache;
 const board=()=>state.boards[state.active];
 const live=()=>host?.isConnected&&host.querySelector('.lbGrid');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const button=(act,label,attrs='')=>'<button type="button" data-lb="'+act+'" '+attrs+'>'+label+'</button>';
 function toast(message){
  clearTimeout(timer);
  if(!notice){
   notice=document.createElement('div');notice.className='lbNotice';notice.setAttribute('role','status')
  }
  const top=document.querySelector('dialog:modal');
  (top||document.body).append(notice);
  notice.textContent=message;timer=setTimeout(()=>notice.remove(),3600)
 }
 function load(){
  if(state)return;
  state=blank();
  try{stored=localStorage.getItem(key)||'';if(stored)state=validate(JSON.parse(stored))}
  catch{readOnly=true}
 }
 function persist(){
  syncHome();
  try{
   if(readOnly||stored!==(localStorage.getItem(key)||''))throw Error();
   const text=JSON.stringify(state);localStorage.setItem(key,text);stored=text;unsaved=false;
   if(live())host.querySelector('.lbWarn').hidden=true;
   return true
  }catch{
   if(!unsaved)toast('기기에 저장하지 못했습니다. 닫기 전에 보드를 내보내세요.');
   unsaved=true;if(live())host.querySelector('.lbWarn').hidden=false;
   return false
  }
 }
 const intents={all:'기본 추천',mass:'매스 구성·배치',inside:'내부 공간 연결',flow:'동선·진입',court:'중정·외부 공간',section:'단면·층간 관계',structure:'구조·구축',reuse:'기존 건축 개입'};
 function pickBoard(reopen=false){
  const b=board();
  ({source,other,unseen}=b.prefs||{source:b.items.length?'board':'saved',other:false,unseen:true});
  limit=6;
  if(reopen&&b.items.length)window.AtlasMetrics?.boardOpen?.(b.items.map(i=>i.uid))
 }
 function rememberPrefs(){
  board().prefs={source,other,unseen};persist()
 }
 function continueHere(){
  load();
  const d=board().resume;
  if(!d){go('library');return}
  if(!DrawingDesk?.restoreDesign?.({...d})){
   go('library');toast('이전에 보던 작품을 열 수 없습니다. 보드에서 다른 작품을 선택해 주세요.')
  }
 }
 function resumeLine(b){
  const d=b.resume;
  if(!d)return '';
  return '<div class="lbResume"><div><strong>'+esc(name(d.uid))+'</strong><small>'+
   esc([kinds[d.type]||'작품',intents[d.intent],d.wide?'넓혀 보기':'',d.peer&&by.has(d.peer)?name(d.peer)+'와 비교':''].filter(Boolean).join(' · '))+
   '</small></div>'+button('resume','지난 탐색 이어보기')+button('forget','비교 기록 지우기','aria-label="이 보드의 지난 탐색 기록 지우기"')+'</div>'
 }
 window.addEventListener('atlas:design-state',ev=>{
  const d=cleanDesign(ev.detail);if(!d)return;
  load();
  if(JSON.stringify(d)===JSON.stringify(board().resume))return;
  board().resume=d;persist();
  if(live()){
   const row=host.querySelector('.lbLast');if(row)row.innerHTML=resumeLine(board())
  }
 });
 function has(uid,t=0){load();return board().items.some(x=>same(x,uid,+t))}
 function add(uid,t=0){
  load();t=Number(t);
  if(!valid(uid)||![0,1,2,3].includes(t))return false;
  if(has(uid,t)){toast('‘'+board().name+'’에 이미 담았습니다.');return false}
  board().items.push({uid,t,note:'',size:t?2:1});
  if(persist())toast('‘'+board().name+'’에 '+(t?kinds[t]+'를':'작품을')+' 담았습니다.');
  if(live())render();
  return true
 }
 function exportFile(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,(k,v)=>k==="resume"?undefined:v)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='diploma-atlas-boards.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
 }
 async function importFile(file){
  if(!file)return;
  try{
   if(file.size>32000000)throw Error();
   const incoming=validate(JSON.parse(await file.text()));
   const used=new Set(state.boards.map(b=>b.name));
   for(const b of incoming.boards){
    const name=b.name;let i=2;
    while(used.has(b.name))b.name=name.slice(0,38)+' ('+(i++)+')';
    delete b.resume;used.add(b.name)
   }
   state.active=state.boards.length+incoming.active;state.boards.push(...incoming.boards);pickBoard();
   if(persist())toast(incoming.boards.length+'개 보드를 추가했습니다.');
   if(live())render()
  }catch{toast('보드 백업 파일을 확인해 주세요.')}
 }
 const name=u=>by.get(u)?.title||'작품 '+u;
 const caption=u=>[api.source(u),by.get(u)?.year].filter(Boolean).join(' · ');
 let observer;
 function media(u,t=0){
  return by.has(u)?'<img decoding="async" data-lb-uid="'+u+'" data-lb-type="'+t+'" alt="'+esc(name(u)+' '+kinds[t])+'">':'이미지 없음'
 }
 function hydrate(img){
  const u=img.dataset.lbUid,t=+img.dataset.lbType;
  if(!t&&api.thumbnail){api.thumbnail(img,u);return}
  const url=t?api.plate(u,t):api.image(u);
  img.onerror=()=>img.replaceWith('이미지 없음');
  if(url)img.src=url;else img.onerror()
 }
 function card({uid:u,t,note,size},i){
  const label=esc(name(u)),s=by.has(u);
  const title=button('open',label,'class="lbName"'+(s?'':' disabled'));
  return '<article data-ix="'+i+'" data-u="'+u+'" class="lbItem lbSpan'+size+'">'+
   button(t?'plate':'open',media(u,t),'class="lbPic"'+(s?'':' disabled'))+
   '<small>'+esc(s?caption(u):'색인에 없는 자료')+'　'+kinds[t]+'</small>'+title+
   '<textarea data-note="'+i+'" aria-label="'+label+' 메모" rows="2" maxlength="1200" placeholder="참고할 점을 적어 보세요.">'+esc(note)+'</textarea>'+
   '<div class="lbTools"><span draggable="true" title="끌어서 이동" class="lbDrag" aria-hidden="true">⠿</span>'+
   button('prev','앞으로',i?'':'disabled')+button('next','뒤로',i===board().items.length-1?'disabled':'')+
   '<select data-size="'+i+'" aria-label="'+label+' 표시 크기">'+['작게','보통','크게'].map((n,j)=>'<option value="'+(j+1)+'"'+(size===j+1?' selected':'')+'>'+n+'</option>').join('')+'</select>'+button('remove','빼기')+'</div></article>'
 }
 function printBoard(){
  const root=document.createElement('section');
  root.className='lbPrint';root.innerHTML='<h1>'+esc(board().name)+'</h1><div>'+board().items.map(({uid:u,t,size,note})=>
   '<figure class="lbSpan'+size+'">'+media(u,t)+'<figcaption>'+esc(name(u))+' · '+kinds[t]+'</figcaption><small>'+esc(by.has(u)?caption(u):u)+'</small><p>'+esc(note)+'</p></figure>').join('')+'</div>';
  document.body.append(root);
  const images=[...root.querySelectorAll('img')];
  images.forEach(hydrate);
  Promise.allSettled(images.map(i=>i.decode())).then(results=>{
   if(results.some(r=>r.status==='rejected')&&!confirm('일부 이미지가 열리지 않았습니다. 나머지만 인쇄할까요?')){root.remove();return}
   document.body.classList.add('lbPrinting');
   try{window.print()}finally{document.body.classList.remove('lbPrinting');root.remove()}
  })
 }
 // Score by tag prevalence in the chosen collection, discounting common catalogue tags.
 function recommend(seed,omit){
  if(!cache){
   const freq=new Map(),rows=[];
   for(const r of by.values()){
    const tags=api.tags(r.uid);if(!tags.length)continue;
    rows.push({u:r.uid,tags});
    for(const t of tags)freq.set(t,(freq.get(t)||0)+1)
   }
   cache={rows,freq}
  }
  const count=new Map();
  for(const u of seed)for(const t of api.tags(u))count.set(t,(count.get(t)||0)+1);
  const weight=t=>(count.get(t)||0)*Math.log(1+cache.rows.length/(cache.freq.get(t)||1));
  const order=(a,b)=>weight(b)-weight(a);
  const basis=[...count.keys()].sort(order),ops=basis.filter(t=>t[0]==='O');
  const results=[];
  for(const {u,tags} of cache.rows){
   if(omit.has(u)||(unseen&&api.seen(u)))continue;
   const common=tags.filter(t=>count.has(t)&&(!other||t[0]==='R'||t[0]==='S'));
   if(!common.length)continue;
   const diff=other&&tags.find(t=>t[0]==='O'&&!count.has(t));
   if(other&&(!diff||!ops.length||tags.some(t=>t[0]==='O'&&count.has(t))))continue;
   const value=common.reduce((s,t)=>s+weight(t),0)/Math.sqrt(2+tags.length);
   results.push({u,common:common.sort(order),diff,value})
  }
  results.sort((a,b)=>b.value-a.value||a.u.localeCompare(b.u));
  return {basis,ops,results}
 }
 const names=tags=>tags.map(t=>esc(api.tag(t))).join(' · ');
 function suggestions(saved){
  const current=new Set(board().items.map(x=>x.uid).filter(u=>by.has(u)));
  const chosen=source==='saved'?saved:current;
  const omit=new Set([...saved,...state.boards.flatMap(b=>b.items.map(x=>x.uid))]);
  const {basis,ops,results}=recommend(chosen,omit);
  const reason=!chosen.size?(source==='saved'?'저장한 작품이 없습니다. 작품을 저장하거나 이 보드를 기준으로 선택하세요.':'보드에 작품이나 도면을 담아 보세요.'):
   !basis.length?'분류 정보가 있는 작품을 추가해 주세요.':other&&!ops.length?'설계 방법이 분류된 작품을 추가해 주세요.':
   !results.length?'조건에 맞는 작품이 없습니다. 다른 조건을 선택해 보세요.':'';
  const cards=results.slice(0,limit).map(({u,common,diff})=>
   '<article data-u="'+u+'">'+button('open',media(u),'class="lbPic"')+
   '<small>'+esc(caption(u))+'</small>'+button('open',esc(name(u)),'class="lbName"')+
   '<p>공통　'+names(common.slice(0,3))+'</p>'+(diff?'<p>다른 방법　'+names([diff])+'</p>':'')+
   '<div class="lbTools">'+button('add','보드에 담기')+button('save','저장')+'</div></article>').join('');
  return '<div class="lbSuggestions"><h3>이어서 볼 작품</h3><div class="lbLine">'+
   '<select data-basis aria-label="추천 기준"><option value="saved">저장한 작품 기준</option><option value="board"'+(source==='board'?' selected':'')+'>이 보드 기준</option></select>'+
   button('similar','비슷한 관심사','aria-pressed="'+!other+'"')+button('different','다른 설계 방법','aria-pressed="'+other+'"')+
   '<label><input type="checkbox" data-unseen'+(unseen?' checked':'')+'> 본 작품 제외</label></div>'+
   (reason?'<p>'+reason+'</p>':'<p>'+chosen.size+'작품에서 '+names(basis.slice(0,3))+' 등을 확인했습니다. '+
   (other?'같은 담론이나 공간 조직을 다루면서 '+names(ops.slice(0,2))+' 등 기존 건축적 조작이 겹치지 않는 작품입니다.':'선택한 자료에 자주 나타나고 전체 색인에서는 드문 분류를 우선합니다.')+
   '</p><div class="lbRec">'+cards+'</div>'+(results.length>limit?button('more','더 보기'):'') )+'</div>'
 }
 function render(focus){
  const b=board(),items=b.items;
  const saved=new Set((api.savedIds?api.savedIds():[...by.keys()].filter(u=>api.saved(u))).filter(u=>by.has(u)));
  const pending=[...saved].filter(u=>!has(u,0));
  const options=(values,label)=>values.map((v,i)=>'<option value="'+v+'">'+esc(label(v,i))+'</option>').join('');
  host.innerHTML='<div class="lbRoot"><div class="lbTop"><h2>레퍼런스 보드 <span>'+items.length+'</span></h2>'+
   '<div class="lbLine">'+button('export','전체 내보내기')+button('import','불러오기')+
   '<input type="file" hidden accept=".json" data-import>'+button('print','인쇄·PDF',items.length?'':'disabled')+'</div></div>'+
   '<p>보드와 메모는 이 브라우저에 보관합니다. 프로젝트별로 보드를 만들면 추천 조건과 마지막으로 비교한 작품을 기억합니다. 내보낼 때는 작품 번호, 메모, 추천 조건을 담고 지난 비교 기록은 제외합니다.</p>'+
   '<p role="alert" class="lbWarn"'+(readOnly||unsaved?'':' hidden')+'>기기에 기록을 저장할 수 없습니다. 닫기 전에 내보내세요.</p>'+
   '<div class="lbBar"><div class="lbLine"><select aria-label="현재 보드" data-board>'+options(state.boards.map((_,i)=>i),i=>state.boards[i].name)+'</select>'+
   button('create','새 보드')+button('rename','이름 변경')+button('delete','보드 삭제')+'</div>'+
   '<div class="lbLine">'+(pending.length?'<select data-pick aria-label="보드에 담을 저장 작품">'+options(pending,name)+'</select>'+button('pick','보드에 담기'):'')+
   (items.length&&api.drawings?button('gallery','도면 모아보기'):'')+'</div></div>'+
   '<form class="lbLine" hidden><input required maxlength="48" aria-label="보드 이름" placeholder="보드 이름"><button type="submit">확인</button>'+button('cancel','취소')+'</form>'+
   '<div class="lbLast">'+resumeLine(b)+'</div>'+
   (!items.length?'<p class="lbEmpty">작품이나 도면에서 ‘보드에 담기’를 누르면 여기에 모입니다. 같은 작품의 평면도와 단면도를 따로 담고 메모할 수 있습니다.</p>':'')+
   '<div class="lbGrid">'+items.map(card).join('')+'</div>'+suggestions(saved)+'</div>';
  host.querySelector('[data-board]').value=state.active;
  observer?.disconnect();
  if(window.IntersectionObserver)observer=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
    observer.unobserve(e.target);hydrate(e.target)
   }
  },{rootMargin:'350px'});
  host.querySelectorAll('[data-lb-uid]').forEach(i=>observer?observer.observe(i):hydrate(i));
  if(focus)host.querySelector(focus)?.focus({preventScroll:true})
 }
 function move(i,j){
  const a=board().items;
  if(i===j||!a[i]||!a[j])return;
  a.splice(j,0,a.splice(i,1)[0]);persist();render('[data-ix="'+j+'"] .lbName')
 }
 function click(ev){
  const b=ev.target.closest('[data-lb]');if(!b||!host.contains(b))return;
  const u=b.closest('[data-u]')?.dataset.u,ix=Number(b.closest('[data-ix]')?.dataset.ix),cmd=b.dataset.lb;
  const form=host.querySelector('form'),items=board().items;
  switch(cmd){
   case 'create':case 'rename':
    form.hidden=false;form.dataset.action=cmd;
    form.querySelector('input').value=cmd==='rename'?board().name:'';
    form.querySelector('input').select();return;
   case 'resume':return continueHere();
   case 'forget':delete board().resume;persist();render('[data-board]');return;
   case 'cancel':form.hidden=true;return;
   case 'delete':
    if(!confirm('‘'+board().name+'’ 보드와 안에 적은 메모를 삭제할까요? 저장한 작품은 유지됩니다.'))return;
    state.boards.splice(state.active,1);state.active=0;
    if(!state.boards.length)state=blank();pickBoard();persist();break;
   case 'export':return exportFile();
   case 'import':return host.querySelector('[data-import]').click();
   case 'print':return printBoard();
   case 'pick':return add(host.querySelector('[data-pick]').value);
   case 'gallery':return api.drawings([...new Set(items.map(x=>x.uid))]);
   case 'prev':case 'next':return move(ix,ix+(cmd==='prev'?-1:1));
   case 'remove':
    if(items[ix].note&&!confirm('이 자료와 메모를 보드에서 뺄까요?'))return;
    items.splice(ix,1);persist();break;
   case 'add':return add(u);
   case 'open':return api.open(u);
   case 'plate':return api.viewPlate(u,items[ix].t);
   case 'save':if(!api.saved(u))api.save(u);break;
   case 'similar':case 'different':other=cmd==='different';limit=6;rememberPrefs();break;
   case 'more':limit+=6;break;
   default:return
  }
  render('[data-lb="'+cmd+'"]')
 }
 function change(ev){
  const el=ev.target,a=el.dataset;
  if(a.import!==undefined)return importFile(el.files[0]);
  if(a.size!==undefined){board().items[+a.size].size=+el.value;persist();el.closest('article').className='lbItem lbSpan'+el.value;return}
  if(a.board!==undefined){state.active=+el.value;pickBoard(true);persist()}
  else if(a.basis!==undefined)source=el.value;
  else if(a.unseen!==undefined)unseen=el.checked;
  else return;
  if(a.board===undefined)rememberPrefs();
  limit=6;render(a.unseen!==undefined?'[data-unseen]':a.board!==undefined?'[data-board]':'[data-basis]')
 }
 function submit(ev){
  ev.preventDefault();
  const f=ev.target,v=f.querySelector('input').value.trim();
  if(!v||state.boards.some((b,i)=>b.name===v&&(f.dataset.action==='create'||i!==state.active))){toast('다른 보드 이름을 입력해 주세요.');return}
  if(f.dataset.action==='create'){
   state.active=state.boards.push({name:v,items:[],prefs:{source:'board',other:false,unseen:true}})-1;pickBoard()
  }else board().name=v;
  persist();render('[data-board]')
 }
 function mount(container,newApi){
  load();pickBoard(true);host=container;api=newApi;cache=null;
  by=new Map(api.rows.map(r=>[r.uid,r]));
  host.onclick=click;host.onchange=change;host.onsubmit=submit;
  host.oninput=ev=>{
   const i=ev.target.dataset.note;
   if(i!==undefined){board().items[+i].note=ev.target.value;persist()}
  };
  host.onkeydown=ev=>{if(ev.target.matches('textarea,input,select'))ev.stopPropagation()};
  let drag=null;
  const clear=()=>host.querySelectorAll('.lbTarget').forEach(e=>e.classList.remove('lbTarget'));
  host.ondragstart=ev=>{
   if(!ev.target.matches('.lbDrag')){ev.preventDefault();return}
   drag=+ev.target.closest('[data-ix]').dataset.ix;
   ev.dataTransfer.setData('text/plain',String(drag));ev.dataTransfer.effectAllowed='move'
  };
  host.ondragover=ev=>{
   const dest=ev.target.closest('[data-ix]');
   if(drag===null||!dest)return;
   ev.preventDefault();clear();dest.classList.add('lbTarget')
  };
  host.ondragend=()=>{clear();drag=null};
  host.ondrop=ev=>{
   const dest=ev.target.closest('[data-ix]');
   if(drag===null||!dest)return;
   ev.preventDefault();clear();move(drag,+dest.dataset.ix);drag=null
  };
  render()
 }
 window.addEventListener('atlas-saved',()=>{if(live())render()});
 window.addEventListener('storage',ev=>{
  if((ev.key===key||ev.key===null)&&!unsaved){state=null;readOnly=false;load();pickBoard();syncHome();if(live())render()}
 });
 function syncHome(){
  const b=board(),home=document.getElementById('dcEnter');
  if(!home)return;
  let link=home.querySelector('.lbContinue');
  if(!b.resume&&!b.items.length){link?.remove();return}
  if(link?.dataset.kind===(b.resume?'design':'board')&&link.title.startsWith(b.name+' · '))return;
  if(!link){
   link=document.createElement('button');link.type='button';link.className='lbContinue';
   link.onclick=continueHere;home.append(link)
  }
  link.innerHTML=b.resume?'<span>지난 탐색&nbsp;</span>이어보기':'<span>보드&nbsp;</span>이어보기';
  link.dataset.kind=b.resume?'design':'board';
  link.title=b.name+' · '+link.textContent;
  link.setAttribute('aria-label',link.title)
 }
 function init(){load();syncHome()}
 return {mount,add,has,init}
})();
