// Interpret a query as a visible set of conditions, never as a verified description.
window.AtlasIntent=(()=>{
 'use strict';
 const groups=['대상지·기존 건축','공간 구성','설계 방법','프로그램','문제의식','재료·구조'];
 // Literal clues are limited to catalogue title and recorded evidence text.
 const clues={
  slope:['경사지','경사지|경사진 땅|비탈|경사 대지|경사진 대지|산비탈|언덕|산지형|hillside|slope|sloping site|hilltop|hanglage|versant|pendio'],
  shore:['수변','수변|워터프런트|워터프론트|해안|강변|하천변|물가에|바닷가|waterfront|coastal|riverside|riverbank|shoreline|lakefront|seafront|ufer|quai|lungomare'],
  urban:['도심','도심|도시 중심|inner city|downtown|city centre|city center|innenstadt|stadtzentrum|centre-ville'],
  closed:['폐교','폐교|폐쇄된 학교|abandoned school|former school|disused school|closed school|ehemalige schule'],
  store:['창고','창고|warehouse|warehouses|lagerhalle|entrepôt|magazzino'],
  roof:['지붕·옥상','지붕|옥상|루프탑|roof|roofs|rooftop|roofscape|dach|toiture|tetto'],
  span:['장스팬','장스팬|장경간|대경간|long span|long-span|wide span|wide-span|weitgespannt'],
  cant:['캔틸레버','캔틸레버|켄틸레버|cantilever|cantilevered|cantilevers|auskragung|porte-à-faux'],
  timber:['목재','목조|목재|목구조|목질|집성목|매스팀버|timber|wooden|wood|mass timber|glulam|clt|holz|holzbau|bois|legno'],
  mass:['매스팀버','매스팀버|집성목|교차집성판|mass timber|glulam|clt|brettsperrholz'],
  steel:['철골','철골|강구조|steel|steelwork|stahlbau|acciaio'],
  brick:['벽돌','벽돌|조적벽돌|brickwork|brick|bricks|ziegel|brique|mattoni'],
  concrete:['콘크리트','콘크리트|concrete|beton|béton|calcestruzzo']
 };
 const sub={
  G5:['유휴 산업시설 재생','산업시설|산업 건축|유휴 산업시설|폐공장|산업 부지|산업시설 재생|post-industrial'],
  B2:['제조·공장 언급','공장|factory'],H8:['산업유산','산업 유산|industrial heritage'],
  I1:['철도·역세권','기차역|역세권|철도|폐선|철길|railway'],I0:['보행·자전거','보행|산책로|자전거|보행로|보행길|pedestrian|promenade'],
  G7:['인프라 전용','인프라 전용'],G6:['기존 건물 재사용·개조','기존 건물|기존 건축|리유즈|재사용|건물 재활용|개조|재활용한 건물|adaptive reuse'],
  M2:['지지 구조·하중','하중|지지구조|구조 시스템'],M1:['모듈·조립·해체','조립식|해체식|프리패브|prefab'],M4:['물성·구축 표현','물성|구축 표현'],
  D1:['공동거주·코하우징','공동거주|코하우징|코리빙|셰어하우스|cohousing|co-living'],D4:['학생·청년 주거','학생주거|청년주택|청년주거|기숙사|dormitory'],
  C0:['고령·치매','고령자|노인|치매|고령화'],F0:['데이터센터','데이터 센터|data center|data centre']
 };
 const phrases={
  S01:'중정|안뜰|안마당|ㅁ자형|courtyard',S02:'실내 중심',S03:'분동|여러 동|여러 개의 동|여러 건물|여러 개의 건물|여러 개의 작은 건물|여러 개의 독립 건물|여러 개의 매스|다수의 건물|여러 건축물|여러 개의 건축물|군집|클러스터|분산 배치|독립 동|cluster',
  S04:'선형|가로형|내부 가로|linear',S05:'동선망|거점 연결|동선 연결|연결된 동선',S06:'연속실|시퀀스|sequence',S07:'관통 동선|관통하는|통과 동선|관통로',
  S08:'순환 동선|순환형|고리 동선|회유 동선|loop',S09:'개방 평면|대공간|무주 공간|오픈 플랜|open plan',S10:'격자|그리드|반복 단위|grid',
  S11:'내포형|집 속의 집|box in box',S12:'전이 공간|중간 영역|완충 공간',S13:'적층|층별 분화',S14:'아트리움|아트리엄|보이드|수직 보이드|층간 보이드|atrium|void',
  S15:'계단식|스킵 플로어|단차|split level',S16:'필로티|피로티|하부 개방|pilotis',S17:'지하화|지하 공간|지하에|지하 건축|매입형|underground',
  O01:'용도 전환|용도 변경|재가동|전용한|전환한|바꾼|바꾸는|탈바꿈|converted',O02:'구조 존치|골조|구조체|기존 구조|존치|남겨두|남겨 두|보존|보전|preservation',
  O03:'개보수|보강|리모델링|리노베이션|레노베이션|리노베이팅|수선|renovation|retrofit',O04:'증축|덧붙|extension',O05:'부분 철거|도려내|부분 해체',
  O06:'삽입|끼워 넣|끼워넣|insertion',O07:'틈새 개발|고밀|infill',O08:'횡단|통로 개설|연결 통로|보행교|연결한|연결하|이어주는|연결된|연결시',
  O09:'지형 조성|땅에 묻|땅속에 묻|매입한',O10:'들어 올리|띄운|떠 있는',O11:'덮기|감싸|덮은|감싼',O12:'채광|환기|통풍|일조|자연광|차양',
  O13:'식생|서식지|녹화',O14:'물길|저류|정화|빗물',O15:'회수재|재활용 자재|재료 재사용|부재 재사용',O16:'모듈|조립|modular',
  O17:'가변|해체 설계|분해 가능',O18:'단계별|단계적 확장|점진적 확장',O19:'매스 분절|분절|매스 변형|매스 분리',
  P01:'공동주택|공동주거|집합주거|집합주택|아파트|다세대|housing|apartment',P02:'단독주택|개인주택|단독 주거|전원주택|single family',
  P03:'임시주거|임시주택|임시 거처|피난처',P04:'호텔|숙박|호스텔|hotel',P05:'학교|교육 시설|교육시설|캠퍼스|배움터|유치원|school',
  P06:'연구소|연구기관|연구시설|실험실|연구원|연구센터',P07:'도서관|기록관|아카이브|library|archive',P08:'미술관|박물관|전시관|전시 공간|전시장|갤러리|museum|gallery',
  P09:'공연|극장|영화관|음악당|theater|theatre',P10:'병원|의료|재활센터|hospital',P11:'요양|복지|보육|돌봄 시설',P12:'주민센터|시민센터|주민 시설|커뮤니티센터|공동시설|마을회관|문화센터',
  P13:'교회|성당|사찰|종교|장례|신앙|예배당',P14:'목욕|체육|수영장|스포츠|여가',P15:'업무시설|오피스|사무실|사무공간|office',
  P16:'공방|작업실|예술가 스튜디오|창작|workshop',P17:'상업|시장|식당|카페|복합 쇼핑|market',P18:'제조|생산시설|물류|가공시설',
  P19:'농업|도시농장|축산|어업|농장|농림|farm',P20:'교통시설|환승|터미널|정류장',P21:'에너지 시설|정보 인프라|발전소',
  P22:'외부 공간|광장|공원|공공 공간|조경|park',P23:'지구 계획|마스터플랜|마스터 계획|도시 계획|masterplan',P24:'설치물|미디어아트|파빌리온',
  R01:'주거난|주거 안정|주거 문제',R02:'가구 변화|공동생활',R03:'공동체|커뮤니티|만남',R04:'포용|평등|무장애|배리어프리',R05:'참여|공동 운영',
  R06:'돌봄|심신 건강|치유',R07:'도시 연결|이동성',R08:'지역 쇠퇴|지역 재생|도시 재생|지방 소멸',R09:'토지 이용|도시 성장',R10:'지역 경제|생업',R11:'먹거리|생산자',
  R12:'기억|문화 정체성|지역 정체성',R13:'문화 향유|배움',R14:'기후 적응|재난|홍수|기후변화',R15:'탄소|에너지 전환',R16:'생태 복원|생태 회복|다종|비인간',
  R17:'자원 순환|자원 절약|순환 경제',R18:'감각|공간 경험',R19:'디지털|인공지능|로봇',R20:'건축 실험|설계 실험|건축 관습',R21:'죽음|애도|추모'
 };
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const clean=v=>v.normalize('NFKC').toLowerCase().replace(/([a-z])\s+(?=[a-z])/g,'$1_').replace(/\s+/g,'');
 const words=s=>s.split('|').filter(Boolean);
 function dictionary(api){
  const all={},aliases=[];
  function add(k,label,group,terms,type){
   if(!label)return;
   all[k]={label,group,type};
   for(const word of new Set([label,...words(terms)])){
    const text=clean(word);if(text.length>1)aliases.push([text,k])
   }
  }
  for(const [k,v] of Object.entries(phrases))add(k,api.tag(k),{S:1,O:2,P:3,R:4}[k[0]],v,'axis');
  for(const [k,[label,terms]] of Object.entries(sub))add(k,label,k[0]==='M'?5:'DCF'.includes(k[0])?3:0,terms,'sub');
  for(const [k,[label,terms]] of Object.entries(clues)){
   add(k,label,['slope','shore','urban','closed','store'].includes(k)?0:5,terms,'clue');
   all[k].pattern=new RegExp(words(terms).map(x=>/[a-z]/.test(x)?'\\b'+x+'\\b':x.replace(/ /g,'\\s*')).join('|'),'i')
  }
  aliases.sort((a,b)=>b[0].length-a[0].length);
  return {all,aliases}
 }
 function parse(raw,dict){
  let s=clean(raw.slice(0,220));
  const keys=[];
  const blocked=/제외|빼고|않[은는고]|없이|없는|또는|아닌|말고|혹은|거나|\bor\b/i.test(raw);
  for(const [term,k] of dict.aliases){
   let i=0;
   while((i=s.indexOf(term,i))>=0){
    const j=i+term.length;
    if(/[a-z]/.test(term)&&(/[a-z]/.test(s[i-1]||'')||/[a-z]/.test(s[j]||''))){i++;continue}
    if(!keys.includes(k))keys.push(k);
    s=s.slice(0,i)+' '.repeat(term.length)+s.slice(j);i=j
   }
  }
  return {keys,blocked}
 }
 function catalogue(api,dict){
  const labels=new Map();
  function evidence(k){
   if(labels.has(k))return labels.get(k);
   const c=dict.all[k],hits=new Map();
   for(const r of api.rows){
    if(c.type==='axis'){if((api.tags(r.uid)||[]).includes(k))hits.set(r.uid,'네 축 분류')}
    else if(c.type==='sub'){
     const a=r.subtags?.[k];if(a)hits.set(r.uid,'세부 분류'+(a.length?' · '+a[0]:''))
    }else{
     const match=String(r.title||'').match(c.pattern);
     if(match)hits.set(r.uid,'제목 · '+match[0]);
     else{
      const found=Object.values(r.evidence||{}).concat(Object.values(r.subtags||{})).flat().find(s=>c.pattern.test(s));
      if(found)hits.set(r.uid,'검출 표현 · '+found)
     }
    }
   }
   labels.set(k,hits);return hits
  }
  function rank(keys){
   const score=new Map();
   for(const k of keys)for(const u of evidence(k).keys())score.set(u,(score.get(u)||0)+1);
   const matched=api.rows.filter(r=>score.has(r.uid));
   matched.sort((a,b)=>score.get(b.uid)-score.get(a.uid)||b.year-a.year||a.uid.localeCompare(b.uid));
   return {score,matched,total:matched.filter(r=>score.get(r.uid)===keys.length).length}
  }
  return {rank,evidence}
 }
 let previous=null,session={query:'',selected:[],showAll:false,limit:8,expanded:false};
 function mount(host,api){
  previous?.abort();
  const controller=new AbortController();previous=controller;
  const state=session,dict=dictionary(api),{rank,evidence}=catalogue(api,dict);
  const buttons=['중정이 있는 공동주택','골조를 남기고 내부에 삽입','경사지의 미술관'];
  const joined=(a,f)=>a.map(f).join(''),fmt=v=>v.toLocaleString('ko-KR');
  host.innerHTML='<details class="in17"><summary>문장과 조건으로 찾기<span></span></summary>'+
   '<form role="search" aria-label="건축 조건 검색"><input type="search" maxlength="220" aria-label="찾는 건축의 특징" placeholder="찾는 공간과 설계 방법을 적어 주세요." autocomplete="off"><button>조건 찾기</button></form>'+
   '<div class="in17Ex">'+joined(buttons,q=>'<button type="button" data-example="'+esc(q)+'">'+esc(q)+'</button>')+'</div>'+
   '<div class="in17Filters">'+joined(groups,(label,i)=>'<select aria-label="'+label+' 조건 추가"><option value="">'+label+' ＋</option>'+joined(Object.entries(dict.all).filter(([,c])=>c.group===i),([k,c])=>'<option value="'+k+'">'+esc(c.label)+'</option>')+'</select>')+'</div>'+
   '<div class="in17Picked"></div><p class="in17Guide"></p><div class="in17Bar"></div><div class="in17Results"></div><div class="in17Page"></div></details>';
  const $=s=>host.querySelector(s),panel=$('details'),input=$('input'),guide=$('.in17Guide');
  panel.open=state.expanded;panel.ontoggle=()=>{state.expanded=panel.open};
  guide.setAttribute('role','status');input.value=state.query;
  let shown=[];
  function resetPage(){state.limit=8;state.showAll=false}
  function choose(q){
   const {blocked,keys}=parse(q,dict);
   state.query=q;input.value=q;
   state.selected=blocked?[]:keys;
   resetPage();render()
  }
  function sync(){
   host.querySelectorAll('[data-intsav]').forEach(b=>{
    const saved=api.saved(b.dataset.intsav);
    b.textContent=saved?'저장됨':'저장';b.dataset.on=saved?'1':'0';
    b.setAttribute('aria-label',b.closest('article').querySelector('b').textContent+' '+(saved?'저장됨, 편집':'저장'))
   })
  }
  function render(){
   const keys=state.selected,n=keys.length;
   $('summary span').textContent=n?n+'개 조건':'';
   $('.in17Picked').innerHTML=joined(keys,k=>'<button data-remove="'+k+'" aria-label="'+esc(dict.all[k].label)+' 조건 삭제">'+esc(dict.all[k].label)+' ×</button>')+
    (n||state.query?'<button data-clear>초기화</button>':'');
   panel.querySelectorAll('option[value]:not([value=""])').forEach(opt=>{opt.disabled=keys.includes(opt.value)});
   const {matched,score,total}=rank(keys);
   const info='위에 표시된 조건만 전체 '+fmt(api.rows.length)+'작품의 분류·제목·검출 표현과 대조합니다. 문장 안의 관계나 적용 여부는 원문에서 확인하세요.';
   guide.textContent=n?info:!state.query?'문장을 입력하거나 조건을 하나씩 더하세요. 이 검색은 아래 목록 필터와 별도로 전체 작품에서 찾습니다.':
    parse(state.query,dict).blocked?'제외·부정과 양자택일은 해석하지 않습니다. 원하는 조건만 직접 골라 주세요.':'인식한 조건이 없습니다. 다른 표현을 쓰거나 조건을 직접 골라 주세요.';
   const partial=state.showAll||!total;
   shown=partial?matched:matched.slice(0,total);
   $('.in17Bar').innerHTML=n?'<strong>모든 조건 일치　'+fmt(total)+'작품</strong>'+
    (total&&total<matched.length?'<button data-partial aria-pressed="'+state.showAll+'">'+(state.showAll?'모두 일치만 보기':'일부 일치 포함')+'</button>':'')+
    (shown.length&&api.drawings?'<button data-plates>도면 모아보기</button>':''):'';
   if(n&&!total)guide.textContent=matched.length?'모든 조건을 만족하는 분류가 없어 일부 일치부터 보여드립니다. '+info:'일치하는 근거가 없습니다. 조건을 바꿔 보세요.';
   const visible=shown.slice(0,state.limit);
   $('.in17Results').innerHTML=joined(visible,r=>{
    const key=esc(r.uid),name=esc(r.title),hits=keys.filter(k=>evidence(k).has(r.uid)),miss=keys.filter(k=>!evidence(k).has(r.uid));
    const src=api.thumbnail?'':api.image(r.uid);
    return '<article><button class="in17Work" data-intopen="'+key+'"><span>'+(api.thumbnail?'<img alt="" loading="lazy" decoding="async">':src?'<img src="'+esc(src)+'" alt="" loading="lazy" decoding="async">':'미리보기 없음')+'</span><b>'+name+'</b><small>'+esc(api.source(r.uid))+' · '+esc(r.year)+'</small></button>'+
     '<div class="in17Action"><span>'+score.get(r.uid)+' / '+n+' 일치</span><button data-intsav="'+key+'"></button></div>'+
     '<details><summary aria-label="'+name+' 근거 보기">'+esc(hits.map(k=>dict.all[k].label).join(' · '))+'</summary>'+
     joined(hits,k=>'<p>'+esc(dict.all[k].label)+'<br><small>'+esc(evidence(k).get(r.uid))+'</small></p>')+'</details>'+
     (miss.length?'<small>미확인　'+esc(miss.map(k=>dict.all[k].label).join(' · '))+'</small>':'')+'</article>'
   });
   if(api.thumbnail)panel.querySelectorAll('[data-intopen] img').forEach(img=>api.thumbnail(img,img.closest('[data-intopen]').dataset.intopen));
   $('.in17Page').innerHTML=shown.length?'<small>'+fmt(visible.length)+' / '+fmt(shown.length)+'작품</small>'+
    (state.limit<shown.length?'<button data-next>더 보기</button>':''):'';
   sync()
  }
  $('form').onsubmit=e=>{e.preventDefault();choose(input.value.trim())};
  panel.onchange=e=>{
   if(!e.target.matches('select')||!e.target.value)return;
   const k=e.target.value;e.target.value='';
   if(!state.selected.includes(k))state.selected.push(k);
   resetPage();render()
  };
  panel.onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   const d=btn.dataset;
   if(d.intopen){api.open(d.intopen);return}
   if(d.intsav){api.save(d.intsav);sync();return}
   if(d.example){choose(d.example);return}
   if('plates'in d){api.drawings(shown.map(r=>r.uid));return}
   if('clear'in d){choose('');input.focus();return}
   if('next'in d){const from=state.limit;state.limit+=8;render();panel.querySelectorAll('.in17Work')[from]?.focus({preventScroll:true});return}
   if('partial'in d){state.showAll=!state.showAll;state.limit=8;render();$('[data-partial]')?.focus({preventScroll:true});return}
   if(d.remove){
    state.selected=state.selected.filter(k=>k!==d.remove);
    if(!state.selected.length){input.value='';state.query=''}
    resetPage();render();($('.in17Picked button')||input).focus({preventScroll:true})
   }
  };
  window.addEventListener('atlas-saved',sync,{signal:controller.signal});
  render()
 }
 return {mount}
})();
