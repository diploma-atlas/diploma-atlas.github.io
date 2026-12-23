// Drawing search and comparison. Only pre-built catalogue assets are requested.
const DrawingDesk=(()=>{
 const modal=document.createElement('dialog');
 modal.id='lineDesk';modal.setAttribute('aria-labelledby','ldTitle');document.body.append(modal);
 const $=s=>modal.querySelector(s),labels=['전체','배치도','평면도','단면도'];
 const keys=['선의 분포','선 방향','가로·세로 밀도','반복 간격','비례와 여백'];
 const storage='da-drawing-desk-v1',imageURL=new Map(),idx={},packs={};
 let kind=0,regions=[],part=-1,filters={R:'auto',O:'',S:''};
 let basket=[],notes={},screen='find',type=2,view=0,query=null,queryUID='',source=null,crop=null,drag=null,
     turn=0,own=0,sort='all',persist=true;
 function read(){
  try{
   const a=JSON.parse(localStorage.getItem(storage)||'{}');
   if(Array.isArray(a.works))basket=Array.from(new Set(a.works.filter(x=>typeof x==='string'&&/^[0-9a-f]{8}$/i.test(x)&&by[x]?.main))).slice(0,4);
   for(const u of basket)if(typeof a.notes?.[u]==='string')notes[u]=a.notes[u].slice(0,700);
  }catch{persist=false}
 }
 function save(){
  try{localStorage.setItem(storage,JSON.stringify({works:basket,notes}));persist=true}catch{persist=false}
  sync()
 }
 const uid=r=>Discover.mainUid(r)||r.uid;
 function options(t,any=false){return labels.map((s,i)=>i||any?choose(i,i?s:'세 도면 함께',t):'').join('')}
 function btn(cmd,title,extra='',cl=''){return '<button type="button" data-ld="'+cmd+'" class="'+cl+'" '+extra+'>'+title+'</button>'}
 const toolbar=()=>'<div class="ldTools">'+btn('find','도면으로 찾기')+btn('board','비교 보드 <span data-ld-count>'+basket.length+'</span>')+'</div>';
 function sync(){
  document.querySelectorAll('[data-ld-count]').forEach(e=>e.textContent=basket.length);
  document.querySelectorAll('button[data-ld="pick"]').forEach(b=>{
   const on=basket.includes(b.dataset.uid);
   b.setAttribute('aria-pressed',on);b.textContent=on?'보드에서 빼기':basket.length>=4?'보드 가득 참':'보드에 담기';
   b.disabled=!on&&basket.length>=4
  });
  if(!persist&&$('#ldMsg'))$('#ldMsg').textContent='기기 저장이 차단되어 현재 화면에서만 유지됩니다.'
 }
 const pick=u=>btn('pick',basket.includes(u)?'보드에서 빼기':'보드에 담기','data-uid="'+u+'" aria-pressed="'+basket.includes(u)+'"');
 function work(r){
  const u=uid(r),host=document.querySelector('#detail .dcWork');
  if(!host||!by[u]?.main)return;
  host.insertAdjacentHTML('beforeend',pick(u)+btn('board','비교 보드 <span data-ld-count></span>')+btn('seed','이 작품 도면으로 찾기','data-uid="'+u+'"'));sync()
 }
 async function binary(name){
  const res=await fetch('./'+name+'.bin');if(!res.ok)throw Error(name);return res.arrayBuffer()
 }
 function index(t){
  return idx[t]??=binary('geometry'+t).then(b=>{
   const h=new DataView(b),n=h.getUint32(4,true),m=h.getUint32(8,true);
   if(h.getUint32(0)!==0x44414c33||m!==AtlasLines.dim||b.byteLength!==12+8*m+n*(16+m))throw Error('index');
   const items=[],map=new Map();
   for(let i=0;i<n;i++){
    const p=12+8*m+i*(16+m),u=h.getUint32(p,true).toString(16).padStart(8,'0');
    const x={u,t,id:h.getUint32(p+4,true),start:h.getUint32(p+8,true),len:h.getUint32(p+12,true),vec:new Int8Array(b,p+16,m)};
    if(by[u]){items.push(x);map.set(u,x)}
   }
   return binary('spatial'+t).then(z=>AtlasFusion.attach({items,map,mean:new Float32Array(b,12,m),inv:new Float32Array(b,12+m*4,m)},z))
  }).then(async pack=>{
    const extra=await binary('fragments'+t).catch(()=>null);
    if(!extra){pack.basic=true;return pack}
    return AtlasFragments.attach(pack,extra,t,u=>by[u]?.main)
   }).catch(e=>{delete idx[t];throw e})
 }
 async function photo(x){
  const epoch=turn;
  if(x.region&&!imageURL.has(x.id))imageURL.set(x.id,URL.createObjectURL(new Blob([x.preview],{type:'image/webp'})));
  if(!imageURL.has(x.id)){
   const b=await(packs[x.t]??=binary('sheets'+x.t).catch(e=>{delete packs[x.t];throw e}));
   if(turn!==epoch||b.byteLength<x.start+x.len)throw Error('preview');
   if(!imageURL.has(x.id))imageURL.set(x.id,URL.createObjectURL(new Blob([b.slice(x.start,x.start+x.len)],{type:'image/webp'})))
  }
  return imageURL.get(x.id)
 }
 function clean(){
  for(const url of imageURL.values())URL.revokeObjectURL(url);
  imageURL.clear()
 }
 const sheet=x=>'<button data-ld="zoom" data-t="'+x.t+'" data-uid="'+x.u+'" class="ldPaper" '+(x.box?'data-box="'+x.box.join(',')+'" ':'')+'aria-label="'+esc(by[x.u].title)+' '+labels[x.t]+' 확대"><span>도면 불러오는 중</span></button>';
 async function hydrate(){
  const seq=turn;
  await Promise.all([...modal.querySelectorAll('.ldPaper')].map(async el=>{
   try{
    const x=(await index(+el.dataset.t)).map.get(el.dataset.uid),url=await photo(x);
    if(seq!==turn||!el.isConnected)return;
    const img=new Image();img.alt=labels[x.t];img.src=url;el.replaceChildren(img);
    if(el.dataset.box){
     const wrap=document.createElement('div');wrap.className='ldBound';
     el.replaceChildren(wrap);wrap.append(img);frame(wrap,el.dataset.box.split(',').map(Number))
    }
   }catch{el.textContent='미리보기 없음 · 원문 보기'}
  }))
 }
 const label=u=>esc(S[by[u].source])+' · '+by[u].year;
 const title=u=>btn('detail',esc(by[u].title),'data-uid="'+u+'"','ldName')+'<small>'+label(u)+'</small>';
 function message(text){if($('#ldMsg'))$('#ldMsg').textContent=text}
 function reset(){
  own++;source=crop=drag=query=null;queryUID='';regions=[];part=-1
 }
 function open(page){
  ++turn;screen=page;clean();
  if(!modal.open)modal.showModal();
  modal.innerHTML='<div class="ldBar"><h2 id="ldTitle">'+(page==='find'?'도면으로 찾기':'비교 보드')+'</h2><div>'+btn(page==='find'?'board':'find',page==='find'?'비교 보드 <span data-ld-count></span>':'도면으로 찾기')+btn('close','닫기')+'</div></div><div id="ldMsg" role="status"></div><div class="ldSpace"></div>';
  modal.scrollTop=0;
  if(page==='find')find();else board();
  sync();$('[data-ld="close"]').focus({preventScroll:true})
 }
 function kindSelect(){
  const kinds=type===3?[6,7,8]:[1,2,3,4];
  if(!kinds.includes(kind))kind=0;
  return '<label>도면 유형<select id="ldKind">'+choose(0,'모든 유형',kind)+kinds.map(j=>choose(j,AtlasFragments.names[j]+' 후보',kind)).join('')+'</select></label>'
 }
 function lenses(){
  return '<div id="ldLenses"><div id="ldKindBox">'+kindSelect()+'</div>'+[['R','담론'],['S','공간 구성'],['O','설계 방법']].map(([a,n])=>
    '<label>'+n+'<select data-lens="'+a+'">'+(a==='R'?choose('auto','기준작의 담론',filters[a]):'')+choose('','선택 안 함',filters[a])+Four.keys.filter(k=>k[0]===a).map(k=>choose(k,Four.tag(k),filters[a])).join('')+'</select></label>'
   ).join('')+'</div>'
 }
 function find(){
  const box=$('.ldSpace');
  box.innerHTML='<div class="ldSearch"><section class="ldInput"><label>비교할 도면<select id="ldType">'+options(type)+'</select></label>'+
   '<input id="ldFile" type="file" hidden accept="image/png,image/jpeg,image/webp">'+
   '<div class="ldDrop">'+btn('file','<strong>도면 이미지 선택</strong><small>여기에 놓거나 붙여넣으세요<br>JPG · PNG · WebP　20 MB 이하</small>','','ldChoose')+
   '<canvas width="640" height="640" aria-label="도면에서 비교할 범위를 드래그하세요" hidden></canvas><div id="ldSeed"></div></div>'+
   '<div id="ldRegions" class="ldActions"></div><div class="ldActions" id="ldAdjust"></div><p id="ldHelp"></p>'+
   lenses()+'<p id="ldLensHelp"></p>'+
   '<p>이미지는 이 브라우저에서만 처리합니다. 검색 창을 닫거나 작품 상세를 열면 입력 이미지가 지워집니다.</p>'+
   '<details><summary>어떤 특징을 보나요?</summary><p>같은 종류의 도면에서 선의 방향과 간격, 둘러싸인 여백, 선의 연결과 분산을 함께 봅니다. 도판에 여백으로 나뉜 구역이 보이면 전체와 구역을 각각 비교합니다. 구역에 글이나 사진이 섞일 수 있습니다. 담론과 공간 구성, 설계 방법은 작품 설명의 분류를 참고합니다. 도면 유형은 이미지에서 추정한 후보입니다. 분동형은 떨어진 여러 동, 집합형은 반복 단위가 이어진 모습에 주목합니다. 실제 동선과 구조는 원문에서 확인하세요.</p></details></section>'+
   '<section><div class="ldLine"><h3 id="ldHeading"></h3><select id="ldSort" aria-label="비교할 특징">'+choose('all','선과 공간',sort)+choose('space','공간 특징 강조',sort)+choose('lines','기존 선 비교',sort)+keys.map((k,i)=>choose(i,k,sort)).join('')+'</select></div><div id="ldResults"></div></section></div>';
  $('#ldType').onchange=e=>{type=+e.target.value;if(!source)part=-1;kind=0;$('#ldKindBox').innerHTML=kindSelect();update()};
  for(const el of modal.querySelectorAll('[data-lens]'))el.onchange=()=>{filters[el.dataset.lens]=el.value;update()};
  $('#ldRegions').onclick=e=>{
   const b=e.target.closest('[data-part]');if(!b)return;
   part=Number(b.dataset.part);
   if(source)crop=part<0?null:regions[part];
   update()
  };
  $('#ldKindBox').onchange=e=>{kind=+e.target.value;update()};
  $('#ldSort').onchange=e=>{sort=e.target.value;update()};
  $('#ldFile').onchange=e=>load(e.target.files[0]);
  const zone=$('.ldDrop');
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag')};
  zone.ondragleave=()=>zone.classList.remove('drag');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');load(e.dataTransfer.files[0])};
  const c=$('canvas'),point=e=>{
   const b=c.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(640,(e.clientX-b.left)*640/b.width))),Math.round(Math.max(0,Math.min(640,(e.clientY-b.top)*640/b.height)))]
  };
  c.onpointerdown=e=>{if(!source||!e.isPrimary)return;c.setPointerCapture(e.pointerId);drag=point(e)};
  c.onpointermove=e=>{if(drag)paint(point(e))};
  c.onpointercancel=()=>{drag=null;paint()};
  c.onpointerup=e=>{
   if(!drag)return;
   const [a,b]=drag,[x,y]=point(e);drag=null;
   if(Math.min(Math.abs(x-a),Math.abs(y-b))>=25){part=-2;crop=[Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b)]}
   update()
  };
  update()
 }
 function paint(to){
  const g=$('canvas').getContext('2d');g.drawImage(source,0,0,640,640);
  let region=crop;
  if(to&&drag)region=[Math.min(drag[0],to[0]),Math.min(drag[1],to[1]),Math.abs(to[0]-drag[0]),Math.abs(to[1]-drag[1])];
  if(!region)return;
  const [x,y,w,h]=region;
  g.fillStyle='#03070bb0';g.beginPath();g.rect(0,0,640,640);g.rect(x,y,w,h);g.fill('evenodd');
  g.strokeStyle='#f75829';g.lineWidth=3;g.strokeRect(x,y,w,h)
 }
 async function load(file){
  if(!file)return;
  if(source&&drag)drag=null;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024){message('20 MB 이하의 JPG, PNG, WebP 파일을 선택하세요.');return}
  const seq=++own;message('도면을 읽고 있습니다.');
  try{
   const img=new Image(),url=URL.createObjectURL(file);
   try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
   if(seq!==own||!modal.open||screen!=='find')return;
   if(Math.min(img.naturalWidth,img.naturalHeight)<64)throw Error();
   const c=document.createElement('canvas');c.width=c.height=1600;
   const g=c.getContext('2d'),s=1600/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;
   g.fillStyle='white';g.fillRect(0,0,1600,1600);g.imageSmoothingQuality='high';g.drawImage(img,(1600-w)/2,(1600-h)/2,w,h);
   source=c;crop=drag=null;queryUID='';detect();update()
  }catch{if(seq===own)message('이미지를 읽을 수 없습니다. 가로·세로가 64픽셀 이상인 다른 이미지를 선택하세요.')}
 }
 function grayscale(){
  const c=document.createElement('canvas');c.width=c.height=160;
  const g=c.getContext('2d'),[x,y,w,h]=crop||[0,0,640,640],s=160/Math.max(w,h);
  g.fillStyle='white';g.fillRect(0,0,160,160);g.imageSmoothingQuality='high';
  g.drawImage(source,x*2.5,y*2.5,w*2.5,h*2.5,(160-w*s)/2,(160-h*s)/2,w*s,h*s);
  const a=g.getImageData(0,0,160,160).data,gray=new Uint8ClampedArray(160*160);
  for(let i=0;i<gray.length;i++)gray[i]=a[4*i]*.299+a[4*i+1]*.587+a[4*i+2]*.114;
  return gray
 }
 function detect(){
  part=-1;
  regions=PlateSplit.regions(grayscale(),160,160).map(({x,y,w,h})=>[x*4,y*4,w*4,h*4])
 }
 function partButtons(boxes){
  const root=$('#ldRegions');
  root.hidden=!boxes.length;
  root.innerHTML=boxes.length?['전체 도판',...boxes.map((_,i)=>'구역 '+(i+1))].map((n,i)=>'<button data-part="'+(i-1)+'" aria-pressed="'+(part===i-1)+'">'+n+'</button>').join(''):''
 }
 function frame(el,box){
  if(!box)return;
  const [x,y,w,h]=box;
  el.insertAdjacentHTML('beforeend','<span class="ldFrame" aria-hidden="true" style="left:'+x/1.6+'%;top:'+y/1.6+'%;width:'+w/1.6+'%;height:'+h/1.6+'%"></span>')

 }
 async function update(){
  const seq=++turn,results=$('#ldResults'),heading=$('#ldHeading');
  message('');$('#ldFile').value='';
  const q=queryUID;
  if(persist)message('');
  $('.ldChoose').hidden=!!(source||q);
  $('canvas').hidden=!source;
  $('#ldSeed').innerHTML='';
  $('#ldAdjust').innerHTML=(source||q?btn('file','다른 이미지')+btn('clear','비우기'):'')+(source?btn('rotate','90° 회전')+btn('reset','범위 초기화'):'');
  $('#ldHelp').textContent=source?(regions.length?'비교할 범위를 드래그하거나 나뉜 구역을 선택하세요.':'필요한 부분을 드래그하면 선택한 범위로 다시 검색합니다.'):q?'도면을 눌러 원문을 확인하세요. 구역은 도판의 여백을 기준으로 나눴습니다.':'선이 뚜렷한 도면 한 장이 좋습니다. 치수, 범례, 제목은 잘라내세요.';
  if(source)paint();
  partButtons(source?regions:[]);
  $('#ldRegions').hidden=!source||!regions.length;
  const auto=filters.R==='auto',rTags=Four.tags(q).filter(k=>k[0]==='R');
  const wishes=[...(auto?rTags:[filters.R]),filters.S,filters.O].filter(Boolean);
  const first=$('[data-lens="R"]').options[0];
  first.textContent=q&&rTags.length?'기준작의 담론':'선택 안 함';
  first.hidden=!q||!rTags.length;
  $('[data-lens="R"]').value=first.hidden&&auto?'':filters.R;
  $('#ldLensHelp').textContent=(kind?'도면에서 추정한 유형으로 범위를 좁혔습니다. ':'')+(wishes.length?(q||source?'도면이 비슷하면 다음 조건에 맞는 작품을 먼저 보여드립니다. ':'조건에 맞는 도면을 먼저 보여드립니다. ')+wishes.map(Four.tag).join(' · '):'담론을 선택하면 도면과 설계 의도를 같이 비교합니다.');
  heading.textContent='도면 색인을 읽고 있습니다';results.innerHTML='';
  try{
   const pack=await index(type);if(turn!==seq)return;
   if(pack.basic){
    message('추가 도판을 읽지 못해 기존 도면만 보여드립니다. 온라인에서 다시 열어 주세요.');
    kind=0;$('#ldKind').value=0;$('#ldKind').disabled=true
   }else $('#ldKind').disabled=false;
   const ref=pack.map.get(q);
   if(q){
    if(!ref?.parts[part])part=-1;
    partButtons(ref?.parts||[]);
    $('#ldSeed').innerHTML=(ref?sheet({...ref,box:ref.parts[part]?.box}):'')+title(q);
    if(!ref){heading.textContent='이 작품에 비교할 '+labels[type]+'가 없습니다';results.textContent='다른 도면 종류를 선택하거나 이미지를 직접 넣어 보세요.';return}
   }
   const gray=source?grayscale():null,raw=gray?AtlasLines.extract(gray):null;
   if(source&&!raw){heading.textContent='선이 충분히 보이지 않습니다';results.textContent='범위를 바꾸거나 더 선명한 도면을 선택하세요.';return}
   query=ref?(ref.parts[part]||ref):raw?{vec:AtlasLines.encode(raw,pack.mean,pack.inv),shape:AtlasFusion.describe(gray,type)}:null;
   let list=pack.items.filter(x=>x.u!==q&&(!kind||x.kind===kind));
   const total=list.length;
   if(!total){heading.textContent='조건에 맞는 후보가 없습니다';results.textContent='다른 도면 유형을 선택해 주세요.';hydrate();return}
   if(query||wishes.length){
    list=list.map(x=>{
     const tags=Four.tags(x.u),matches=wishes.filter(k=>tags.includes(k));
     const {score,hit}=query?AtlasFusion.score(query,x,type,sort):{score:1,hit:x};
     return {u:x.u,t:x.t,kind:x.kind,region:x.region,box:hit.box,hit,matches,score:AtlasFusion.combine(score,matches.length,wishes.length)}
    }).sort((a,b)=>a.score-b.score).slice(0,12);
    heading.textContent=labels[type]+' '+fmt(total)+'작품 중 '+(query?'가까운 순서':'조건 일치순')
   }else{
    heading.textContent=labels[type]+' 예시 · '+fmt(total)+'작품';
    const pool=list.filter(x=>!basket.includes(x.u));
    const sources=new Set(),selected=[];
    for(let i=0;i<pool.length&&selected.length<6;i++){
     const x=pool[(17+i*113)%pool.length],s=by[x.u].source;
     if(!sources.has(s)){sources.add(s);selected.push(x)}
    }
    list=selected.length?selected:pool.slice(0,6)
   }
   results.innerHTML=list.map((x,i)=>{
    let similar='';
    if(query){
     const diff=[],sd=[];
     AtlasLines.distance(query.vec,x.hit.vec,type,diff);
     const closest=(names,arr)=>names[arr.indexOf(Math.min(...arr))];
     similar=closest(keys,diff);
     if(sort!=='lines'&&sort.length!==1&&query.shape.some(Boolean)&&x.hit.shape.some(Boolean)){
      SpaceShape.distance(query.shape,x.hit.shape,sd);
      similar+=' · '+closest(SpaceShape.names,sd)
     }
    }
    const note=(x.kind?'<p class="ldKind">'+AtlasFragments.names[x.kind]+' 후보</p>':'')+(x.region?'<small>복합 도판에서 추출</small> ':'')+(x.box?'<small class="ldTint">일부 구역 비교</small> ':'')+(wishes.length?'<p class="ldMatch">'+(x.matches.length?'일치　'+x.matches.map(Four.tag).join(' · '):'선택 조건 일치 없음')+'</p>':'');
    return '<article>'+sheet(x)+title(x.u)+note+(similar?'<p>가까운 특징　'+similar+'</p>':'')+'<div class="ldActions">'+pick(x.u)+btn('seed','기준으로','data-uid="'+x.u+'"')+'</div></article>'
   }).join('');
   sync();hydrate()
  }catch(e){if(seq===turn){heading.textContent='도면 색인을 불러오지 못했습니다';results.innerHTML=btn('retry','다시 시도')}}
 }
 function add(u){
  if(!by[u]?.main)return;
  if(basket.includes(u)){
   if(notes[u]&&!confirm('비교 보드에서 빼면 이 보드에 적은 메모도 지워집니다. 계속할까요?'))return;
   basket=basket.filter(x=>x!==u);delete notes[u]
  }else if(basket.length<4)basket.push(u);
  save();if(modal.open&&screen==='board')board()
 }
 function board(){
  const seq=++turn,box=$('.ldSpace');
  const works=basket.map(u=>by[u]);message('');
  box.innerHTML='<div class="ldPrintCaption">Diploma Atlas　/　졸업설계 담론 지도　·　도면별 축척이 다릅니다. 작품명 아래의 링크에서 원문을 확인하세요.</div><div class="ldBoardBar"><div><label>도면 선택<select id="ldView">'+options(view,true)+'</select></label>'+
    btn('print','인쇄 · PDF 저장','disabled')+'</div><span>최대 4작품 · 비교 메모와 선택은 이 브라우저에 저장됩니다.</span></div>'+
    '<div class="ldLookup"><input id="ldQ" type="search" placeholder="작품명이나 설계자로 추가" aria-label="보드에 추가할 작품 검색" maxlength="150">'+btn('saved','저장한 작품에서 추가')+'</div><div id="ldMatches"></div>'+
    '<p class="ldScrollHint">옆으로 밀어 다른 작품도 비교하세요.</p><div id="ldScroll"><div id="ldGrid" style="--cols:'+Math.max(2,basket.length)+'"></div></div>'+
    '<p class="ldFine">도면마다 축척이 다릅니다. 원문에서 치수와 방향을 확인하세요. 자동 분류된 도면이 없으면 빈칸으로 표시합니다.</p>';
  $('#ldView').onchange=e=>{view=+e.target.value;board()};
  $('#ldQ').oninput=()=>match(false);
  const grid=$('#ldGrid');
  if(!works.length){
   $('.ldScrollHint').hidden=true;
   grid.innerHTML='<p class="ldEmpty">나란히 볼 작품을 추가하세요. 도면 검색 결과와 작품 상세에서도 보드에 담을 수 있습니다.</p>';
   sync();return
  }
  const row=(s,fn,cl='')=>'<div class="ldRow '+cl+'"><h3>'+s+'</h3>'+works.map((x,i)=>'<div>'+fn(x,i)+'</div>').join('')+'</div>';
  let str=row('작품',(x,i)=>title(x.uid)+'<a class="ldCitation" href="./?view=work&amp;id='+x.uid+'">'+esc([x.author,x.id].filter(Boolean).join(' · '))+'</a>'+'<div class="ldActions">'+(i?btn('left','앞으로','data-uid="'+x.uid+'"'):'')+btn('pick','빼기','data-uid="'+x.uid+'"')+'</div>','ldColumns');
  const types=view?[view]:[1,2,3];
  for(const t of types)str+=row(labels[t],r=>'<div data-cell="'+t+'-'+r.uid+'">불러오는 중</div>','ldDrawings');
  const common=works.length>1?Four.tags(works[0].uid).filter(k=>works.every(x=>Four.tags(x.uid).includes(k))):[];
  for(const [name,prefix]of [['공간 구성','S'],['설계 방법','O'],['프로그램','P']]){
   str+=row(name,x=>Four.tags(x.uid).filter(k=>k[0]===prefix).map(k=>'<span class="'+(common.includes(k)?'ldCommon':'')+'">'+esc(Four.tag(k))+'</span>').join(' · ')||'—')
  }
  str+=row('메모',r=>'<textarea aria-label="'+esc(r.title)+' 비교 메모" data-memo="'+r.uid+'" maxlength="700" placeholder="참고할 점을 적어 두세요.">'+esc(notes[r.uid]||'')+'</textarea><div class="ldPrintNote">'+esc(notes[r.uid]||'')+'</div>');
  grid.innerHTML=str;
  $('.ldScrollHint').hidden=basket.length<3;
  for(const el of grid.querySelectorAll('textarea'))el.oninput=()=>{notes[el.dataset.memo]=el.value;el.nextElementSibling.textContent=el.value;save()};
  sync();
  if(common.some(x=>'SOP'.includes(x[0])))message('모든 작품이 공유하는 분류를 주황색으로 표시했습니다.');
  Promise.allSettled(types.map(async t=>{
   try{
    const pack=await index(t);if(seq!==turn)return;
    for(const r of works){
     const x=pack.map.get(r.uid);
     $('[data-cell="'+t+'-'+r.uid+'"]').innerHTML=x?sheet(x)+'<div class="ldSource" data-doc="'+x.id+'"></div>':'<span class="ldNo">자료 없음</span>'
    }
   }catch{
    if(turn===seq)for(const r of works)$('[data-cell="'+t+'-'+r.uid+'"]').innerHTML=btn('retry','다시 불러오기')
   }
  })).then(async()=>{
   if(seq!==turn)return;
   await hydrate();
   if(seq!==turn)return;
   await Promise.allSettled([...grid.querySelectorAll('img')].map(img=>img.decode()));
   if(seq!==turn)return;
   $('[data-ld="print"]').disabled=false;
   try{
    for(const el of grid.querySelectorAll('[data-doc^="region-"]'))el.innerHTML=origin(el.dataset.doc.split('-')[2]);
    const ev=(await getDrawingIndex()).evidence;
    if(seq===turn)for(const el of modal.querySelectorAll('[data-doc]:not([data-doc^=region-])'))el.innerHTML=drawingLink(ev[el.dataset.doc],'도면')
   }catch{if(seq===turn)message('기관 원문 링크를 불러오지 못했습니다.')}
  })
 }
 function match(saved){
  const term=$('#ldQ').value.trim().toLowerCase();
  const out=$('#ldMatches');
  if(!saved&&!term){out.replaceChildren();return}
  const rows=(saved?Discover.savedIds().map(u=>by[u]):all).filter(r=>r?.main&&!basket.includes(r.uid)&&(saved||[r.title,r.author,r.id].some(s=>s?.toLowerCase().includes(term))));
  out.innerHTML=rows.slice(0,saved?120:12).map(r=>'<div><span>'+esc(r.title)+'　<small>'+label(r.uid)+'</small></span>'+pick(r.uid)+'</div>').join('')||'<p>추가할 작품이 없습니다.</p>';
  sync()
 }
 function origin(u){
  return '<a href="'+esc(by[u].url)+'" rel="noopener noreferrer" target="_blank">작품 원문</a>'
 }
 async function enlarge(t,u){
  const seq=turn,x=(await index(t)).map.get(u);if(turn!==seq||!x)return;
  const z=document.createElement('dialog');z.className='ldZoom';z.setAttribute('aria-label',labels[t]+' 확대');
  z.innerHTML='<div class="ldBar"><h3>'+esc(by[u].title)+' · '+labels[t]+'</h3><button>닫기</button></div><div class="ldZoomBar"><label>확대 <input type="range" min="1" max="5" step=".1" value="1"></label><span>축소 도면</span><div></div></div><div class="ldViewport"></div>';
  document.body.append(z);z.showModal();z.onclose=()=>z.remove();
  z.onkeydown=e=>e.stopPropagation();z.querySelector('button').onclick=()=>z.close();
  const container=z.querySelector('.ldViewport'),slider=z.querySelector('input'),note=z.querySelector('.ldZoomBar span');
  slider.oninput=()=>container.style.setProperty('--zoom',slider.value);
  const img=new Image();img.alt=labels[t];
  try{img.src=await photo(x);container.append(img)}catch{note.textContent='미리보기를 가져올 수 없습니다'}
  try{
   if(x.region){z.querySelector('.ldZoomBar div').innerHTML=origin(u);note.textContent='복합 도판에서 자동 추출 · 원문에서 확인하세요';return}
   const ev=(await getDrawingIndex()).evidence[x.id];if(!z.open||!ev)return;
   z.querySelector('.ldZoomBar div').innerHTML=drawingLink(ev,'원문');
   if(ev[2]){note.textContent='축소 도면 · PDF에서 상세 확인';return}
   const full=new Image();full.referrerPolicy='no-referrer';full.alt=labels[t];full.src=ev[1];
   await full.decode();if(z.open){container.replaceChildren(full);note.textContent='기관 원본'}
  }catch{note.textContent='기관 원본을 불러올 수 없습니다'}
 }
 document.addEventListener('click',e=>{
  const el=e.target.closest('[data-ld]');if(!el)return;
  e.preventDefault();e.stopPropagation();
  const {ld:cmd,uid:u,t}=el.dataset;
  switch(cmd){
   case 'find':case 'board':open(cmd);break;
   case 'close':modal.close();break;
   case 'clear':reset();kind=0;filters={R:'auto',O:'',S:''};find();break;
   case 'file':$('#ldFile').click();break;
   case 'pick':add(u);break;
   case 'saved':$('#ldQ').value='';match(true);break;
   case 'left':{const i=basket.indexOf(u);if(i>0){basket.splice(i-1,0,...basket.splice(i,1));save();board()}break}
   case 'detail':modal.close();details(by[u]);break;
   case 'print':window.print();break;
   case 'zoom':enlarge(+t,u);break;
   case 'seed':{
    const fromWork=!modal.open;
    reset();queryUID=u;open('find');
    if(fromWork){
     const epoch=turn;
     (async()=>{
      for(const t of new Set([type,2,1,3])){
       const pack=await index(t);
       if(epoch!==turn)return;
       if(!pack.map.has(u))continue;
       if(t!==type){type=t;$('#ldType').value=t;kind=0;$('#ldKindBox').innerHTML=kindSelect();update()}
       return
      }
     })().catch(()=>{})
    }
    break
   }
   case 'reset':part=-1;crop=null;update();break;
   case 'rotate':{
    const c=document.createElement('canvas');c.width=c.height=source.width;
    const g=c.getContext('2d');g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(source,0,0);source=c;crop=null;detect();update();break
   }
   case 'retry':if(screen==='find')update();else board();break
  }
 },true);
 modal.onkeydown=e=>e.stopPropagation();
 modal.onpaste=e=>{if(screen==='find'&&e.clipboardData.files[0]){e.preventDefault();load(e.clipboardData.files[0])}};
 modal.onclose=()=>{if(modal.open)return;++turn;reset();clean();modal.replaceChildren()};
 let deep=true;
 function initial(){
  if(!deep)return;
  deep=false;
  const params=new URLSearchParams(location.search),page=params.get('desk');
  if(params.get('view')==='list'&&['find','board'].includes(page))open(page)
 }
 return {init:read,toolbar,work,sync,pick,initial}
})();
