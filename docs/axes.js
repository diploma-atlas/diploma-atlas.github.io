'use strict';
// The four-axis index is independent of the map's historical 15 themes.
const Four=(()=>{
 const {book,rows}=AxisData,keys=Object.keys(book),axes=['R','O','S','P'],
 names={R:'담론',O:'건축적 조작',S:'공간 조직',P:'프로그램'},
 lenses={
 blend:['네 축 종합','한 항목 이상을 공유하는 작품',[45,20,10,25]],
 program:['프로그램','프로그램이 겹치는 작품',[15,10,10,65]],
 ask:['같은 질문','담론이 겹치는 작품',[65,15,5,15]],
 act:['닮은 해법','건축적 조작이 겹치는 작품',[15,65,10,10]],
 room:['비슷한 공간','공간 조직이 겹치는 작품',[10,15,65,10]],
 diverge:['다른 해법','같은 담론에서 겹치는 조작이 없는 작품',[75,0,10,15]],
 bridge:['뜻밖의 연결','프로그램이 다르지만 조작이나 공간이 겹치는 작품',[10,45,45,0]]
 };
 const lens=k=>Object.hasOwn(lenses,k),tag=t=>book[t]||'',label=ls=>ls.map(tag).join(' · '),lists={},index=new Map(),axisTags=axes.map(k=>keys.filter(t=>t[0]===k));
 const counts=Object.fromEntries(keys.map(k=>[k,0]));
 const ids=Object.keys(rows);
 for(const u of ids){
  const tags=rows[u][0].map(i=>keys[i]);
  lists[u]=tags;
  for(const k of tags)counts[k]++
 }
 const tags=u=>lists[u]||[],has=(u,k)=>tags(u).includes(k),part=(u,k)=>tags(u).filter(t=>t[0]===k);
 const valid=(u,k)=>{
  const a=t=>part(u,t).length>0;
  return ({blend:tags(u).length>0,program:a('P'),ask:a('R'),act:a('O'),room:a('S'),diverge:a('R')&&a('O'),bridge:a('P')&&(a('O')||a('S'))})[k]
 };
 function prepare(){
  if(index.size)return;
  for(const u of ids){
   const raw=atob(rows[u][1]);
   index.set(u,{bits:axes.map(k=>part(u,k).reduce((b,t)=>b|(1<<Number(t.slice(1))),0)),vec:Uint8Array.from(raw,c=>c.charCodeAt(0))})
  }
 }
 function score(u,k){
  prepare();
  const basis=tags(u),results=[],ref=index.get(u),weights=lenses[k][2];
  if(ref&&valid(u,k))for(const [v,d] of index){
   if(v===u)continue;
   const b=d.bits,a=ref.bits,r=a[0]&b[0],o=a[1]&b[1],s=a[2]&b[2],p=a[3]&b[3];
   if(!(k==='blend'?(r||o||s||p):k==='program'?p:k==='ask'?r:k==='act'?o:k==='room'?s:k==='diverge'?r&&b[1]&&!o:b[3]&&!p&&(o||s)))continue;
   let sum=0,j=0;
   for(let i=0;i<4;i++){
    let dot=0,end=j+axisTags[i].length;
    for(;j<end;j++)dot+=ref.vec[j]*d.vec[j];
    if(a[i]&&b[i])sum+=weights[i]*Math.min(1,dot/65025)
   }
   results.push({d:by[v],tags:tags(v),shared:tags(v).filter(t=>basis.includes(t)),score:sum/100})
  }
  results.sort((a,b)=>b.score-a.score||b.shared.length-a.shared.length||a.d.uid.localeCompare(b.d.uid));
  return {basis,results,top:results.slice(0,12)}
 }
 function explain(k){
  return '<p>'+lenses[k][1]+'을 찾습니다. 설명문에 나타난 81개 항목을 추정해 네 축별 유사도를 합산합니다. 담론 · 조작 · 공간 · 프로그램 순으로 가중치는 '+lenses[k][2].join(' / ')+'%입니다. 드문 항목에 더 큰 비중을 두며 한쪽의 분류가 비어 있는 축은 0점입니다.</p><p>다른 해법과 뜻밖의 연결은 두 작품 모두 해당 축에 분류가 있을 때만 비교합니다. 점수는 이 기준 안의 상대적 유사도입니다. 도면이나 작품의 우열은 평가하지 않습니다.</p>'
 }
 function match(root,m,k){
  const {d,score,shared}=m;
  const common=k==='blend'?shared:shared.filter(t=>k==='bridge'?'OS'.includes(t[0]):t[0]===({act:'O',room:'S',program:'P'}[k]||'R'));
  const cell=(u,a)=>part(u,a).map(t=>shared.includes(t)?'<strong>'+tag(t)+'</strong>':tag(t)).join(' · ')||'근거 부족';
  return `<div class="peerSummary"><div class="peerWork"><button data-peergo="${d.uid}">${esc(d.title)}</button><span>${Math.round(score*100)}점</span></div><div class="peerMeta">${esc(S[d.source])} · ${d.year}　${esc(d.author)}</div></div>
  ${comparisonNotes(root,d,common)}
  <details class="matchEvidence"><summary>분류 근거 보기</summary><div class="peerProof axProof"><div><span>설명문 추정</span><span>기준작</span><span>비교작</span></div>${axes.map(a=>`<div><b>${names[a]}</b><span>${cell(root.uid,a)}</span><span>${cell(d.uid,a)}</span></div>`).join('')}</div></details>
  <button class="peerVisit" data-peergo="${d.uid}">이 작품을 기준으로 보기</button>　<button class="peerVisit" data-axcombo="${axes.map(a=>shared.find(t=>t[0]===a)).filter(Boolean).join(',')}">공통 항목 탐색</button>`
 }
 const pct=(x,n)=>n?(100*x/n).toFixed(1)+'%':'—',num=x=>x.toLocaleString('ko-KR');
 function rank(arr,k){
  const items=axisTags[axes.indexOf(k)].map(t=>[t,arr.reduce((n,u)=>n+Number(has(u,t)),0)]);
  return items.filter(([,n])=>n).sort(([t,n],[v,m])=>m-n||counts[t]-counts[v])
 }
 function pairs(arr,i=0,j=1){
  const m=new Map();
  for(const u of arr)for(const a of part(u,axes[i]))for(const b of part(u,axes[j])){
   const key=a+b;m.set(key,(m.get(key)||0)+1)
  }
  return [...m].map(([k,n])=>[k.slice(0,3),k.slice(3),n]).sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0])||a[1].localeCompare(b[1]))
 }
 const scope=(arr,sel)=>arr.filter(u=>sel.every(t=>!t||has(u,t)));
 const action=(sel,title)=>`<button type="button" data-axcombo="${sel.join(',')}">${title}</button>`;
 const diff=(x,y)=>((x-y)*100>0?'+':'')+((x-y)*100).toFixed(1)+'%p';
 const questions=[
 '장기 거주자의 주거비 부담을 어떻게 줄일 수 있을까요?', '가족 구성이 달라져도 이웃과 일상을 나눌 수 있을까요?', '혼자 있고 싶은 사람도 부담 없이 이웃과 마주칠 수 있을까요?', '지금 진입하기 어려운 사람에게 어떤 문턱을 낮출 수 있을까요?', '주민이 공간을 직접 고치고 운영할 여지를 어디에 남길까요?', '돌보는 사람과 돌봄을 받는 사람이 함께 쉴 수 있을까요?', '끊어진 두 동네 사이에 누구나 매일 쓰는 길을 낼 수 있을까요?', '방문객이 떠난 뒤에도 동네에 일상이 남을 수 있을까요?', '밀도를 높이면서 누구나 쓰던 빈터를 지킬 수 있을까요?', '오래된 일터와 새 일터가 서로의 손님을 나눌 수 있을까요?', '생산자와 먹는 사람이 일상적으로 만나는 장소를 만들 수 있을까요?', '사라지는 장소의 기억을 다음 세대가 일상에서 읽을 수 있을까요?', '수업이나 행사가 끝난 시간에도 배움이 이어질 수 있을까요?', '재난이 닥쳤을 때 일상의 공간이 어떻게 피난처가 될 수 있을까요?', '실내 쾌적함을 지키며 계절별 에너지 사용을 줄일 수 있을까요?', '사람의 동선과 다른 종의 서식 경계가 어떻게 만날 수 있을까요?', '다음 공사에서 버려질 재료를 지금 줄일 수 있을까요?', '시각에 의존하지 않고 공간의 변화를 느끼게 할 수 있을까요?', '기술에 접근하기 어려운 사람도 이 장소를 함께 쓸 수 있을까요?', '익숙한 건물의 사용 순서를 바꾸면 어떤 새 일상이 생길까요?', '애도하는 사람과 일상을 지나는 사람이 서로를 배려할 수 있을까요?'
 ];
 const moves=['쓰임을 잃은 장소에 새 용도를 더한다면','기존 골조를 남긴다면','기존 건물을 고쳐 쓴다면','부족한 공간만 덧붙인다면','건물의 일부를 덜어낸다면','기존 실내에 작은 공간을 삽입한다면','도시의 빈틈을 채운다면','가로지르는 길을 연다면','땅의 높낮이를 바꾼다면','건물을 지면에서 들어 올린다면','기존 공간에 큰 지붕을 씌운다면','빛과 바람의 흐름을 조절한다면','다른 생물이 살 자리를 만든다면','빗물이 머물도록 물길을 바꾼다면','해체한 재료로 다시 짓는다면','반복 단위를 조립해 짓는다면','쉽게 바꾸고 해체할 수 있게 짓는다면','시간에 따라 조금씩 늘려 간다면','건물의 덩어리를 나눈다면'];
 function prompt(sel){
  const [r,o,s,p]=sel,at=(k,a)=>k?a[Number(k.slice(1))-1]:'';
  const spaces=['중정을 중심으로','실내 중심 공간을 두고','여러 동을 모아','하나의 길을 따라','여러 거점을 잇는 동선으로','방에서 방으로 이어지도록','건물을 관통하는 동선을 두고','순환하는 길을 따라','하나의 열린 공간 안에','격자 단위를 반복해','큰 공간 안에 작은 집을 두고','경계에 완충 공간을 두고','층마다 쓰임을 달리해','층 사이를 비워','계단식 단면을 따라','아래층을 열어 두고','지하 공간을 활용해'];
  return (p?tag(p)+'에서 ':'')+(s?at(s,spaces)+' ':'')+(o?at(o,moves)+', ':s?'공간을 구성한다면, ':'')+(at(r,questions)||'누구의 어떤 일상이 달라질 수 있을까요?')
 }
 const picker=(a,v,items,title)=>`<label>${names[a]}<select data-axpick="${a}" aria-label="${names[a]}"><option value="">${title}</option>${items.map(([t,n])=>`<option value="${t}" ${v===t?'selected':''}>${tag(t)} · ${n}</option>`).join('')}</select></label>`;
 function timeline(entries){
  const groups=new Map();
  for(const [u,v] of entries)if(v.likedAt){
   const d=new Date(v.likedAt),m=d.getFullYear()+'.'+String(d.getMonth()+1).padStart(2,'0');
   if(!groups.has(m))groups.set(m,[]);groups.get(m).push(u)
  }
  const unknown=entries.filter(([,v])=>!v.likedAt).length;
  return '<details class="axHistory"><summary>관심을 표시한 달별 변화</summary><p>저장한 시점을 기준으로 각 축에서 가장 많이 등장한 항목을 표시해요. 동률이면 전체에서 더 드문 항목을 먼저 보여줘요. 날짜 미상 '+unknown+'작품은 제외했어요.</p>'+
   [...groups].sort(([a],[b])=>b.localeCompare(a)).map(([m,us])=>`<div><time>${m}　${us.length}작품</time>${axes.map(k=>{const [t,n]=rank(us,k)[0]||[];return '<span>'+(t?tag(t)+' '+pct(n,us.length):'근거 부족')+'</span>'}).join('')}</div>`).join('')+(groups.size<2?'<p>두 달 이상 기록이 쌓이면 월별 차이를 비교할 수 있어요.</p>':'')+'</details>'
 }
 function profile(entries,ui){
  const arr=entries.filter(([u])=>Object.hasOwn(rows,u)),us=arr.map(([u])=>u);
  if(!us.length||!us.some(u=>tags(u).length))return '<p>관심 작품에 네 축으로 분류할 설명이 부족해요.</p>';
  const data=axes.map(k=>rank(us,k)),n=us.length;
  const frequent=axes.flatMap((_,i)=>axes.slice(i+1).flatMap((_,j)=>pairs(us,i,i+j+1))).filter(p=>p[2]>1).sort((a,b)=>b[2]-a[2]).slice(0,4);
  return `<section class="ax axTaste"><p>관심 작품 중 설명문이 있는 ${n}작품과 전체 ${num(ids.length)}작품 비교 · 자동 분류${n<5?'　선택이 적어 아직 한 작품의 영향이 커요.':''}</p>
   <div class="axCols">${data.map((items,i)=>`<section><h3>${names[axes[i]]}</h3>${items.slice(0,3).map(([t,m])=>action([t],`<span>${tag(t)}<b>${m}/${n}</b></span><i style="--fill:${100*m/n}%;--ref:${100*counts[t]/ids.length}%"></i><small>전체 ${pct(counts[t],ids.length)}　${diff(m/n,counts[t]/ids.length)}</small>`)).join('')||'<small>근거 부족</small>'}</section>`).join('')}</div>
   <small>색 띠는 내 모음에서 차지하는 비율, 흰 눈금은 전체 비율이에요. 항목을 누르면 관련 작품을 볼 수 있어요.</small>
   ${frequent.length?'<h3>반복해서 고른 조합</h3><div class="axPairs">'+frequent.map(([a,b,m])=>action([a,b],tag(a)+' × '+tag(b)+'　'+m+'작품')).join('')+'</div>':''}
   ${timeline(arr)}
   <div class="axDraft"><h3>내 선택으로 만든 설계 질문</h3><p>각 축에서 자주 고른 단서를 조합한 가설이에요. 한 작품에 모두 등장하지 않아도 조합할 수 있어요.</p><div class="axControls">${data.map((items,i)=>picker(axes[i],items[0]?.[0],items,'생략')).join('')}</div><textarea maxlength="500" rows="3" aria-label="내 설계 질문"></textarea><div class="axActions"></div><div class="axEvidence"></div></div></section>`
 }
 let questionDraft;
 function wireProfile(entries,ui){
  const root=document.querySelector('.axDraft');if(!root)return;
  const input=root.querySelector('textarea'),us=entries.map(([u])=>u),identity=us.slice().sort().join();
  const choices=[...root.querySelectorAll('select')];
  if(questionDraft?.identity===identity)choices.forEach((s,i)=>s.value=questionDraft.sel[i]);
  let works=[];
  function update(){
   const sel=[...root.querySelectorAll('select')].map(s=>s.value),active=sel.filter(Boolean);
   const hits=u=>active.filter(t=>has(u,t)).length;
   works=us.filter(hits).sort((a,b)=>hits(b)-hits(a));
   input.value=questionDraft?.identity===identity&&questionDraft.sel.join()===sel.join()?questionDraft.text:prompt(sel);
   questionDraft={identity,sel,text:input.value};input.oninput=()=>questionDraft.text=input.value;
   const known=new Set(us);
   const related=ids.filter(u=>!known.has(u)&&hits(u)>0&&(!sel[0]||has(u,sel[0]))).map(u=>[u,hits(u)]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,4);
   root.querySelector('.axActions').innerHTML='<button class="dcSolid" data-axsave>질문 저장</button><button data-axcopy>복사</button>'+action(active,'조합 탐색 · '+num(scope(ids,active).length)+'작품');
   root.querySelector('.axEvidence').innerHTML=works.length?'<small>질문의 단서　'+works.slice(0,5).map(u=>ui.workBtn(u)+' ('+hits(u)+'/'+active.length+')').join('　')+'</small><h3>이어서 볼 작품</h3>'+ui.tiles(related.map(([u])=>u),u=>label(active.filter(t=>has(u,t)))):'질문에 사용할 단서를 하나 이상 골라 주세요.';
   ui.photos();ui.sync()
  }
  root.onchange=e=>{if(e.target.matches('select'))update()};
  root.onclick=e=>{
   if(e.target.hasAttribute('data-axsave'))ui.saveQuestion(input.value.trim(),works);
   if(e.target.hasAttribute('data-axcopy'))navigator.clipboard?.writeText(input.value).then(()=>ui.notify('질문을 복사했어요.')).catch(()=>input.select())
  };
  update()
 }
 let selected=['','','',''],school='',year='',order='many',limit=12,edge=0;
 const choose=items=>{selected=axes.map(a=>items.find(t=>book[t]&&t[0]===a)||'');limit=12};
 const pool=(sch,yr)=>ids.filter(u=>(!sch||by[u].school===sch)&&(!yr||String(by[u].year)===yr));
 const schools=new Map();
 function schoolList(){
  if(!schools.size)for(const u of ids){const v=by[u].school;if(v)schools.set(v,(schools.get(v)||0)+1)}
  return [...schools].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
 }
 function ranked(arr,i,mode){
  const total=pairs(arr,i,i+1);
  if(mode==='rare')return total.reverse();
  if(mode!=='rise')return total;
  const before=arr.filter(u=>[2021,2022].includes(+by[u].year)),after=arr.filter(u=>[2024,2025].includes(+by[u].year));
  if(!before.length||!after.length)return [];
  const hist=set=>new Map(pairs(set,i,i+1).map(([a,b,n])=>[a+b,n]));
  const old=hist(before),now=hist(after);
  return total.map(([a,b,n])=>{
   const x=old.get(a+b)||0,y=now.get(a+b)||0;
   return [a,b,n,y/after.length-x/before.length,x,y,before.length,after.length]
  }).filter(p=>p[3]>0&&p[5]>=3).sort((a,b)=>b[3]-a[3])
 }
 function stream(arr){
  const cols=axes.map((k,i)=>selected[i]?[[selected[i],arr.length]]:rank(arr,k).slice(0,5));
  const colors=['#ff966f','#ffc986','#9ad9e8','#bfadff'],edges=[];
  for(let i=0;i<3;i++){
   const hits=new Map(pairs(arr,i,i+1).map(([a,b,n])=>[a+b,n]));
   cols[i].forEach(([a],j)=>cols[i+1].forEach(([b],l)=>{
    const n=hits.get(a+b);if(!n)return;
    const y=j*50+25,z=l*50+25,x=i*300+192;
    edges.push({a,b,n,i,d:'M'+x+' '+y+' C'+(x+50)+' '+y+' '+(x+50)+' '+z+' '+(x+100)+' '+z})
   }))
  }
  const peak=Math.max(1,...edges.map(e=>e.n));
  const paths=edges.sort((a,b)=>a.n-b.n).map(({a,b,n,i,d})=>{
   const v=Math.sqrt(n/peak),active=selected.includes(a)||selected.includes(b);
   return `<g class="axTie${active?' chosen':''}" data-tie="${a},${b}" data-count="${n}" style="--strength:${.22+.55*v};--weight:${.45+1.05*v}px;--strand:url(#axLine${i})"><path class="axLight" d="${d}"/><path class="axThread" d="${d}" pathLength="1"/><path class="axHit" d="${d}"/></g>`
  }).join('');
  return `<div class="axScroll"><div class="axFlow"><svg viewBox="0 0 1084 250" preserveAspectRatio="none" aria-hidden="true" fill="none"><defs>${colors.slice(0,3).map((c,i)=>`<linearGradient id="axLine${i}" gradientUnits="userSpaceOnUse" x1="${192+i*300}" x2="${292+i*300}"><stop stop-color="${c}"/><stop offset="1" stop-color="${colors[i+1]}"/></linearGradient>`).join('')}</defs>${paths}</svg>${cols.map((col,i)=>`<section><b>${names[axes[i]]}</b>${col.map(([t,n])=>`<button data-axnode="${t}" aria-pressed="${selected[i]===t}"><span>${tag(t)}</span><small>${num(n)}</small></button>`).join('')||'<small>분류 없음</small>'}</section>`).join('')}</div></div><div class="axRelation" aria-live="polite">항목이나 선을 가리키면 같이 나온 작품 수를 볼 수 있습니다.</div>`
 }
 function wireFlow(el,refresh){
  const flow=el.querySelector('.axFlow');if(!flow)return;
  const out=el.querySelector('.axRelation'),hint=out.textContent;
  const nodes=[...flow.querySelectorAll('[data-axnode]')],ties=[...flow.querySelectorAll('[data-tie]')];
  function highlight(item){
   const t=item?.dataset.axnode,hit=item?.dataset.tie;
   const related=new Set(t?[t]:[]);let text=hint;
   flow.classList.toggle('hasFocus',!!item);
   for(const tie of ties){
    const pair=tie.dataset.tie.split(','),on=hit===tie.dataset.tie||pair.includes(t);
    tie.classList.toggle('lit',on);
    if(on){
     pair.forEach(k=>related.add(k));
     if(hit)text=pair.map(tag).join(' × ')+'　'+num(+tie.dataset.count)+'작품';
    }
   }
   for(const node of nodes){
    const k=node.dataset.axnode;
    node.classList.toggle('lit',related.has(k));
    const small=node.querySelector('small');
    if(!small.dataset.total)small.dataset.total=small.textContent;
    const link=t&&k!==t&&ties.find(g=>g.dataset.tie===t+','+k||g.dataset.tie===k+','+t);
    small.textContent=link?num(+link.dataset.count):small.dataset.total;
   }
   if(t)text=tag(t)+'　'+item.querySelector('small').dataset.total+'작품 · 연결된 열에는 두 항목이 같이 나온 작품 수를 표시합니다.';
   out.textContent=text
  }
  flow.onpointerover=e=>{if(e.pointerType!=='touch')highlight(e.target.closest('[data-axnode],[data-tie]'))};
  flow.onpointerleave=()=>highlight(null);
  flow.onfocusin=e=>highlight(e.target.closest('[data-axnode]'));
  flow.onfocusout=()=>highlight(null);
  flow.onclick=e=>{
   const g=e.target.closest('[data-tie]');if(!g)return;
   const pair=g.dataset.tie.split(',');
   for(const k of pair)selected[axes.indexOf(k[0])]=k;
   limit=12;order='many';refresh('[data-axnode="'+pair[0]+'"]')
  };
 }
 function combinations(ui){
  const base=pool(school,year),sel=selected.filter(Boolean),arr=scope(base,sel),world=pool('',year),total=scope(world,sel);
  const pairBase=scope(base,selected.map((t,i)=>i===edge||i===edge+1?'':t));
  const items=ranked(pairBase,edge,order).slice(0,6),n=arr.length;
  const cohort=new Map(),targets=new Set(total);
  for(const u of world){
   const key=by[u].school;if(!key)continue;
   if(!cohort.has(key))cohort.set(key,[0,0]);
   const v=cohort.get(key);v[0]+=Number(targets.has(u));v[1]++
  }
  const notable=sel.length?[...cohort].filter(([,v])=>v[1]>=20&&v[0]>=3).sort(([,a],[,b])=>b[0]/b[1]-a[0]/a[1]||b[0]-a[0]).slice(0,4):[];
  const alternatives=axes.map((k,i)=>new Map(rank(scope(base,selected.map((s,j)=>i===j?'':s)),k)));
  const opts=(pairs,v)=>pairs.map(([t,n])=>`<option value="${esc(t)}" ${v===t?'selected':''}>${esc(t)}${n?' · '+n:''}</option>`).join('');
  const sch=schoolList();
  return `<section class="ax axMix"><div class="axHead"><h3>네 축의 조합</h3><button data-axreset>조건 초기화</button></div>
  <p>같은 질문에 어떤 해법이 쓰였을까요? 담론 하나를 골라 나란히 놓인 조작을 비교해 보세요.</p>
  <div class="axControls">${axes.map((a,i)=>picker(a,selected[i],axisTags[i].map(t=>[t,alternatives[i].get(t)||0]).sort((a,b)=>b[1]-a[1]),'모든 항목')).join('')}</div>
  <div class="axHead"><div class="axContext"><label>학교<select data-axschool><option value="">모든 학교 · 미상 포함</option>${opts(sch,school)}</select></label>
   <label>연도<select data-axyear><option value="">전체 연도</option>${opts(['2021','2022','2023','2024','2025','2026'].map(t=>[t]),year)}</select></label></div>
   <div class="axTotal"><b>${num(n)}</b> / ${num(base.length)}작품　${pct(n,base.length)}${school?'<small>같은 기간 전체 학교 '+pct(total.length,world.length)+'</small>':''}</div></div>
  ${n?stream(arr):'<p>모든 조건을 함께 만족하는 작품이 없어요. 한 항목을 풀거나 다른 학교를 골라 보세요.</p>'}
  <p>각 열에서 자주 등장하는 다섯 항목을 보여 줍니다. 두 항목이 같이 나온 작품이 많을수록 선이 선명합니다. 선을 누르면 두 항목이 동시에 선택됩니다.</p>
  <div class="axHead"><h3>조합 비교</h3><select data-axedge aria-label="비교 축">${axes.slice(0,3).map((a,i)=>`<option value="${i}" ${edge===i?'selected':''}>${names[a]} × ${names[axes[i+1]]}</option>`).join('')}</select></div>
  <div class="axMode">${[['many','많이 나온'],['rare','드물게 나온'],['rise','비중이 늘어난']].map(([k,t])=>`<button data-axorder="${k}" aria-pressed="${order===k}">${t}</button>`).join('')}</div>
  <p>비교하는 두 축을 자유롭게 바꾸고 나머지 조건은 유지해요. 비교 대상 ${num(pairBase.length)}작품 · ${order==='rise'?'같은 조건의 작품 중 2021–22년과 2024–25년의 비율 차이예요. 연도 선택은 전체로 바뀌며 후기에 3작품 이상인 증가 사례만 보여 줍니다.':'두 항목이 함께 등장한 작품 수예요. 드물다는 사실만으로 독창성을 판단할 수는 없어요.'}</p>
  <div class="axRank">${items.map(([a,b,n,d,x,y,before,after])=>`<button data-axpair="${a},${b}"><span>${tag(a)} × ${tag(b)}</span><b>${d==null?num(n)+'작품':x+'/'+before+' · '+y+'/'+after+'　+'+(d*100).toFixed(1)+'%p'}</b></button>`).join('')||'<p>이 조건에서 비교할 조합이 없어요.</p>'}</div>
  ${notable.length?'<h3>이 조합의 비중이 높은 학교</h3><p>같은 기간 설명문 20작품 이상, 선택한 항목에 해당하는 3작품 이상인 학교 중 상위 4곳입니다. 학교를 누르면 해당 작품만 볼 수 있어요.</p><div class="axRank">'+notable.map(([key,[hits,den]])=>'<button data-axcampus="'+esc(key)+'"><span>'+esc(key)+'</span><b>'+hits+' / '+den+'　'+pct(hits,den)+'</b></button>').join('')+'</div>':''}
  <h3>조건에 맞는 작품　${num(n)}</h3>${ui.tiles(arr.slice(0,limit),u=>label(axes.map((a,i)=>selected[i]||part(u,a)[0]).filter(Boolean))||'분류 보류')}
  ${n>limit?'<button class="dcSolid" data-axmore>12작품 더 보기</button>':''}<p>설명 또는 도판을 판독한 고유 작품 기준 · 2026년은 부분 수집 · 자동 분류 결과입니다. 학교명은 원자료 표기별로 집계하므로 한 학교의 다른 표기가 나뉠 수 있어요.</p></section>`
 }
 function bind(ui){
  const el=document.querySelector('.axMix');if(!el)return;
  wireFlow(el,refresh);
  function refresh(q){
   const y=window.scrollY,x=el.querySelector('.axScroll')?.scrollLeft;
   el.outerHTML=combinations(ui);bind(ui);ui.photos();ui.sync();
   const sc=document.querySelector('.axScroll');if(sc&&x)sc.scrollLeft=x;
   scrollTo(0,y);if(q)document.querySelector('.axMix '+q)?.focus({preventScroll:true})
  }
  el.onchange=e=>{
   const d=e.target.dataset,v=e.target.value;let q;
   if(d.axpick){selected[axes.indexOf(d.axpick)]=v;q='[data-axpick="'+d.axpick+'"]'}
   else if('axschool'in d){school=v;q='[data-axschool]'}
   else if('axyear'in d){year=v;if(year&&order==='rise')order='many';q='[data-axyear]'}
   else if('axedge'in d){edge=+v;q='[data-axedge]'}
   else return;
   limit=12;refresh(q)
  };
  el.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;let q;
   if(d.axcampus){school=d.axcampus;limit=12;refresh();document.querySelector('.axMix .axTiles')?.scrollIntoView({block:'center'});return}
   if(d.axnode||d.axpair){
    for(const t of (d.axnode||d.axpair).split(',')){const i=axes.indexOf(t[0]);selected[i]=d.axnode&&selected[i]===t?'':t}
    if(d.axpair){order='many';limit=12;refresh();document.querySelector('.axMix')?.scrollIntoView({block:'start'});return}
    if(d.axnode)q='[data-axnode="'+d.axnode+'"]'
   }else if(d.axorder){order=d.axorder;if(order==='rise')year='';q='[data-axorder="'+order+'"]'}
   else if('axmore'in d){limit+=12;refresh();return}
   else if('axreset'in d){reset([]);q='[data-axreset]'}
   else return;
   limit=12;refresh(q)
  }
 }
 function reset(items){choose(items);school=year='';order='many';edge=0}
 return {clearDraft(){questionDraft=undefined},keys,axes,ids,tags,valid,score,lens,lenses,explain,match,tag,profile,wireProfile,combinations,bind,reset,rank,scope,pairs,ranked,prompt}
})();
