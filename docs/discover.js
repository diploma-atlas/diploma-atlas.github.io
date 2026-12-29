'use strict';
const Discover=(()=>{
 const key='diploma-atlas.discovery.v1', e=esc, el=id;
 const empty=()=>({version:1,items:{},groups:['기본 모음'],questions:[],seen:[],round:0});
 let db=empty(),pool=[],library=[],group='',active='',picks=[],pair=[],textMode=false,filter='',loaded=false;
 let origin='',frame=0,redraw=null,gravity=null,trail=[],draft='',focusTag='',oldTab='',toastTimer,display=30;
 const uid=r=>canonical.get(r.id)?.uid||r.uid, canonical=new Map(), logic=u=>D.audit.logic[u]?.[1]||'';
 const row=u=>by[u], name=t=>D.branches[t]?.[0]||T[t]?.[0]||'', tone=t=>T[t[0]]?.[2]||'#bcc4d2';
 const btn=(cmd,label,x='',cls='')=>'<button type="button" data-dc="'+cmd+'" data-arg="'+e(x)+'" class="'+cls+'">'+label+'</button>';
 const marker=(t)=>'<i class="dcMark" style="--t:'+tone(t)+'"></i>';
 const tagged=(r,t)=>!!(t.length===1?r.codes.includes(t):Object.hasOwn(r.subtags,t));
 const evidence=u=>Object.entries(D.audit.roles[u]||{}).filter(([k,[i,c]])=>k.length>1&&i>=55&&c>=40)
 .sort(([,a],[,b])=>b[0]*b[1]-a[0]*a[1]||b[1]-a[1]||b[0]-a[0]).map(([k])=>k);
 let recent=null;
 function dismiss(){
  clearTimeout(toastTimer);recent=null;
  const n=el('dcNotice');n.hidden=true;n.replaceChildren()
 }
 function notify(text,quick){
  dismiss();
  const n=el('dcNotice'),message=document.createElement('span');
  message.textContent=text;n.append(message);
  if(quick){
   recent=quick;
   n.insertAdjacentHTML('beforeend',btn('undoQuick','되돌리기',quick.u)+btn('customize','모음·메모',quick.u))
  }
  n.hidden=false;
  const delay=ms=>{clearTimeout(toastTimer);toastTimer=setTimeout(dismiss,ms)};
  n.onpointerenter=n.onfocusin=()=>clearTimeout(toastTimer);
  n.onpointerleave=()=>{if(!n.matches(':focus-within'))delay(2400)};
  n.onfocusout=event=>{if(!n.contains(event.relatedTarget))delay(2400)};
  delay(quick?4800:3100)
 }
 function readData(v){
  const valid=x=>typeof x==='string'&&x.trim()&&x.length<=42;
  if(v?.version!==1||!v.items||Array.isArray(v.items)||typeof v.items!=='object'||!Array.isArray(v.groups)||!v.groups.every(valid)||!v.groups.includes('기본 모음')||!Array.isArray(v.questions))throw Error();
  const n=empty();n.groups=uniq(v.groups);
  for(const [u,a] of Object.entries(v.items)){
   if(!/^[a-f0-9]{8}$/.test(u)||!row(u)?.main||!['save','like','image'].includes(a.kind)||!n.groups.includes(a.group)||!Array.isArray(a.tags)||!a.tags.every(t=>typeof t==='string'&&(K.includes(t)||Object.hasOwn(D.branches,t)))||typeof a.note!=='string'||a.note.length>500)throw Error();
   n.items[u]={kind:a.kind,tags:uniq(a.tags),note:a.note,group:a.group,likedAt:a.kind==='like'&&Number.isSafeInteger(a.likedAt)&&a.likedAt>0&&a.likedAt<=Date.now()?a.likedAt:undefined}
  }
  for(const q of v.questions){
   if(typeof q.text!=='string'||!q.text.trim()||q.text.length>500||!Array.isArray(q.works)||!q.works.every(u=>typeof u==='string'&&/^[a-f0-9]{8}$/.test(u)&&row(u)?.main))throw Error();
   n.questions.push({text:q.text,works:uniq(q.works)})
  }
  n.seen=Array.isArray(v.seen)?v.seen.filter(u=>typeof u==='string'&&/^[a-f0-9]{8}$/.test(u)&&row(u)?.main):[];
  n.round=Number.isSafeInteger(v.round)&&v.round>=0?v.round:0;return n
 }
 let edited=false;
 function save(message,quick,newId,undone){
  if(el('dcEditor')?.open)edited=true;
  try{localStorage.setItem(key,JSON.stringify(db));if(newId)window.AtlasMetrics?.saved?.(newId);if(undone)window.AtlasMetrics?.cancelSave?.(undone);if(message)notify(message,quick)}
  catch{notify('기기에 저장하지 못했어요. 화면을 닫기 전에 백업을 내려받으세요.')}
  sync();window.dispatchEvent(new Event('atlas-saved'))
 }
 function init(){
  if(loaded)return;loaded=true;
  for(const r of all)if(r.main)canonical.set(r.id,r);
  library=all.filter(r=>r.main&&r.words);
  pool=library.filter(r=>logic(r.uid)&&evidence(r.uid).length);
  try{const old=localStorage.getItem(key);if(old)db=readData(JSON.parse(old))}
  catch{notify('저장 기록을 불러올 수 없어요. 백업 파일을 확인해 주세요.')}
  el('dcEditor').addEventListener('keydown',ev=>ev.stopPropagation());
  const refreshEdits=()=>{
   if(!edited||!el('drawer').hidden||el('dcEditor').open)return;
   edited=false;
   if(!['saved','taste','discover'].includes(tab)||!el('dc'))return;
   const previous=document.activeElement,link=previous?.dataset;
   render(false);
   if(!link||previous.isConnected)return;
   const next=[...el('dc').querySelectorAll('button')].find(({dataset:d})=>
    link.work?d.work===link.work:link.dc&&d.dc===link.dc&&d.arg===link.arg);
   (next||el('dcFilter')||el('dcGroup'))?.focus({preventScroll:true})
  };
  el('dcEditor').addEventListener('close',refreshEdits);
  new MutationObserver(refreshEdits).observe(el('drawer'),{attributes:true,attributeFilter:['hidden']});
  el('dcImport').onchange=async ev=>{
   const file=ev.target.files[0];ev.target.value='';if(!file)return;
   try{
    if(file.size>32000000)throw Error();
    const imported=readData(JSON.parse(await file.text()));
    if(!confirm('이 기기의 모음, 질문과 탐색 기록을 백업 내용으로 교체할까요?'))return;
    db=imported;resetUI();save('백업을 불러왔어요.');go('saved')
   }catch{notify('백업 형식이나 작품 번호를 확인해 주세요. 기존 기록은 유지했어요.')}
  };
  document.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&recent){dismiss()}
  });
  window.addEventListener('resize',()=>redraw?.());sync()
 }
 function resetUI(){sheetCat='';Four.clearDraft();sheet=[];chosen.clear();pair=[];picks=[];group='';filter='';draft='';focusTag='';gravity=null;trail=[];display=30}
 function sync(){
  DrawingDesk.sync();
  document.querySelectorAll('[data-dc="edit"]').forEach(b=>{
   const kind=db.items[b.dataset.arg]?.kind,yes=!!kind;
   b.classList.toggle('isStored',yes);
   b.setAttribute('aria-label',yes?'저장 정보 수정':'작품 저장');
   b.title=yes?'저장 정보 수정':'작품 저장';
   b.setAttribute('aria-pressed',String(yes));
   if(!b.classList.contains('dcPin'))b.textContent=kind==='like'?'관심 작품':kind==='image'?'도판 참고':yes?'저장됨':'저장'
  });
  document.querySelectorAll('.dcCount').forEach(n=>n.textContent=Object.keys(db.items).length||'')
 }
 const icons='<svg aria-hidden="true" viewBox="0 0 20 24"><path d="M3 2h14v19l-7-4.6L3 21Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/></svg>';
 function pin(r){return btn('edit',icons,uid(r),'dcPin')}
 function workTools(r){
  if(!r?.main&&!canonical.has(r?.id))return;
  const u=uid(r);
  const head=document.querySelector('#detail .workHeading');
  if(!head)return;
  head.insertAdjacentHTML('beforeend','<div class="dcWork">'+btn('edit','저장',u)+btn('saved','저장한 작품')+'</div>');sync()
 }
 function photo(r){
  return '<span class="dcPhoto" data-photo="'+r.uid+'">'+(!r.cover?'설명문으로 보기':'')+'</span>'
 }
 function photos(){
  for(const n of document.querySelectorAll('#other [data-photo]')){
   const r=by[n.dataset.photo];if(!r.cover||n.childElementCount)continue;
   const paint=()=>{
    if(!n.isConnected||n.childElementCount)return;
    const img=new Image();img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';
    img.onerror=()=>{n.textContent='이미지 없음'};n.replaceChildren(img);
    img.onload=()=>sharpenCover(img,r);img.src=previewURL(r)||r.cover
   };
   if(previewBytes||!previewTask)paint();else previewTask.then(paint)
  }
 }
 function options(current,allOpt=false){
  return (allOpt?'<option value="">모든 모음</option>':'')+join(db.groups,g=>choose(g,g,current))
 }
 const workBtn=(u,label)=>'<button type="button" class="dcTitle" data-work="'+u+'">'+e(label||row(u).title)+'</button>';
 // A bookmark is a reference. Only deliberate interest choices affect taste.
 function bookmark(u,button){
  if(!row(u)?.main)return;
  if(db.items[u]){edit(u);return}
  const item={kind:'save',group:(['saved','taste','discover'].includes(tab)&&group)||db.groups[0],tags:[],note:''};
  db.items[u]=item;
  if(!el('drawer').hidden)edited=true;
  save(item.group+'에 저장했어요',{u,item,button},u)
 }
 function edit(u,kind){
  dismiss();
  if(!row(u))return;
  const box=el('dcEditor');active=u;
  const a=db.items[u]||{group:group||db.groups[0],tags:[],note:'',kind:'save'};
  let tags=uniq([...evidence(u).slice(0,3),...a.tags]);
  const check=t=>'<label><input type="checkbox" name="reason" value="'+t+'" '+(a.tags.includes(t)?'checked':'')+'>'+marker(t)+e(name(t))+'</label>';
  box.innerHTML='<form id="dcForm"><div class="dcRow"><strong>작품 저장</strong>'+btn('cancel','닫기')+'</div><h2>'+e(row(u).title)+'</h2>'+
  '<fieldset><legend>어떻게 볼까요?</legend>'+join([['save','참고 자료'],['like','관심 있어요'],['image','도판만 참고']],([v,s])=>'<label><input type="radio" name="kind" value="'+v+'" '+((kind||a.kind)===v?'checked':'')+'>'+s+'</label>')+'</fieldset>'+
  '<section id="dcWhy"><h3>어떤 점이 끌렸나요?</h3><p>고른 이유만 분석해요. 비워 두면 자동 단서를 따로 표시해요.</p><div class="dcChecks">'+tags.map(check).join('')+'</div>'+
  '<details><summary>다른 담론에서 선택</summary><div class="dcChecks">'+K.map(k=>'<div>'+(tags.includes(k)?'':check(k))+Object.keys(D.branches).filter(t=>t[0]===k&&!tags.includes(t)).map(check).join('')+'</div>').join('')+'</div></details></section>'+
  '<label>메모 또는 직접 쓴 이유<textarea name="memo" maxlength="500" rows="2" placeholder="예를 들어 복도를 전시실처럼 쓰는 방식">'+e(a.note)+'</textarea></label>'+
  '<div class="dcRow"><label>모음<select name="group">'+options(a.group)+'</select></label><label>새 모음<input name="newGroup" type="text" maxlength="42" placeholder="이름을 쓰면 새로 만들어요"></label></div>'+
  '<p>관심 작품만 분석해요. 메모는 기기에 보관하고 자동 분석에 쓰지 않아요.</p><div class="dcRow">'+(db.items[u]?btn('remove','저장 해제',u):'<span></span>')+'<button type="submit" class="dcSolid">저장하기</button></div></form>';
  const form=el('dcForm'),show=()=>el('dcWhy').hidden=form.elements.kind.value!=='like';
  form.onchange=show;show();
  form.onsubmit=ev=>{
   ev.preventDefault();const f=new FormData(form),g=f.get('newGroup').trim()||f.get('group');
   if(!db.groups.includes(g))db.groups.push(g);
   const newId=db.items[u]?null:u;
   db.items[u]={kind:f.get('kind'),likedAt:likedAt(u,f.get('kind')),tags:f.get('kind')==='like'?f.getAll('reason'):[],group:g,note:f.get('memo').trim()};
   if(group&&tab==='saved')group=g;
   if(!picks.length)pair=[];
   if(focusTag&&!Object.values(db.items).some(a=>a.kind==='like'&&(!group||a.group===group)&&(a.tags.includes(focusTag)||!a.tags.length)))draft='';
   save('‘'+g+'’에 저장했어요.',null,newId);box.close()
  };
  box.showModal();box.scrollTop=0
 }
 function entrySet(liked=false){
  return Object.entries(db.items).filter(([u,a])=>(!group||a.group===group)&&(!liked||a.kind==='like')).reverse()
 }
 function interests(entries){
  const map=new Map();
  for(const [u,a]of entries){
   const direct=new Set(a.tags),keys=direct.size?[...direct]:evidence(u).slice(0,3);
   for(const t of keys){
    if(!map.has(t))map.set(t,{t,yes:[],auto:[]});
    map.get(t)[direct.has(t)?'yes':'auto'].push(u)
   }
  }
  return [...map.values()].sort((a,b)=>b.yes.length-a.yes.length||b.auto.length-a.auto.length)
 }
 function labels(r){
  return join(evidence(r.uid).slice(0,3),t=>'<span>'+marker(t)+e(name(t))+'</span>')
 }
 function badgeBar(){
  return '<div class="dcBar">'+join([['discover','작품 고르기'],['saved','저장한 작품'],['library','레퍼런스 보드'],['taste','나의 관심사'],['mix','담론 조합'],['lineage','공통 담론 탐색']],([v,s])=>'<button data-go="'+v+'" '+(v===tab?'aria-current="page"':'')+'>'+s+(v==='saved'?' <span class="dcCount"></span>':'')+'</button>')+'</div>'
 }
 function findPair(){
  let avail=pool.filter(r=>(textMode||r.cover)&&!db.seen.includes(r.uid)&&!db.items[r.uid]);
  if(!db.round&&!Object.keys(db.items).length&&!textMode)return ['2c90ce4d','7e7284a4'];
  if(avail.length<2)avail=pool.filter(r=>(textMode||r.cover)&&!pair.includes(r.uid));
  const choices=interests(entrySet(true)).slice(0,6);
  function rank(r){
   const v=choices.reduce((n,{t,yes},i)=>n+(tagged(r,t)?(yes.length?5:2):r.codes.includes(t[0])?1:0)/(i+1),0);
   return v+((parseInt(r.uid,16)*(db.round%101+1))%997)/1300
  }
  avail.sort((a,b)=>rank(b)-rank(a));
  const target=choices.find(({t,yes})=>yes.length&&avail.some(r=>evidence(r.uid).slice(0,3).includes(t)))||choices.find(({t,yes})=>yes.length&&avail.some(r=>tagged(r,t)));
  const left=(target&&(avail.find(r=>evidence(r.uid).slice(0,3).includes(target.t))||avail.find(r=>tagged(r,target.t))))||avail[0],right=avail.find(r=>r.source!==left.source&&!evidence(r.uid).some(t=>evidence(left.uid).includes(t))&&(!textMode||!r.cover))||avail.find(r=>r.source!==left.source)||avail.find(r=>r!==left);
  return [left.uid,right.uid]
 }
  let contact=true,sheet=[],chosen=new Set(),turn=0,sheetCat='';
 const likedAt=(u,kind)=>kind==='like'?(db.items[u]?.kind==='like'?db.items[u].likedAt:Date.now()):undefined;
 function tiles(us,hint){
  return '<div class="axTiles">'+us.map(u=>`<article><button data-work="${u}">${photo(row(u))}<b>${e(row(u).title)}</b><small>${e(hint(u))}</small></button>${pin(row(u))}${detailTags(row(u))}</article>`).join('')+'</div>'
 }
 const ui={tiles,workBtn,notify,photos,sync,saveQuestion(text,works){
  if(!text||!works.length){notify('질문과 근거 작품을 확인해 주세요.');return}
  if(!db.questions.some(q=>q.text===text&&q.works.join()===works.join()))db.questions.unshift({text,works});
  save('저장한 작품에 질문과 근거를 보관했어요.')
 }};
 function sheetNext(){
  const arr=library.filter(r=>r.cover&&!db.items[r.uid]&&!chosen.has(r.uid)&&Four.tags(r.uid).length&&(!sheetCat||Four.tags(r.uid).includes(sheetCat))),sources=new Set();
  sheet=[];
  if(!arr.length)return;
  const start=(turn++*223+db.round*173)%arr.length;
  for(let i=0;i<arr.length&&sheet.length<12;i++){
   const r=arr[(start+i*137)%arr.length];if(sources.has(r.source))continue;
   sheet.push(r.uid);sources.add(r.source)
  }
  for(let j=0;j<arr.length&&sheet.length<12;j++){const r=arr[(start+j)%arr.length];if(!sheet.includes(r.uid))sheet.push(r.uid)}
 }
 function sheetCategories(){
  const available=library.filter(r=>r.cover&&!db.items[r.uid]).map(r=>r.uid);
  const opts=Four.axes.map((k,i)=>'<optgroup label="'+['담론','건축적 조작','공간 조직','프로그램'][i]+'">'+Four.rank(available,k).map(([t,n])=>choose(t,Four.tag(t)+' · '+n.toLocaleString('ko-KR')+'작품',sheetCat)).join('')+'</optgroup>').join('');
  return '<label class="sheetCategories">관심 분야<select id="sheetCat">'+choose('','모든 분야',sheetCat)+opts+'</select></label>'
 }
 function gallery(){
  for(const u of chosen)if(db.items[u])chosen.delete(u);
  sheet=sheet.filter(u=>!db.items[u]);if(!sheet.length)sheetNext();
  return `<section class="ax"><div class="axHead"><h2>어떤 장면에 눈이 가나요?</h2>${btn('contrast','두 작품씩 비교')}</div>
   <p>눈길이 가는 이미지를 골라 보세요. 관심 분야를 바꿔도 선택은 유지됩니다. ‘${e(group||db.groups[0])}’에 저장한 작품을 바탕으로 설계 질문을 제안합니다.</p><div class="sheetBar">${sheetCategories()}${btn('fresh','다른 이미지')}</div>
   <div class="axTiles axSheet">${sheet.map(u=>`<article><button data-dc="imagePick" data-arg="${u}" aria-pressed="${chosen.has(u)}">${photo(row(u))}<b>${e(row(u).title)}</b><small>${e(S[row(u).source])} · ${row(u).year}</small></button>${workBtn(u,'작품 정보')}${detailTags(row(u))}</article>`).join('')||'이 분야에서 더 고를 이미지가 없습니다. 다른 분야를 선택해 보세요.'}</div>
   <div class="axFoot"><span id="axCount">${chosen.size}작품 선택</span>${btn('clearSheet','선택 취소')}<button class="dcSolid" data-dc="acceptSheet" ${chosen.size?'':'disabled'}>관심 저장 · 질문 만들기</button></div></section>`
 }
 function sheetAction(cmd,x){
  if(cmd==='contrast'){contact=!contact;render();return}
  if(cmd==='fresh'){sheetNext();render();return}
  if(cmd==='acceptSheet'){
   for(const u of chosen)if(!db.items[u])db.items[u]={kind:'like',likedAt:Date.now(),tags:[],note:'',group:group||db.groups[0]};
   chosen.clear();sheet=[];save();go('taste');return
  }
  if(cmd==='clearSheet')chosen.clear();
  else if(chosen.has(x))chosen.delete(x);else chosen.add(x);
  for(const b of document.querySelectorAll('[data-dc="imagePick"]'))b.setAttribute('aria-pressed',String(chosen.has(b.dataset.arg)));
  el('axCount').textContent=chosen.size+'작품 선택';document.querySelector('[data-dc="acceptSheet"]').disabled=!chosen.size
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-axcombo]');if(!b||!loaded)return;
  Four.reset(b.dataset.axcombo.split(',').filter(Boolean));go('mix')
 });
 function discover(){
  if(contact)return gallery();
  if(!pair.length)pair=findPair();
  const chosen=entrySet(true).length;
  return '<div class="dcRow dcHero"><h2>어느 쪽이 더 궁금한가요?</h2>'+btn('contrast','이미지 모아보기')+btn('mode',textMode?'이미지로 비교':'설명문으로 비교')+'</div><p>끌리는 작품을 골라 보세요. 둘 다 고르거나 이 비교를 건너뛸 수 있어요.</p>'+
  (group?'<p>현재 모음　'+e(group)+'</p>':'')+'<div class="dcPair">'+join(pair,(u,i)=>{
   const r=row(u),on=picks.includes(u);
   return '<article class="'+(on?'chosen':'')+'"><button class="dcChoose" data-dc="pick" data-arg="'+u+'" aria-pressed="'+on+'"><div class="dcPairHead">'+(textMode?'':photo(r))+'<span><b>'+e(r.title)+'</b><span class="dcKeywords">'+labels(r)+'</span></span></div><span class="dcSummary">'+e(logic(u))+'</span><span class="dcSelect">'+(on?'선택 취소':'관심 있어요')+'</span></button>'+workBtn(u,'작품 정보와 원문')+'</article>'
  })+'</div><div class="dcRow dcNext"><span>관심 '+chosen+'작품　·　비교 '+db.round+'회</span><div>'+btn('skip','건너뛰기')+btn('next','선택한 작품 저장','','dcSolid')+'</div></div>'+
  '<p class="dcFoot">설명문을 AI가 요약했어요. 첫 비교 이후에는 관심 담론이 비슷한 작품과 다른 접근의 작품을 함께 보여 줍니다. 판독 메모와 핵심 단서가 있는 '+fmt(pool.length)+'작품 중에서 비교해요. 건너뛰는 작품은 선호에 반영하지 않아요.</p>'+
  (chosen?'<div class="dcRecent"><h3>최근 선택</h3>'+entrySet(true).slice(0,4).map(([u,a])=>'<div class="dcRow">'+workBtn(u)+' '+btn('why',a.tags.length?a.tags.map(t=>e(name(t))).join(' · '):'끌린 이유 선택',u)+'</div>').join('')+btn('taste','내 관심사와 설계 질문 보기','','dcAccent')+'</div>':'')
 }
 function lineItem(u,aside=''){
  const r=row(u);
  return '<div class="dcLine"><button aria-label="'+e(r.title)+' 상세" data-work="'+u+'">'+photo(r)+'</button><div>'+workBtn(u)+'<small>'+e(S[r.source])+'　'+r.year+'</small>'+aside+detailTags(r)+'</div><div class="dcActs">'+btn('edit','저장',u)+(r.codes?btn('gravity','닮은 작품 찾기',u):'')+
   (tab==='saved'?'<button data-shelf="item" data-kind="0" data-uid="'+u+'">레퍼런스 보드에 담기</button><button class="dcRemove" data-dc="remove" data-arg="'+u+'" aria-label="'+e(r.title)+' 저장 삭제">삭제</button>':'')+'</div></div>'
 }
 function stored(){
  const all=entrySet(),a=all.filter(([,v])=>!filter||v.kind===filter);
  return '<div class="dcRow dcHero"><h2>저장한 작품 <span>'+a.length+'</span></h2>'+btn('taste','관심사 분석','','dcAccent')+'</div>'+DrawingDesk.toolbar()+'<div class="dcTools"><select aria-label="모음" id="dcGroup">'+options(group,true)+'</select><select id="dcFilter" aria-label="저장 기준">'+[['','모든 기준'],['save','참고 자료'],['like','관심 있어요'],['image','도판만 참고']].map(([k,t])=>choose(k,t,filter)).join('')+'</select>'+btn('create','새 모음')+(group&&group!=='기본 모음'?btn('rename','이름 수정')+btn('drop','모음 해제'):'')+'</div>'+
  (a.length?join(a.slice(0,display),([u,v])=>lineItem(u,'<small>'+e(v.group)+'　·　'+({save:'참고 자료',like:'관심 있어요',image:'도판만 참고'}[v.kind])+'</small><div class="dcKeywords">'+v.tags.map(t=>'<span>'+marker(t)+e(name(t))+'</span>').join('')+'</div>'+(v.note?'<p>'+e(v.note)+'</p>':'')))+(a.length>display?btn('more','더 보기'):''):'<p class="dcEmpty">이 조건에 저장된 작품이 없어요. '+btn('discover','이미지 고르기')+' 또는 <button data-go="list">작품 보기</button></p>')+
  '<section class="dcBottom"><h3>저장한 설계 질문</h3>'+join(db.questions,(q,i)=>'<div class="dcQuestion"><b>'+e(q.text)+'</b><div>'+q.works.map(u=>workBtn(u)).join('')+'</div>'+btn('delQuestion','질문 삭제',i)+'</div>')+(db.questions.length?'':'<p>나의 관심사에서 직접 고친 질문과 근거 작품을 함께 보관할 수 있어요.</p>')+
  '<h3>이 기기의 기록</h3><p>로그인 없이 이 브라우저에만 저장합니다. 기기를 옮기거나 브라우저 데이터를 지우기 전에 백업하세요. 백업에는 메모와 설계 질문이 포함됩니다. 레퍼런스 보드는 보드 탭에서 별도로 백업하세요.</p><div class="dcTools">'+btn('backup','백업 내려받기')+btn('restore','백업 가져오기')+btn('erase','기록 삭제')+'</div></section>'
 }

 const prompts={
 G0:"원래의 쓰임이 끝난 건물에서 어떤 동선을 남겨야 새 이용자가 길을 찾기 쉬울까요?",
 G1:"오래된 건물의 외벽을 얼마나 손대야 겨울에도 쓰지 않던 방을 열 수 있을까요?",
 G2:"증축부와 옛 건물을 잇는 틈이 두 건물에 없던 어떤 공용 공간이 될 수 있을까요?",
 G3:"한 칸만 걷어내 도시의 길을 연다면 어느 구조를 남겨야 할까요?",
 G4:"기존 기둥 간격을 유지하면서 서로 다른 크기의 방들을 어떻게 배치할까요?",
 G5:"멈춘 생산 라인을 동네가 함께 쓰는 길로 바꾸면 어떤 작업을 곁에 남길 수 있을까요?",
 G6:"건물의 일부를 계속 쓰면서 바꿔 나가려면 어디부터 열고 고쳐야 할까요?",
 G7:"제 기능을 잃은 기반 시설의 높이 차를 동네를 잇는 길로 어떻게 바꿀까요?",
 H0:"기념물을 보존하면서도 그 주변을 일상의 장소로 되돌릴 수 있을까요?",
 H1:"특별한 날에만 모이던 추모의 장소가 평소에는 누구에게 어떻게 열릴까요?",
 H2:"서로 다른 주민의 기억을 하나의 이야기로 합치지 않고 한 장소에 보여 줄 수 있을까요?",
 H3:"동네의 건물이 바뀌어도 주민이 알아볼 수 있는 공간의 규칙은 무엇일까요?",
 H4:"다른 시기에 만들어진 벽과 바닥이 만나는 곳에서 시간의 차이를 어떻게 드러낼까요?",
 H5:"기록을 보존하는 환경과 주민이 기록을 꺼내 읽는 공간은 어디에서 만날까요?",
 H6:"조용히 애도할 장소와 함께 식사하는 장소를 어떻게 오갈 수 있을까요?",
 H7:"식민지 시기에 만들어진 정면과 진입 순서를 바꾸면 누구의 역사가 보일까요?",
 H8:"산업시설의 기계와 일하던 사람의 동선을 어떻게 함께 남길까요?",
 E0:"수업이 끝나면 학교의 어느 부분까지 동네에 열 수 있을까요?",
 E1:"관객이 무대를 준비하는 과정을 보게 되면 공연장의 입구는 어디가 될까요?",
 E3:"작업실의 집중과 방문객의 구경을 한 건물에서 어떻게 양립시킬까요?",
 E4:"행사가 없는 평일에도 사람들이 문화시설을 거쳐 갈 이유는 무엇일까요?",
 E5:"실습실과 현장의 작업장을 연결해 초보자도 제작에 참여하게 하려면?",
 F0:"데이터센터에서 나온 열을 이웃이 쓴다면 건물의 경계에 무엇이 놓일까요?",
 F1:"자동화한 작업과 사람의 판단이 만나는 곳은 누구에게 열려 있어야 할까요?",
 F2:"화면이 꺼져도 이용자가 공간의 경계와 경로를 읽을 수 있을까요?",
 F3:"디지털 가공 도구의 크기와 허용 오차가 건물의 접합부를 어떻게 바꿀까요?",
 F4:"안정적인 연결과 개인 작업실을 갖지 못한 사람은 동네 어디에서 일할 수 있을까요?",
 F5:"온라인에서 만난 사람들이 처음 대면할 때 어떤 중간 공간이 필요할까요?",
 F6:"출입 기록을 남기지 않고도 공공시설의 안전과 접근을 어떻게 조정할까요?",
 N0:"소리가 새어 나가는 정도로 방 사이의 거리를 정하면 어떤 평면이 나올까요?",
 N1:"손끝과 냄새만으로 공간의 변화를 알아차릴 수 있게 하려면?",
 N2:"가장 짧은 길과 천천히 둘러 가는 길을 어디에서 만나게 할까요?",
 N3:"하루 동안 변하는 그림자가 머무르는 자리와 이동하는 길을 어떻게 바꿀까요?",
 N4:"자극에 민감한 이용자가 빛과 소리의 강도를 스스로 선택할 수 있을까요?",
 T0:"익숙한 건축 유형에서 하나의 규칙을 없애면 어떤 생활이 가능할까요?",
 T1:"실물 크기로 시험한 한 칸의 결과를 건물 전체로 어떻게 확장할까요?",
 T2:"반복되는 한 칸에서 바꿀 수 있는 부분과 공통으로 남길 부분은 무엇일까요?",
 T3:"한 집에 사는 사람의 관계가 바뀔 때 어느 방부터 나누거나 합칠까요?",
 T4:"서로 다른 건축 유형이 계단 하나를 공유하면 어떤 새로운 쓰임이 생길까요?",
 T5:"생산이 이루어지는 장소에서 시민이 드나들 수 있는 범위는 어디까지일까요?",
 T6:"한 블록을 여러 방향에서 통과할 수 있게 하면 필지의 앞과 뒤는 어떻게 달라질까요?",
 M0:"흙과 목재가 서로 다르게 늙는다면 어느 부분을 먼저 교체할 수 있어야 할까요?",
 M1:"이사할 때 함께 가져갈 수 있는 방을 만들려면 부재를 어떤 순서로 조립할까요?",
 M2:"하중을 전달하는 구조가 사람들이 모이는 자리를 어떻게 결정할까요?",
 M3:"서로 다른 속도로 시공하는 철골과 조적은 어느 지점에서 만나는 편이 좋을까요?",
 M4:"재료를 깎고 쌓고 고정한 과정이 완성된 방 안에서도 읽힐 수 있을까요?",
 M5:"지역에서 쓸 수 있는 도구와 인력이 정해져 있다면 어떤 구법을 선택할까요?",
 K0:"물이 들어오는 계절에도 사람들이 걸어서 갈 수 있어야 하는 장소는 어디일까요?",
 K1:"에너지 사용이 서로 다른 시간대에 몰리는 시설을 한데 두면 무엇을 공유할 수 있을까요?",
 K2:"한여름 가장 뜨거운 시간에 그늘을 따라 동네를 걸을 수 있을까요?",
 K3:"기계 설비를 켜기 전에 이용자가 어떤 창과 문을 움직여 실내 환경을 조절할까요?",
 K4:"물이 모자란 계절에 건물 안에서 먼저 줄이거나 다시 쓸 물은 무엇일까요?",
 K5:"재난 직후 피난처가 될 방을 평소에는 누가 사용할까요?",
 K6:"대피와 일상의 동선이 같은 길을 쓴다면 어디에서 쉬고 도움을 받을까요?",
 K7:"철거와 증축의 탄소 배출을 함께 비교했을 때 어떤 구조를 오래 남겨야 할까요?",
 K8:"30년 뒤의 기후를 가정했을 때 지금부터 바꿔 둘 건물의 단면은 무엇일까요?",
 L0:"건물과 땅이 만나는 곳에 어떤 종이 머물고 이동할 수 있을까요?",
 L1:"계절마다 달라지는 물가에서 사람의 길과 습지의 경계를 어떻게 정할까요?",
 L2:"사람과 다른 생물이 같은 공간을 다른 시간에 사용하도록 설계할 수 있을까요?",
 L3:"사람이 손을 떼고 식생이 돌아올 때 어떤 구조만 남겨야 할까요?",
 L4:"토양이 회복되는 긴 시간 동안 주민에게 단계적으로 열 수 있는 장소는 어디일까요?",
 L5:"두 녹지를 잇는 생태 통로와 보행로는 어느 구간에서 갈라져야 할까요?",
 L6:"동네의 녹지를 함께 돌보는 일이 주민의 일과에 들어오려면 무엇이 필요할까요?",
 J0:"비가 오는 날에만 나타나는 물길이 건물의 평소 동선을 어떻게 바꿀까요?",
 J1:"버린 물건을 수리하고 다시 쓰는 과정에 주민은 어디부터 참여할 수 있을까요?",
 J2:"건물을 자재의 임시 보관소로 본다면 다음 사용을 위해 무엇을 기록하고 분리할까요?",
 J3:"물을 모으고 정화하는 시설을 공개할 때 접근과 위생을 어떻게 조율할까요?",
 J4:"유기물이 에너지로 바뀌는 시설에서 악취와 열을 각각 어디로 보낼까요?",
 J5:"철거 현장에서 회수한 부재의 길이와 수량에 맞춰 어떤 방을 만들 수 있을까요?",
 J6:"해체 현장과 다음 공사 사이에 재료를 검사하고 쌓아 둘 곳은 어디일까요?",
 B0:"먹거리를 기르고 나누는 일을 어느 지점에서 주민의 일상과 연결할까요?",
 B1:"소음이 큰 작업과 조용히 배우는 일을 한 공방에서 어떻게 나눌까요?",
 B2:"공장의 물류 동선과 동네의 일상 동선이 만날 수 있는 지점은 어디일까요?",
 B3:"여러 가게가 공동으로 관리할 장소를 정할 때 공간의 단위는 누가 결정할까요?",
 B4:"에너지를 만드는 시설에서 남는 열이나 물을 이웃은 어떻게 쓸 수 있을까요?",
 B5:"수확이 끝난 농지와 저장고는 다음 파종 전까지 무엇을 수용할 수 있을까요?",
 B6:"상품이 도착하는 새벽과 장이 끝난 밤에 시장의 통로는 누구의 장소가 될까요?",
 D0:"주거비를 낮추면서 각 가구가 포기하지 않아도 될 최소한의 공간은 무엇일까요?",
 D1:"함께 사는 사람들이 공동 식사에 참여할지 매일 선택할 수 있는 평면은 어떤 모습일까요?",
 D2:"공동주택의 한 층에서 현관문을 열기 전에 이웃과 잠깐 머물 수 있을까요?",
 D3:"가구원이 늘거나 줄어도 이사하지 않으려면 어떤 방을 주고받을 수 있어야 할까요?",
 D4:"짧게 머무는 학생도 동네에 관계를 남길 수 있는 주거 공간은 어떤 모습일까요?",
 D5:"임시 거처에서 장기 거주로 넘어갈 때 같은 자리에 남길 수 있는 것은 무엇일까요?",
 D6:"서로 다른 세대가 돌봄을 주고받으면서 각자의 생활 리듬을 유지하려면?",
 D8:"저층 주거지를 고쳐 가구 수를 늘려도 골목의 햇빛과 마당을 지킬 수 있을까요?",
 D9:"집에서 일할 때 손님과 가족의 동선은 어느 문에서 갈라져야 할까요?",
 D10:"이웃의 일상에 열려 있는 주거지의 경계는 어느 정도 두께가 필요할까요?",
 D11:"같은 대지에 집을 더 지으면 공동으로 사용할 외부 공간은 어떻게 달라질까요?",
 C0:"기억이 흐려져도 스스로 집으로 돌아올 수 있도록 길에 어떤 단서를 둘까요?",
 C1:"다른 사람과 거리를 두고 싶을 때도 보살핌을 요청할 수 있는 방은 어떤 모습일까요?",
 C2:"진료를 기다리는 동안 사생활을 지키며 바깥 공기를 접할 수 있을까요?",
 C3:"생의 마지막 시기에 가족과 보내는 시간과 돌봄의 동선을 어떻게 조율할까요?",
 C4:"아이가 스스로 탐색하는 범위와 보호자가 지켜볼 수 있는 범위를 어떻게 겹칠까요?",
 C5:"회복하는 속도가 다른 사람들이 같은 길에서 쉬어 갈 수 있게 하려면?",
 C6:"돌봄을 받으러 온 사람도 다른 사람을 도울 수 있는 장소는 어디일까요?",
 C7:"혼자 있고 싶을 때도 안전하게 머물 수 있는 공공 공간을 어떻게 만들까요?",
 C8:"운동을 계획하지 않아도 몸을 움직이게 하는 길은 일상 동선과 어디서 만날까요?",
 A0:"특별한 행사가 없어도 사람들이 광장에 머물 수 있는 가장 작은 조건은 무엇일까요?",
 A1:"서로 다른 집단이 공용실 하나를 시간대별로 사용하려면 어떤 물건과 경계를 옮겨야 할까요?",
 A2:"별도의 우회로 없이 누구나 같은 입구에서 진입 방식과 쉴 곳을 선택할 수 있을까요?",
 A4:"동네가 바뀐 뒤에도 오래된 가게가 남을 수 있도록 임대 공간을 어떻게 나눌까요?",
 A5:"낯선 곳에 도착한 사람이 첫날부터 직접 정할 수 있는 공간의 범위는 어디까지일까요?",
 A6:"정체성을 드러낼지 스스로 결정하면서도 함께 모일 수 있는 장소를 어떻게 만들까요?",
 I0:"자전거의 속도와 보행자의 속도가 다른 길에서 어디를 함께 쓰고 갈라져야 할까요?",
 I1:"열차를 타지 않는 사람도 역을 통해 동네를 가로지를 수 있을까요?",
 I2:"환승하는 사람이 잠시 동네에 머물게 하려면 어떤 일상 시설을 연결할까요?",
 I4:"오래된 필지와 새로운 가로가 겹치는 곳에서 누구의 동선을 먼저 남겨야 할까요?",
 I5:"다리가 두 지점을 잇는 동시에 한 곳에 머무는 장소가 되려면 단면을 어떻게 바꿀까요?",

 G:'기존 건물에서 무엇을 남기고 어디를 바꾸면 새로운 쓰임이 시작될까요?',
 H:'지워진 기억을 매일 걷는 길에서 어떻게 다시 경험할 수 있을까요?',
 E:'수업이나 전시가 끝난 뒤에도 주민들이 배움을 이어갈 공간은 어떤 모습일까요?',
 F:'디지털 기반 시설이 만드는 물리적 경계를 시민에게 어떻게 열 수 있을까요?',
 N:'빛과 소리의 변화로 이용자가 머무는 시간과 경로를 스스로 선택하게 하려면?',
 T:'반복되는 기본 단위가 서로 다른 생활방식을 수용하려면 어디가 달라져야 할까요?',
 M:'현장에서 얻을 수 있는 재료의 크기와 성질이 구조와 방의 폭을 결정한다면?',
 K:'계절마다 쾌적한 장소가 달라질 때 사람이 머무는 공간은 어떻게 움직일까요?',
 L:'사람이 지나는 시간과 다른 생물이 머무는 시간을 한 장소에서 어떻게 조율할까요?',
 J:'버려지는 자원이 다시 쓰이는 과정을 일상의 동선에서 어떻게 드러낼까요?',
 B:'생산이 사라진 동네에서 만드는 사람과 배우는 사람이 만날 장소는 어디일까요?',
 D:'서로 다른 가구가 사생활을 지키면서도 일상을 나눌 경계는 어디일까요?',
 C:'돌봄을 받는 사람도 타인과 만나는 정도를 직접 결정할 수 있는 공간은 어떤 모습일까요?',
 A:'공간을 쓰는 사람과 관리하는 사람이 다를 때 누가 어디까지 드나들 수 있어야 할까요?',
 I:'단절된 두 생활권을 잇는 길이 동시에 머무를 장소가 되려면 무엇이 필요할까요?',
 E2:'도서관에서 누구에게나 열린 통로와 혼자 읽는 자리를 어떻게 연결할까요?',
 G8:'해체하거나 굴착한 재료의 크기와 양이 새 건물의 구조를 결정한다면?',
 I3:'동네를 단절시킨 경계에 어떤 일상적 목적지를 두어야 주민들이 자주 건너갈까요?',
 A3:'운영에 참여하는 사람과 가끔 쓰는 사람이 함께 결정해야 하는 공간의 경계는 어디일까요?'
 };
 function suggest(t,entries){
  const seeds=entries.map(([u])=>row(u)),seen=new Set(Object.keys(db.items));
  const roots=new Set(seeds.flatMap(r=>Object.keys(r.subtags)));
  const related=library.filter(r=>!seen.has(r.uid)&&tagged(r,t));
  const overlap=r=>Object.keys(r.subtags).filter(k=>roots.has(k)&&k!==t);
  const val=r=>{const pair=D.audit.roles[r.uid]?.[t];return pair?pair[0]*pair[1]/10000:0};
  const ordered=related.slice().sort((a,b)=>val(b)-val(a)||a.uid.localeCompare(b.uid));
  const picks=[];
  function take(label,arr){
   const fresh=arr.filter(r=>!picks.some(x=>x.r===r));
   const r=fresh.find(r=>!picks.some(x=>x.r.source===r.source))||fresh[0];
   if(r)picks.push({label,r})
  }
  const matches=ordered.filter(r=>overlap(r).length);
  take('선택과 닮은 사례',matches);
  take('같은 관심사, 다른 조합',ordered.filter(r=>!overlap(r).length&&Object.keys(r.subtags).length>=2));
  take('더 살펴볼 사례',ordered);
  return picks
 }
 function taste(){
  const a=entrySet(true),scores=interests(a);
  const top='<div class="dcRow dcHero"><h2>나의 건축적 관심사</h2><select id="dcGroup" aria-label="모음">'+options(group,true)+'</select></div>';
  if(!a.length)return top+'<p class="dcEmpty">‘관심 있어요’로 고른 작품이 아직 없어요. 참고용 저장과 도판은 분석에서 제외해요.</p>'+btn('discover','이미지 고르기','','dcSolid')+' '+btn('saved','저장 기준 수정');
  if(!scores.some(s=>s.t===focusTag)){focusTag=scores[0]?.t||'';draft=''}
  const selected=scores.find(s=>s.t===focusTag),t=focusTag;
  const explain='<p>관심 '+a.length+'작품　·　'+(a.length<3?'지금은 한 작품씩 살펴보세요. 세 작품부터 반복된 단서를 보여 드려요.':'직접 고른 이유를 먼저 표시해요. 점선은 AI가 제안한 단서예요.')+'</p>';
  if(!t)return top+Four.profile(a,ui)+explain+'<p>표시할 단서가 없습니다. 작품별로 관심 이유를 골라 주세요.</p>'+join(a,([u])=>lineItem(u));
  const selectedU=selected.yes.concat(selected.auto);
  const shown=db.seen.filter(u=>tagged(row(u),t)).length;
  const question=prompts[t]||prompts[t[0]];
  const list=scores;
  const total=library.filter(r=>tagged(r,t)).length;
  const reason=join(list,({t:k,yes,auto})=>'<button class="dcMeter" data-dc="tag" data-arg="'+k+'" aria-pressed="'+(k===t)+'" style="--dc:'+tone(k)+'"><span>'+marker(k)+e(name(k))+'</span><b>'+yes.length+' / '+auto.length+'</b><span class="dcRail"><i style="width:'+100*yes.length/a.length+'%"></i><i style="width:'+100*auto.length/a.length+'%"></i></span></button>');
  const recommended=suggest(t,a.filter(([u])=>selectedU.includes(u)));
  const q=draft||question;
  const raw=selectedU.slice(0,5).map(u=>'<div class="dcRow">'+workBtn(u)+(row(u).codes?btn('gravity','닮은 작품 찾기',u):'')+btn('why',selected.yes.includes(u)?'직접 선택':'제안 검토',u)+'</div>').join('');
  return top+Four.profile(a,ui)+explain+'<div class="dcAnalysis"><div><h3>'+(a.length>=3?'모음의 관심 단서':'선택한 작품의 단서')+'</h3><small>숫자는 직접 선택 / 자동 제안 작품 수예요.</small>'+reason+'</div>'+
  '<section><h3>'+marker(t)+e(name(t))+'</h3><p>직접 선택 '+selected.yes.length+'작품　·　제안 '+selected.auto.length+'작품<br>전체 설명문 '+fmt(library.length)+'작품 중 '+fmt(total)+'작품에서 분류<br>비교를 마친 '+db.seen.length+'작품 중 '+shown+'작품에서 분류'+(a.length>=3&&selectedU.length>=2?'<br>이 모음에서 '+selectedU.length+'작품에 반복된 단서예요.':'')+'</p>'+raw+
  '<p>작품의 저장 정보를 수정해 단서를 바꾸거나 분석에서 뺄 수 있어요.</p><label for="dcQuestion">설계 질문 초안</label><textarea rows="3" id="dcQuestion" maxlength="500">'+e(q)+'</textarea>'+
  '<div class="dcTools">'+btn('question','질문과 근거 저장','','dcSolid')+btn('copyQ','질문 복사')+btn('resetQ','초안 복원')+'</div><small>이 단서를 고른 '+selectedU.length+'작품과 함께 저장해요.</small></section></div>'+
  '<h3>같이 읽을 작품</h3><p>‘'+e(name(t))+'’ 분류를 우선하고, 다른 담론과 기관이 다양한 사례를 골랐어요. 분류가 맞는지 원문에서 확인하세요.</p>'+
  join(recommended,({label,r})=>lineItem(r.uid,'<p>'+label+'　·　'+e(Object.keys(r.subtags).filter(k=>k!==t).slice(0,3).map(name).join(' · '))+'</p>'))+btn('discover','비교 계속하기','','dcAccent')
 }
 function showGravity(u,reason=''){
  if(!row(u)?.codes&&!Four.tags(u).length){notify('비교할 분류가 없어요.');return}
  if(tab==='gravity'){trail.push({u:gravity.u,reason:gravity.reason,path:gravity.path,scroll:scrollY});trail=trail.slice(-30)}
  else{oldTab=tab;trail=[];coords.clear();origin={y:scrollY,drawer:!el('drawer').hidden,u}}
  const path=tab==='gravity'&&gravity?.path&&routeReady(row(u),gravity.path)?gravity.path:'';
  gravity={u,reason,path,scroll:0};go('gravity')
 }
 function gravityPage(){
  const {u,reason}=gravity,r=row(u);
  const lens=gravity.path||(Object.keys(r.subtags).length?'all':'base');
  const path=routeByKey.get(lens),options=pathways.filter(([k])=>routeReady(r,k));
  if(!peerIndex)peerIndex=createPeerIndex();
  const prior=roleView;let ranked;
  try{roleView=true;ranked=scorePeers(r,lens).results}finally{roleView=prior}
  const keys=uniq([...(db.items[u]?.tags||[]),...Object.keys(r.subtags),...r.codes]);
  const peers=ranked.filter(m=>!reason||tagged(m.d,reason));
  gravity.list=peers;
  return '<div class="dcRow dcHero"><h2>별자리로 탐색</h2>'+btn('back',trail.length?'이전 기준작':'돌아가기')+'</div><p>중심은 기준작, 반경은 현재 후보 안에서의 순위예요. 별끼리의 거리는 유사도를 뜻하지 않아요.</p>'+
  (options.length?'<label class="routeSelect">비교 기준<select id="dcRoute">'+choose('','종합',gravity.path)+options.map(([k,title])=>choose(k,title,gravity.path)).join('')+'</select></label>':'')+
  (path?'<p class="routeNote">'+path[2]+' 작품 설명에서 추정한 분류를 기준으로 비교합니다.</p>':'')+
  '<div class="dcOrbit"><div><div class="dcRow"><select id="dcLens" aria-label="관심 이유로 좁히기"><option value="">'+(path?'추가 조건 없음':'모든 공통 담론')+'</option>'+keys.map(k=>choose(k,name(k),reason)).join('')+'</select><small>'+fmt(peers.length)+'작품</small></div>'+
  '<canvas id="dcSky" aria-label="기준작 주변의 추천 작품입니다. 목록에서도 같은 작품을 선택할 수 있습니다."></canvas><div id="dcHover" aria-live="polite"></div></div><div class="dcRanks">'+workBtn(u)+'<small>'+e(S[r.source])+'　'+r.year+'　·　기준작</small>'+btn('edit','저장',u)+'<p>'+(path?'선택한 조건에 맞는 작품을 나머지 축과 지도 분류로 정렬했습니다.':'공통 '+(lens==='base'?'대범주':'세부 분류')+'에 중요도·확신도와 희소성을 반영했어요.')+' 제목으로 중심을 옮기거나 상세를 열어보세요.</p>'+
  join(peers.slice(0,12),({d,score},i)=>'<div class="dcRank" data-rank="'+i+'">'+btn('center',e(d.title),d.uid)+'<small>'+(100*score).toFixed(1)+'점</small>'+workBtn(d.uid,'상세')+(path?'<small class="routeProof">'+routeProof(r,peers[i],lens)+'</small>':'')+'</div>')+(!peers.length?'<p>이 조건에 맞는 이웃이 없어요. 다른 이유를 골라 보세요.</p>':'')+'</div></div>'
 }
 let coords=new Map();
 function chart(){
  const canvas=el('dcSky'),c=canvas.getContext('2d'),u=gravity.u;
  const points=gravity.list.map(({d,score},i,arr)=>{
   const theta=Math.atan2(-d.y||0,d.x||0)+((parseInt(d.uid,16)%997)/997-.5)*.18;
   const rad=arr.length===1?.28:.14+.84*Math.pow(i/Math.max(1,arr.length-1),.36);
   const x=rad*Math.cos(theta),y=rad*Math.sin(theta);
   const old=coords.get(d.uid)||[.82*(d.x||0),-.82*(d.y||0)];
   return {d,i,x,y,old,score}
  });
  const oldCenter=coords.get(u)||[0,0];
  const next=new Map(points.map(p=>[p.d.uid,[p.x,p.y]]));next.set(u,[0,0]);
  const gone=Array.from(coords).filter(([k])=>!next.has(k));coords=next;
  const start=performance.now();let hot=-1,size=0,zoom=1;
  const hover=el('dcHover');
  function setHot(n){
   hot=n;
   const d=points[n]?.d||row(u);
   const a=n<0?null:gravity.list[n];
   hover.innerHTML='<div>'+workBtn(d.uid)+'<small>'+(a?e(a.shared.map(name).slice(0,3).join(' · '))+'　'+(a.score*100).toFixed(1)+'점':'기준작')+'</small></div>'+(a?btn('center','중심으로 보기',d.uid):'');
   if(a)showPreview(hover,d);
   document.querySelectorAll('.dcRank').forEach((b,i)=>b.classList.toggle('active',i===n));paint()
  }
  function resize(){
   size=canvas.clientWidth;const scale=starRatio();canvas.width=canvas.height=Math.round(size*scale);
   c.setTransform(scale,0,0,scale,0,0);paint()
  }
  function paint(){
   cancelAnimationFrame(frame);
   if(!canvas.isConnected||!size)return;
   const time=reduce?1:Math.min(1,(performance.now()-start)/810),t=time*time*(3-2*time),m=size/2,R=(m-7)*zoom;
   c.clearRect(0,0,size,size);
   const small=mobileStars();
   const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,twopi);c.fill()};
   const cx=m+R*oldCenter[0]*(1-t),cy=m+R*oldCenter[1]*(1-t);
   if(t<1)for(const [k,[x,y]]of gone)dot(m+x*R,m+y*R,.85,'rgba(178,199,235,'+(.4*(1-t))+')');
   for(let j=points.length-1;j>=0;j--){
    const p=points[j],x=p.px=m+R*(p.old[0]*(1-t)+t*p.x),y=p.py=m+R*(p.old[1]*(1-t)+t*p.y);
    const active=hot===j,big=j<12||active;
    if(time<1&&!reduce&&j<900){
     const late=Math.max(0,time-.105),tail=late*late*(3-2*late);
     c.strokeStyle='rgba(191,210,242,'+(.28*Math.sin(time*Math.PI))+')';c.lineWidth=.55;
     c.beginPath();c.moveTo(m+R*(p.old[0]*(1-tail)+tail*p.x),m+R*(p.old[1]*(1-tail)+tail*p.y));c.lineTo(x,y);c.stroke();
    }
    if(big){dot(x,y,small?3.6:4.8,'#ffffff12');c.strokeStyle=active?'#ff8968':'#8b9bb664';c.lineWidth=active?1:.65;c.beginPath();c.moveTo(cx,cy);c.lineTo(x,y);c.stroke()}
    dot(x,y,active?3.7:big?2.3:points.length<600?1.35:.85,active?'#ff8968':big?'#fff':gravity.reason?tone(gravity.reason)+'a4':'#b3c5e58c')
   }
   dot(cx,cy,6,'#080a11');dot(cx,cy,3.8,'#ff795a');
   if(time<1)frame=requestAnimationFrame(paint)
  }
  function hit(ev){
   const b=canvas.getBoundingClientRect();let best=-1,dist=ev.pointerType==='touch'?15:9;
   for(const p of points){const dd=Math.hypot(ev.clientX-b.left-p.px,ev.clientY-b.top-p.py);if(dd<dist){best=p.i;dist=dd}}
   return best
  }
  canvas.onpointermove=ev=>{if(ev.pointerType==='mouse'){const i=hit(ev);if(i!==hot)setHot(i)}};
  canvas.onclick=ev=>{const i=hit(ev);if(i>=0){if(ev.pointerType==='touch'&&hot!==i)setHot(i);else showGravity(points[i].d.uid)}};
  document.querySelectorAll('.dcRank').forEach((b,i)=>{b.onpointerenter=b.onfocusin=()=>setHot(i)});
  redraw=resize;resize();setHot(-1)
 }
 function dispose(){cancelAnimationFrame(frame);redraw=null}
 function render(top=true){
  dispose();
  const other=el('other');
  if(top)scrollTo(0,0);
  const start='<div id="dc" class="dc-'+tab+'">'+badgeBar();
  if(tab==='library'){other.innerHTML=start+'<div id="referenceLibrary"></div></div>';Folio.library();sync();return}
  if(tab==='lineage'){
   renderFamily(start+'</div>');sync();return
  }
  other.innerHTML=start+({discover,saved:stored,taste,gravity:gravityPage,mix:()=>Four.combinations(ui)}[tab]())+'</div>';
  if(tab==='mix')Four.bind(ui);
  if(tab==='gravity')chart();
  if(tab==='taste')Four.wireProfile(entrySet(true),ui);
  if(el('sheetCat'))el('sheetCat').onchange=e=>{sheetCat=e.target.value;turn=0;sheetNext();render(false);el('sheetCat').focus({preventScroll:true})};
  if(el('dcQuestion'))el('dcQuestion').oninput=ev=>draft=ev.target.value;
  if(el('dcGroup'))el('dcGroup').onchange=ev=>{group=ev.target.value;draft=focusTag='';display=30;pair=[];picks=[];render(false)};
  if(el('dcFilter'))el('dcFilter').onchange=ev=>{filter=ev.target.value;display=30;render(false)};
  if(el('dcRoute'))el('dcRoute').onchange=ev=>{gravity.path=ev.target.value;gravity.reason='';render(false);el('dcRoute').focus({preventScroll:true})};
  if(el('dcLens'))el('dcLens').onchange=ev=>{gravity.reason=ev.target.value;render(false);el('dcLens').focus({preventScroll:true})};
  photos();sync()
 }

 function updateStorage(){save();if(tab==='saved')render(false)}
 function togglePick(x){
  picks=picks.includes(x)?picks.filter(k=>k!==x):[...picks,x];
  const b=document.querySelector('.dcChoose[data-arg="'+x+'"]'),yes=picks.includes(x);
  b.closest('article').classList.toggle('chosen',yes);b.setAttribute('aria-pressed',yes);b.querySelector('.dcSelect').textContent=yes?'선택 취소':'관심 있어요';
  document.querySelector('[data-dc="next"]').textContent=picks.length?'선택한 '+picks.length+'작품 저장':'선택한 작품 저장'
 }
 function advance(skip){
  if(!skip&&!picks.length){notify('관심 있는 작품을 선택하거나 건너뛰세요.');return}
  const chosen=skip?[]:picks;
  for(const u of chosen)db.items[u]={group:group||db.groups[0],tags:[],note:'',...db.items[u],kind:'like',likedAt:likedAt(u,'like')};
  db.seen=uniq([...db.seen,...pair]);db.round++;picks=[];pair=findPair();
  save(chosen.length?'관심 작품에 저장했어요. 저장한 작품에서 이유를 고를 수 있어요.':'다음 두 작품을 불러왔어요.');render();

 }
 function handle(cmd,x,button){
  switch(cmd){
   case 'contrast':case 'imagePick':case 'acceptSheet':case 'fresh':case 'clearSheet':sheetAction(cmd,x);break;
   case 'edit':bookmark(x,button);break;
   case 'customize':
   case 'undoQuick':{
    if(!recent||recent.u!==x||recent.item!==db.items[x]){dismiss();break}
    recent.button?.focus({preventScroll:true});
    if(cmd==='customize'){edit(x);break}
    delete db.items[x];save('저장을 취소했어요.',null,null,x);
    if(tab==='saved'&&el('drawer').hidden)render(false);
    break
   }
   case 'why':edit(x,'like');break;
   case 'cancel':el('dcEditor').close();break;
   case 'remove':{
    if(!db.items[x]||!confirm('「'+row(x).title+'」을 저장 목록에서 삭제할까요? 이 작품에 적은 메모도 함께 삭제됩니다.'))break;
    const editor=el('dcEditor'),index=[...document.querySelectorAll('.dcRemove')].findIndex(b=>b.dataset.arg===x);
    delete db.items[x];save('저장 목록에서 삭제했습니다.');
    if(editor.open)editor.close();
    else if(tab==='saved'){
     render(false);
     const buttons=document.querySelectorAll('.dcRemove');
     (buttons[index]||buttons[index-1]||el('dcFilter'))?.focus({preventScroll:true})
    }
    break
   }
   case 'mode':textMode=!textMode;pair=[];picks=[];render(false);break;
   case 'pick':togglePick(x);break;
   case 'skip':advance(true);break;
   case 'next':advance(false);break;
   case 'create':case 'rename':{
    const prev=group;const n=prompt('모음 이름을 입력하세요.',cmd==='rename'?group:'')?.trim();
    if(!n)return;
    if(n.length>42||db.groups.includes(n)){notify('중복되지 않은 42자 이내 이름을 입력하세요.');return}
    if(cmd==='rename'){db.groups[db.groups.indexOf(group)]=n;for(const a of Object.values(db.items))if(a.group===prev)a.group=n}
    else db.groups.push(n);
    group=n;filter='';focusTag=draft='';pair=[];picks=[];updateStorage();break
   }
   case 'drop':if(confirm('모음을 해제하고 작품을 기본 모음으로 옮길까요?')){
    db.groups=db.groups.filter(g=>g!==group);for(const a of Object.values(db.items))if(a.group===group)a.group='기본 모음';
    group='';updateStorage()
   }break;
   case 'more':display+=30;render(false);break;
   case 'tag':focusTag=x;draft='';render(false);break;
   case 'question':{
    const text=el('dcQuestion').value.trim();if(!text){notify('질문을 입력하세요.');return}
    const s=interests(entrySet(true)).find(a=>a.t===focusTag);const works=s.yes.concat(s.auto);
    if(!db.questions.some(q=>q.text===text&&q.works.join()===works.join()))db.questions.unshift({text,works});
    save('저장한 작품 아래에 질문과 근거를 보관했어요.');break
   }
   case 'copyQ':navigator.clipboard.writeText(el('dcQuestion').value).then(()=>notify('질문을 복사했어요.')).catch(()=>el('dcQuestion').select());break;
   case 'resetQ':draft='';render(false);break;
   case 'delQuestion':if(confirm('저장한 질문을 지울까요?')){db.questions.splice(+x,1);updateStorage()}break;
   case 'backup':{
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));link.download='diploma-atlas-collection.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);break
   }
   case 'restore':el('dcImport').click();break;
   case 'erase':if(confirm('저장 작품, 관심 이유, 질문, 열람과 비교 기록을 지울까요? 레퍼런스 보드와 내 설계 입력은 유지됩니다.')){
    db=empty();Folio.clearSeen();resetUI();updateStorage()
   }break;
   case 'gravity':openReference(row(x));break;
   case 'orbit':showGravity(x,tab==='taste'&&focusTag&&(tagged(row(x),focusTag)||db.items[x]?.tags.includes(focusTag))?focusTag:'');break;
   case 'center':showGravity(x,gravity.reason);break;
   case 'back':{
    if(trail.length){gravity=trail.pop();render();scrollTo(0,gravity.scroll);break}
    coords.clear();go(oldTab||'map');scrollTo(0,origin.y);
    if(origin.drawer)details(row(origin.u));break
   }
   case 'discover':case 'taste':case 'saved':go(cmd);break
  }
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-dc]');if(b&&loaded)handle(b.dataset.dc,b.dataset.arg,b)
 });
 return {init,pin,sync,workTools,render,dispose,open(u){const r=by[u]||library.find(r=>r.id===u);showGravity(r?.codes?uid(r):'9b08f1f8')},bookmark,hasSaved:u=>Object.hasOwn(db.items,u),mainUid:uid,savedIds:()=>Object.keys(db.items),exampleInterests:uids=>interests(uids.map(u=>[u,{tags:[]}]))}
})();
