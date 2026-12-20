'use strict';
const $=s=>document.querySelector(s),id=s=>document.getElementById(s),html=(k,s)=>id(k).innerHTML=s,esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),fmt=n=>n.toLocaleString('en-US'),pct=(n,N)=>N?(n*100/N).toFixed(1)+'%':'—',join=(arr,fn)=>arr.map(fn).join(''),uniq=a=>Array.from(new Set(a)),choose=(v,l,c)=>'<option value="'+esc(v)+'" '+(String(v)===String(c)?'selected':'')+'>'+esc(l)+'</option>';
const paths={search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',info:'M12 11v6m0-10v.3 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',help:'M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2M12 17v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',close:'M5 5l14 14M19 5L5 19',fit:'M4 9V4h5M15 4h5v5m0 6v5h-5M9 20H4v-5',plus:'M4 12h16M12 4v16',minus:'M4 12h16',filter:'M3 7h8m4 0h6M3 17h3m4 0h11M15 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',play:'M6 3L20 12 6 21Z',stop:'M7 5v14M17 5v14',land:'M3 12l9 5 9-5M3 16l9 5 9-5M3 8l9-5 9 5-9 5Z',xy:'M4 3v17h17 M10 12v.8m5-5v.8m-2 7v.8m6-6v.8',net:'M5 8l4 9m2 0 7-6M7 6l9 3M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M13 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',source:'M2 8l10-5 10 5H2Zm3 3v7m5-7v7m4-7v7m5-7v7M2 21h20',degree:'M2 9l10-5 10 5-10 5-10-5Zm4 3v5q6 5 12 0v-5 M22 10v6',topic:'M15 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0M21 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0',school:'M3 21h18M5 21V3h9v18m0-13h5v13M9 7h1m-1 4h1m-1 4h1'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="'+(k=='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(k=='xy'?2.25:1.65)+'"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i));
const cv=id('map'),ctx=cv.getContext('2d'),field=id('field'),ink='#1c2524',red='#ed482b',violet='#723db3',twopi=2*Math.PI,yearlist=[2021,2022,2023,2024,2025,2026],reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const pi=Math.PI;let D,T,K,S,all,targets,by,rows,valid,pts=[],zones=[],hits=[], W,H,dpr,cx,cy,rx,ry,mode='land',tab='map',sub='time',tr=d3.zoomIdentity,zoom,hover,lock=null,topicHover='',play,trendKey='L',limit=50,scheduled=0,curve='PCA',axes=['G','I','A'],places,combo='',cache=[],listQuery='',show={mine:false,label:true};
const defaults=()=>({year:'',source:'',degree:'',topic:'',school:'',pool:'',omit:false});
let f=defaults();
const colors=['#f3a27f','#ffbf7e','#f6c965','#dfd869','#aad976','#60c79e','#47c8bc','#55bcdf','#68a4ee','#8c91e6','#b694e7','#de94d3','#f695b5','#f48292','#ff997a'];
const has=(r,k)=>[...k].every(c=>r.codes.includes(c)),count=(a,k)=>a.reduce((s,r)=>s+has(r,k),0), sw=k=>'<i class="d" aria-hidden="true" data-star="'+k+'" style="--star:'+T[k][2]+';background:var(--star)"></i>',part=(r)=>[S[r.source],r.year,r.author].filter(Boolean).join('　·　'),list=(a,n=40)=>join(a.slice(0,n),r=>'<button class="result" data-work="'+r.uid+'">'+esc(r.title)+'<small>'+esc(part(r))+'</small></button>'),
 link=(url,t)=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(t)+'</a>',badges=r=>'<div class="badges">'+join([...r.codes],k=>'<button class="badge" data-theme="'+k+'">'+sw(k)+T[k][0]+'</button>')+'</div>',
 select=(k,def,items,v=f[k])=>'<select aria-label="'+def+'" data-select="'+k+'">'+choose('',def,v)+join(items,kv=>choose(kv[0],kv[1],v))+'</select>',
 facet=(k,def,items)=>'<div class="facet '+(f[k]?'chosen':'')+'"><i>'+icon(k)+'</i>'+select(k,def,items)+'</div>';
function base(a){let ids=new Set();return a.filter(r=>!ids.has(r.id)&&ids.add(r.id))}
function matches(r,p=f){return (!p.year||p.year==r.year||(p.year=='a'&&r.year<=2025)||(p.year=='b'&&r.year>=2022))&&(!p.source||p.source==r.source)&&(!p.omit||r.source!='USI')&&(!p.school||p.school==r.school)&&(!p.degree||p.degree==r.level)&&poolMatch(r,p)&&(!p.topic||(p.topic=='none'?!r.codes:has(r,p.topic)))}

let speed=1,cameraColor='white',showGrid=false,anim=null,screen=new Map(),splitPair=[2024,2025],divider=.5,splitData=[],stackData=[],display=0,changedYear=0,openFocus=null,boot=true,zoomTimer,oldMode,yearFrame=0;
const gradeNames={S:'최고상·메달',A:'우수·특별상',B:'후보·추천',C:'졸업전·작품집'};
const gradeKeys=Object.keys(gradeNames);
const pools=[['','전체 작품'],...Object.entries(gradeNames).map(([k,v])=>[k,k+' · '+v]),['original','초기 5개 출처'],['expanded','추가 25개 출처'],['awards','이전 수상·선정 표본'],['winner','이전 · 본상·우등'],['mention','이전 · 특별상·특별언급'],['finalist','이전 · 최종 후보'],['selected','이전 · 교내 선발·추천']];
const selections=new Map();
const firstSources=new Set(['USI','BauNetz','RIBA','AIK','Shinyoung']);
const stageReason=m=>{
 if(m.grade==='C')return gradeNames.C;
 if(m.grade==='B'&&!m.award)return ({RIBA:'학교 추천',BauNetz:'편집부 선발'})[m.source]||gradeNames.B;
 return m.award||gradeNames[m.grade]
};
function gradeOf(r,source=f.source){
 return source?r.grade:selections.get(r.id)?.[0]?.grade
}
function poolMatch(r,p){
 if(!p.pool)return true;
 if(p.pool==='original')return firstSources.has(r.source);
 if(p.pool==='expanded')return !firstSources.has(r.source);
 if(Object.hasOwn(gradeNames,p.pool))return gradeOf(r,p.source)===p.pool;
 return p.pool==='awards'?!!r.tier:r.tier===p.pool||!!D.audit?.probes[p.pool]?.items[r.uid]
}
function selectionText(r){
 return (selections.get(r.id)||[]).map(m=>S[m.source]+' · '+m.grade+' · '+(m.award||stageReason(m))).join(' / ')
}
function selectionNote(r){
 const grade=gradeOf(r);
 if(!grade)return '';
 const m=f.source?r:selections.get(r.id)[0];
 const label=(m.source===r.source?'':S[m.source]+' · ')+stageReason(m);
 return '<span class="selectionNote" title="'+esc(selectionText(r))+'"><span class="gradeMark">'+grade+'</span>'+esc(label)+'</span>'
}
function selectionDetails(r){
 const items=selections.get(r.id)||[];
 return join(items,m=>infoRow(S[m.source]+' · '+m.year,m.grade+' · '+gradeNames[m.grade])+
  (m.award?infoRow(m.grade==='C'?'참고':m.grade==='B'?'선정 기록':'수상 기록',m.award):m.grade==='B'?infoRow('선정 기록',stageReason(m)):'')+
  (m.awardUrl||m.url!==r.url?'<p class="awardProof">'+link(m.awardUrl||m.url,S[m.source]+(m.grade==='C'?' 자료':' 선정 근거'))+'</p>':''))
}
function gradeBar(){
 if(D.audit?.probes[f.pool])return '';
 return '<div class="gradeBar" role="group" aria-label="선정 단계">'+join([['','전체'],...Object.entries(gradeNames)],([k,t])=>
  '<button data-stage="'+k+'" aria-pressed="'+(f.pool===k)+'">'+(gradeKeys.includes(k)?'<strong>'+k+'</strong>':'')+t+'<small data-grade-count="'+k+'"></small></button>')+
  '<details><summary>선정 기준</summary><p>단계는 30개 출처에서 확인한 선정 이력입니다. S는 최고상과 메달, A는 우수상·특별상과 설계 우등, B는 심사를 거친 후보와 추천작입니다. C는 공식 졸업전·작품집·저장소 수록작으로 수상 이력이 더 있을 수 있습니다.</p><p>여러 기록이 있으면 가장 높은 단계를 표시합니다. 기관을 지정하면 그곳의 기록을 따릅니다. 기관별 심사 기준이 달라 단계만으로 작품의 완성도를 비교하기는 어렵습니다. <a href="./guide.html#stages">출처별 기준</a></p><p>RIBA는 학교 추천, BauNetz는 편집부 예선을 거쳐 출품하므로 수상 기록이 없어도 B에 포함합니다.</p><p>이전 조사 범위로 좁혀 보기　'+select('pool','전체 표본',pools.slice(5))+'</p></details></div>'
}
const poolName=()=>D.audit?.probes[f.pool]?.name||pools.find(a=>a[0]==f.pool)?.[1]||'전체 작품', yearsText=()=>f.year=='a'?'2021–2025':f.year=='b'?'2022–2026':f.year||'2021–2026';
const pulse=e=>{if(e&&!reduce)e.animate([{opacity:.35,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:305,easing:'ease-out'})}
function filters(open){
 id('controls').classList.toggle('reveal',open);id('filterbody').hidden=!open;id('filters').setAttribute('aria-expanded',open);if(open)id('dismiss').focus({preventScroll:true})
}
function panel(yearOnly=false){
 if(!id('years').querySelector('button'))html('years',join(['',...yearlist],y=>'<button data-year="'+y+'" title="'+(y||'전체 연도')+'">'+(y||'전체')+'</button>'))
 for(let b of document.querySelectorAll('#years button')){let active=b.dataset.year==String(f.year);b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)}
 if(!yearOnly){
 let schools=uniq(all.filter(r=>!f.source||r.source==f.source).map(r=>r.school).filter(Boolean)).sort();
 let target=document.activeElement?.dataset?.select,layer=document.activeElement?.dataset?.layer
 let labels=[['label','작품명']]
 html('facets',facet('source','전체 기관',Object.entries(S))+facet('degree','전체 과정',uniq(all.map(d=>d.level)).map(k=>[k,k]))+facet('topic','전체 담론',K.map(k=>[k,T[k][0]]).concat([['none','미분류'],['GI','전용 · 연결'],['GIA','전용 · 연결 · 공동 이용']]))+facet('school','전체 학교',schools.map(s=>[s,s])))
 html('pickall',poolName())
 html('layers',join(labels,([k,t])=>'<button data-layer="'+k+'" aria-pressed="'+show[k]+'"><span class="mark '+k+'">'+(k=='label'?'Aa':'')+'</span>'+t+'<div class="switch"></div></button>'))
 if(target&&!id('filterbody').hidden)$('#facets [data-select="'+target+'"]')?.focus({preventScroll:true})
 if(layer)$('#layers [data-layer="'+layer+'"]')?.focus({preventScroll:true})
 let summary=[S[f.source],f.school,f.degree,f.pool?poolName():'',T[f.topic]?.[0]||({GI:'전용 · 연결',GIA:'전용 · 연결 · 공동 이용',none:'미분류'})[f.topic],f.omit?'멘드리시오 제외':''].filter(Boolean)
 id('filters').classList.toggle('hasFilter',!!summary.length);if(mode=='stack')summary.push(+f.year?'해당 연도 공개작':'중복작은 첫 공개 연도에 표시');html('scope',esc(summary.join(' · ')))
 }
 let period=id('period'),value=String(yearsText());if(period.textContent!=value){let old=period.textContent,sign=+old>+value?-1:1;period.replaceChildren();if(!reduce&&/^\d{4}$/.test(value)){[...value].forEach((d,i)=>{let el=document.createElement('span');el.textContent=d;period.append(el);if(old[i]!==d||old.length!=4)el.animate([{transform:'translateY('+sign*94+'%)',opacity:0,filter:'blur(6px)'},{transform:'translateY(0)',opacity:1,filter:'blur(0)'}],{duration:580,delay:i*48,fill:'both',easing:'cubic-bezier(.16,1,.3,1)'})})}else{period.textContent=value;pulse(period)}}trackYear()
 id('period').classList.toggle('one',+f.year>0);playLabel()
}
function trackYear(){let rail=id('years'),dot=id('yearCursor'),at=rail.querySelector('.active');if(!dot&&!at)return;if(!dot){dot=document.createElement('i');dot.id='yearCursor';rail.append(dot)}dot.hidden=!at;if(at)dot.style.transform='translateX('+(at.offsetLeft+at.offsetWidth/2-4)+'px)'} function playLabel(){html('play','<i>'+icon(play?'stop':'play')+'</i>'+(play?'일시 정지':'연도 재생'));id('play').setAttribute('aria-label',play?'일시 정지':'연도 재생');id('play').classList.toggle('live',!!play)}
function filtered(kind='filter'){
 applyResearchView();
 rows=base(all.filter(r=>matches(r)));valid=rows.filter(r=>r.words);pts=valid.filter(r=>r.codes);if(focus3&&focus3.source!='target'&&!pts.includes(focus3))focus3=null;
 // The comparison has an independent pair of years. Keep the timeline current in the background.
 if(kind=='year'&&mode=='split'&&tab=='map')return;
 panel(kind=='year'&&mode=='xy'&&tab=='map');if(tab=='map')layout(kind);else if(tab=='list')archive()
}
function setFilter(k,v){
 limit=50;lock=null;f[k]=v;if(k=='source'){f.school='';if(v=='USI')f.omit=false}
 if(k=='year')changedYear=performance.now();
 filtered(k=='year'?'year':'filter')
}
// A single handoff to the existing playback clock, only on a fresh home visit.
let introPending=!reduce&&!new URLSearchParams(location.search).get('view')&&new URLSearchParams(location.search).get('areas')!=='0';
function cancelIntroPlay(){introPending=false}
function finishIntro(){
 if(!introPending)return;
 cancelIntroPlay();
 if(play||mode!=='land'||tab!=='map'||!regions||f.year||!id('drawer').hidden||id('finder').open)return;
 // Let the final aurora frame finish before changing the active year.
 play=setTimeout(()=>{play=setInterval(tick,2100/speed);tick()},0);playLabel()
}
function stop(){cancelIntroPlay();clearInterval(play);play=null;playLabel()}
function tick(dir=1){
 let ys=yearlist.filter(y=>all.some(r=>+r.year===y&&matches(r,{...f,year:y})));if(!ys.length){stop();return}
 ys.unshift(''); // The all-years view occupies one full playback interval.
 let i=ys.indexOf(f.year?+f.year:'');setFilter('year',ys[i<0?(dir<0?ys.length-1:1):(i+dir+ys.length)%ys.length])
}
function auto(){cancelIntroPlay();if(play)return stop();if(mode=='split')return;play=setInterval(tick,2100/speed);tick()}
function size(){
 if(tab!='map'||!D)return;W=field.clientWidth;H=field.clientHeight;if(!W||!H)return;
 dpr=Math.min(2,Math.max(1,devicePixelRatio));cv.width=W*dpr;cv.height=H*dpr;
 let mobile=W<=800&&H>480;
 cx=W*(mobile?.5:.604);cy=mobile?(H+30)/2:H*.49;
 let areaH=mobile?H-345:H-206;
 rx=ry=Math.max(62,Math.min(W*(mobile?.405:.284),areaH*(mobile?.45:.438)));
 zoom.extent([[0,0],[W,H]]);moveUnderline();trackYear();if(!boot){if(mode=='net'&&nodes.length)renderTies();paint()}
}
function moveUnderline(){let el=$('#modes .active');if(!el)return;id('modeLine').style.cssText='width:'+el.offsetWidth+'px;transform:translateX('+el.offsetLeft+'px)'}
function layout(kind='filter'){
 const followDesign=!!constellation?.root.localDesign;
 if(!followDesign||!['land','xy'].includes(mode))unthread();
 if(!W)return;
 endDawn();if(kind==='boot'&&mode==='land'&&regions&&!reduce)dawn=-1;
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode==mode);b.setAttribute('aria-pressed',b.dataset.mode==mode)})
 hideBranches();field.dataset.mapmode=mode;document.body.classList.toggle('comparing',mode=='split');moveUnderline();trackYear();
 if(mode!=='xy')id('axes').replaceChildren();
 id('axes').hidden=mode!='xy';id('compare').hidden=mode!='split'
 if(mode=='xy'){
 if(kind=='year'&&catalog3)selectYear3();else{
 let prev=document.activeElement?.dataset?.axis,priorCurve=document.activeElement?.dataset?.curve;
 build3();renderAxes();
 if(priorCurve)$('[data-curve="'+curve+'"]')?.focus({preventScroll:true});if(prev)$('[data-axis="'+prev+'"]')?.focus({preventScroll:true})
 }
 }else tools3()
 if(mode==='xy'||(mode==='land'&&followDesign))refreshDesignLinks();
 id('ties').hidden=mode!='net';document.body.classList.toggle('networking',mode=='net');
 cv.hidden=mode=='net'||(mode=='split'&&!spatial);
 if(mode=='split')makeComparison()
 if(mode=='stack')stackData=yearlist.map(y=>pts.filter(r=>r.year==y))
 if(mode=='net')makeNet(kind);else{stopTies();netPreview=''}
 display=mode=='xy'?list3.length:mode=='net'?valid.length:mode=='split'?d3.sum(splitData,a=>a.length):pts.length
 let msg='<b>'+fmt(display)+'</b>편'+(mode=='net'?' 분석':'')+'<span>/</span><small class="total">'+fmt(rows.length)+'편</small>'
 if(id('mapcount').innerHTML!=msg){html('mapcount',msg);pulse(id('mapcount'))}
 hover=null;topicHover='';id('tip').hidden=true
 if(!reduce&&kind!='still'&&mode!='net'&&mode!='split'&&kind!='restore'){
 let dur=({project:2350/speed,boot:1430,year:Math.min(1380,1620/speed),axis:1170,filter:590})[kind]||660;
 // A year can change in the middle of a projection. Preserve its original clock.
 const now=performance.now(),flight=anim?.kind=='project'||anim?.kind=='axis'?anim:anim?.flight;
 anim={from:screen,t:now,kind,dur,design:lastDesignPixel};
 if(kind=='year'&&flight&&now<flight.t+flight.dur)anim.flight=flight
 }else anim=null
 cv.getAnimations().forEach(x=>x.cancel());if(mode=='split'||mode=='net'){screen=new Map();if(!reduce&&mode=='split')cv.animate([{opacity:.15},{opacity:1}],{duration:400})}
 requestPaint()
}
function requestPaint(){if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;paint()})}
function paint(){
 if(film)return;
 if(!D||!W||tab!='map'||boot)return;frameFlat(performance.now());
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);hits=[];ctx.globalAlpha=1;
 if(rays&&(mode!='land'||!regions))rays.canvas.hidden=true;
 if(mode=='split')drawSplit();else if(mode!='net')drawStars()
 if(!display&&!surveys()){if(!id('floats').children.length)html('floats','<button class="anno" data-reset="1">표시할 작품이 없습니다. 조건 초기화</button>')}else if(id('floats').children.length)html('floats','')
}
const X=x=>tr.applyX(cx+x*rx),Y=y=>tr.applyY(cy+y*ry),inside=(x,y)=>x>-25&&x<W+25&&y>-20&&y<H+25;

const font=(size,w=500)=>w+' '+size+'px Pre,Arial,sans-serif';
function circle(x,y,r,fill,stroke,lw=1){ctx.beginPath();ctx.arc(x,y,r,0,twopi);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
function line(x,y,u,v,c,w=1,dash=[]){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function txt(s,x,y,size=14,w=500,fill=ink,a='center'){ctx.font=font(size,w);ctx.textAlign=a;ctx.textBaseline='middle';ctx.fillStyle=fill;ctx.fillText(s,x,y)}
function spread(){
 let nodes=all.filter(d=>d.codes).map(r=>{let a=parseInt(r.uid,16),dx=Math.cos(a*2.39),dy=Math.sin(a*2.39);return {r,x:r.x*463+dx*10,y:-r.y*463+dy*10,ox:r.x*463,oy:-r.y*463}})
 let sim=d3.forceSimulation(nodes).stop().force('x',d3.forceX(d=>d.ox).strength(.066)).force('y',d3.forceY(d=>d.oy).strength(.066)).force('spread',d3.forceCollide(5.15).iterations(2));sim.tick(34);
 for(let n of nodes){let x=n.x/463,y=n.y/463,a=Math.hypot(x,y),m=a>.94?(.94+(a-.94)*.42)/a:1;n.r.mx=x*m;n.r.my=y*m}
 for(let d of targets){d.mx=d.x;d.my=-d.y}
}

const atlasInk='#f4f5fa',flare='#ff6949',tints=['#8dacf9','#71bffe','#79e7e0','#b5efce','#f0ebaf','#ffbd73'],glyphs=new Map();
const starLight=2,lightScale=1.28; // Fixed 200% preset
function glyph(col,spark){
 let key=col+spark;if(glyphs.has(key))return glyphs.get(key)
 let a=document.createElement('canvas');a.width=a.height=48;let g=a.getContext('2d')
 let h=g.createRadialGradient(24,24,0,24,24,24);h.addColorStop(0,col);h.addColorStop(.15,col);h.addColorStop(.21,col+'a0');h.addColorStop(.41,col+'1a');h.addColorStop(1,col+'00')
 g.fillStyle=h;g.fillRect(0,0,48,48);if(spark){g.fillStyle=col+'99';g.fillRect(23,2,2,44);g.fillRect(2,23,44,2)}
 glyphs.set(key,a);return a
}
function star5(x,y,r,c,a,shine=false){
 ctx.globalAlpha=clamp3(a*starLight,0,1)
 if(r<.89&&!shine){let s=r*lightScale;ctx.fillStyle=c;ctx.fillRect(x-s,y-s,2*s,2*s)}else{let w=r*4.3*lightScale;ctx.drawImage(glyph(c,shine),x-w,y-w,w*2,w*2)}
}
function trail5(x,y,u,v,z,b,c){
 let dx=u-x,dy=v-y;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+u)/2-dy*z,(y+v)/2+dx*z,u,v);ctx.strokeStyle=c;ctx.lineWidth=b;ctx.stroke()
}
function eye3(){
 let mini=W<=800,unit=Math.max(28,Math.min(W*(mini?.22:.156),(H-(mini?340:174))/(cloudMode()?3.35:4.35)))*cam.k,
 C=Math.cos(cam.yaw),S=Math.sin(cam.yaw),A=Math.cos(cam.pitch),B=Math.sin(cam.pitch);
 function project(v){
 let a=v[0]-cam.x,b=v[1]-cam.y,c=v[2]-cam.z,p=C*a+S*c,q=C*c-S*a,y=A*b-B*q,z=B*b+A*q,mag=8/(8-z);
 return [cx+p*unit*mag,cy-y*unit*mag,z,mag]
 }
 return {project,unit}
}
function grid(project,a){
 if(!axesVisible())return;
 let b=bounds3.map(d=>d[0]);ctx.globalAlpha=a;
 for(let i=0;i<3;i++){
 let j=(i+1)%3,k=(i+2)%3;
 for(let m of [0,1])for(let n of [0,1]){
 let s=b.slice();s[j]=bounds3[j][m];s[k]=bounds3[k][n];let t=s.slice();t[i]=bounds3[i][1];let [x,y]=project(s),[u,v]=project(t)
 line(x,y,u,v,m+n?'#909ca340':'#dae4fe8f',.8)
 if(!m&&!n)circle(u,v,2,'#fff')
 }
 }
 ctx.globalAlpha=1
}
function stackLocation(x,y,i){
 let mini=W<=800,d=Math.min(W*(mini?.29:.218),Math.max(55,(H-(mini?272:160))*(mini?.59:.51))),step=Math.min(d*(mini?.62:.305),Math.max(23,(H-(mini?315:248))/(mini?6.3:6.65)));
 return [tr.applyX(cx+d*(x-.52*y+.016*(i-2.5))),tr.applyY(cy+step*(2.5-i)+d*(x*.115+y*.24))];
}
function shelves(m){
 ctx.globalAlpha=m;let mini=W<=800;
 for(let i=0;i<6;i++){
 let color=tints[i],a=(x,y)=>stackLocation(x,y,i),pt=a(-1,1)
 ctx.globalAlpha=m*(f.year>0&&+f.year!=yearlist[i]?.16:1);
 for(let n=-4;n<=4;n++){let c=color+(Math.abs(n)==4?'91':'25');line(...a(-1,n/4),...a(1,n/4),c,.66);line(...a(n/4,-1),...a(n/4,1),c,.66)}
 let x=Math.max(22,pt[0]-8),y=pt[1]-(mini?13:0)
 txt(String(yearlist[i]),x,y,mini?12:16,520,color,mini?'center':'right')
 if(!mini)txt(fmt(stackData[i].length)+'편',x-49,y,13,420,'#bfc4d0','right')
 }
 ctx.globalAlpha=1
}
function label5(q,used,hot){
 if(!show.label||mouse3.size||motion||anim?.kind=='project')return
 const big=mode=='xy'?cam.k:tr.k,small=W<=800;
 if(mode=='stack'&&big<1.7)return
 if(!hot&&big<1.42)return;
 if(!small)for(let el of [$('.brand'),$('.lead'),id('key3'),id('regionKey'),id('sceneTools'),id('modes'),id('axes'),id('mapHint'),id('quick'),id('filterbody')]){
  if(el.hidden)continue;
  let b=el.getBoundingClientRect();used.push([b.x+b.width/2,b.y+b.height/2,b.width+22,b.height+18])
 }
 let room=(x,y,w,h)=>x>w/2+9&&x<W-w/2-22&&y>(small?211:105)&&y<H-(small?154:94)&&!used.some(([a,b,l,g])=>Math.abs(x-a)<(l+w)/2+8&&Math.abs(y-b)<(h+g)/2+4)
 if(hot?.source=='target'&&mode=='xy'){nearby3(hot,q,room,used);return}
 let list=q.filter(a=>a.opacity>.5&&(a.r===hot||a.r.title.length<25&&(!hot||a.r.codes===hot.codes))).sort((a,b)=>Number(b.r===hot)-Number(a.r===hot)||a.r.id.localeCompare(b.r.id));
 let n=small?4:Math.min(32,Math.round(W*H/36000));
 for(let {x,y,r} of list){
 if(r===hover?.r&&!hover.w)continue;
 let name=r.title.slice(0,35),sz=r===hot?15:13;ctx.font=font(sz,500);let w=ctx.measureText(name).width+12
 if(!room(x,y-16,w,22))continue;
 ctx.globalAlpha=.91;ctx.fillStyle='#080a0eda';ctx.fillRect(x-w/2,y-27,w,22);txt(name,x,y-16,sz,480,'#fff');used.push([x,y-16,w,22]);hits.unshift({r,x,y:y-16,w})
 if(!--n)break
 }
 ctx.globalAlpha=1
}
// Stagger the crossfade by project, independent of camera position.
function yearMix3(t,spark){
 const u=clamp3((t-.32*spark)/.68);
 return u*u*(3-2*u)
}
function drawStars(){
 let now=performance.now(),a=anim,t=a?clamp3((now-a.t)/a.dur,0,1):1,soft=d3.easeCubicInOut(t),mini=W<=800,projecting=a?.kind=='project'||a?.kind=='axis',switching=a?.kind=='year',starting=a?.kind=='boot',stack=mode=='stack',three=mode=='xy';
 const flight=projecting?a:a?.flight,progress=flight?clamp3((now-flight.t)/flight.dur):1;
 projecting=progress<1;
 const reveal=projecting?d3.easeCubicInOut(progress):starting?soft:1;
 if(t==1&&a&&!projecting){anim=null;requestPaint()}else if(a)requestPaint();
 if(three)camera3(now);let colored=mode=='land'&&regions,mark=colored?(topicHover||focusArea):'';if(colored)drawRegions(now,reveal,mark);
 let proj=three?eye3().project:null,year3=three&&switching;
 let hot=hover?.r||focus3||lock,active=three?list3:pts,drawn=new Map(),q=[],pins=[],used=[],inMotion=!!(a||fly||flatGoal||camGoal),sizeScale=clamp3((mini?.77:1)*Math.sqrt(three?cam.k:tr.k),.65,2.2)
 if(stack)shelves(reveal);if(three)grid(proj,reveal)
 let fadeIn=starting||switching||a?.kind=='filter';
 function place(r,data,pin,leaving=false){
 let x,y,z=0,m=1,v=r.spark;
 if(three)[x,y,z,m]=proj(data.v);else if(stack)[x,y]=stackLocation(r.mx,r.my,r.year-2021);else{x=X(r.mx);y=Y(r.my)}
 let ex=x,ey=y,opacity=1,pulse=0,prior=a?.from.get(r.uid);
 if(a){
 if(leaving){
  opacity=prior.opacity*(1-yearMix3(t,v));pulse=prior.pulse*(1-soft);
  if(opacity<=.001)return
 }else if((year3||switching&&flight)&&!pin){
  const s=yearMix3(t,v),start=prior?.opacity||0;
  opacity=start+(1-start)*s;
  if(!prior||prior.leaving)pulse=Math.max(0,1-Math.abs(s-.72)*3)*(1-start)
 }else if(!prior&&fadeIn){
  let delay=clamp3(v*.20+(ex/W)*.27+(ey/H)*.13,0,.6),s=clamp3((t-delay)/.4);
  opacity=s*s*(3-2*s);pulse=Math.max(0,1-Math.abs(s-.68)*3.1)
  if(starting){x+=.07*(1-opacity)*(cx-x);y+=.07*(1-opacity)*(cy-y)}
 }else if(!prior)opacity=soft;
 else if(prior.opacity<1)opacity=prior.opacity+(1-prior.opacity)*soft;
 const origin=projecting&&flight.from.get(r.uid);
 if(origin&&Number.isFinite(origin.x)){
  let phase=clamp3((progress-.17*v)/.83),mix=phase*phase*(3-2*phase);
  let {x:u,y:w}=origin,dx=x-u,dy=y-w,curvature=(flight.forward?1:-1)*(.17+.19*v),bend=4*mix*(1-mix)*curvature;
  x=u+dx*mix-dy*bend;y=w+dy*mix+dx*bend;
  if(!pin&&phase>0&&phase<1){
   let l=Math.max(0,phase-.185),s=l*l*(3-2*l),b=4*s*(1-s)*curvature;
   let x0=u+dx*s-dy*b,y0=w+dy*s+dx*b;
   ctx.globalAlpha=opacity*(.075+.28*v*v)*Math.min(1,phase*7,(1-phase)*7);trail5(x0,y0,x,y,curvature*.45,.42+v*.56,'#deebff')
  }
 }
 }
 if(switching&&prior&&!pin&&!leaving&&+f.year)pulse=Math.max(0,1-Math.abs(t-(v*.31+ex/W*.22+ey/H*.12+.12))/.18);let o={x,y,z,m,r,opacity,pulse,raw:data?.raw,world:data?.v,leaving};
 if(three){
  const base=display<90?2.85:.62+1.02*v*v*v+(v>.99?.4:0);
  o.radius=leaving?prior.radius:year3&&prior?.radius!=null?prior.radius+(base-prior.radius)*soft:base
 }
 drawn.set(r.uid,o);if(pin)pins.push(o);else if(inside(x,y))q.push(o)
 }
 if(three){for(let e of active)place(e.r,e,false);if(show.mine)for(let e of pins3)place(e.r,e,true)}
 else{for(let r of active)place(r,null,false);if(show.mine)for(let r of targets)place(r,null,true)}
 if(year3||switching&&flight){
  for(const [key,old] of a.from){
   if(drawn.has(key)||old.r.source=='target'||(three&&!old.world))continue;
   place(old.r,three?{v:old.world}:null,false,true)
  }
 }else if(a&&t<.74&&!starting)for(let [key,r] of a.from)if(!drawn.has(key)&&inside(r.x,r.y))star5(r.x,r.y,1.07,'#ccd6f5',r.opacity*(1-t/.74)**2)
 screen=drawn;screen3=new Map(pins.map(d=>[d.r.uid,[d.x,d.y]]))
 if(three)q.sort((a,b)=>a.z-b.z)
 if(!constellation&&!stack&&!projecting&&mode!='net'&&!hot&&(!three||curve=='PCA')&&display>200){
 ctx.lineWidth=.48;ctx.strokeStyle='#c0d4ff';ctx.globalAlpha=.072*(starting?soft:1)
 ctx.beginPath();for(let item of q){
 let {x,y,r,opacity}=item;if(opacity<.7||r.spark<.73)continue;
 let dest=drawn.get(r.partner);if(!dest||dest.opacity<.7)continue;
 let dx=dest.x-x,dy=dest.y-y;if(dx*dx+dy*dy>rx*rx*.44)continue;
 ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.5-dy*.23,y+dy*.5+dx*.23,dest.x,dest.y)
 }ctx.stroke()
 }
 for(let item of q){
 let {x,y,z,m,r,opacity,pulse}=item,v=r.spark,hi=false,fav=false,lit=branchHot?!!r.subtags?.[branchHot]:mark?r.codes.includes(mark):!hot||r.codes===hot.codes||r===hot
 let c=fav?'#d8baff':hi?'#7ee5ef':pulse>.32?'#ffa37b':stack?tints[r.year-2021]:cameraColor=='source'?palette3[r.source]:mark&&lit?'#ffffff':v>.47?'#fffefa':'#cddcff'
 let rad=(three?item.radius:display<90?2.85:.62+1.02*v*v*v+(v>.99?.4:0))*sizeScale*m*(stack?.85:1)+pulse*1.5
 let intensity=(constellation&&!constellation.set.has(r)&&hot!==r ? .115 : 1)*opacity*(branchHot&&!lit?.24:1)*clamp3(.67+v*.29+z*.18,.25,1)*(lit||hi||fav?1:.24)
 star5(x,y,fav||hi?Math.max(2.55,rad):rad,c,intensity,v>.992||pulse>.62||fav)
 if(fav||hi||r===hot)circle(x,y,fav?5.1:4,null,c,.95)
 if(!item.leaving&&opacity>.42)hits.push(item)
 }
 ctx.globalAlpha=1
 if(!three&&!stack&&tr.k<1.35&&display&&!mini){
 ctx.globalAlpha=reveal*.87
 K.forEach((k,i)=>{let b=i*twopi/K.length,x=X(1.14*Math.sin(b)),y=Y(-1.14*Math.cos(b)),ang=Math.atan2(ry*Math.sin(b),rx*Math.cos(b));if(ang>pi/2||ang< -pi/2)ang+=pi;
 let s=T[k][0];ctx.save();ctx.translate(x,y);ctx.rotate(ang);if(colored){ctx.globalAlpha*=(mark&&mark!=k?.53:1);ctx.font=font(W>=1750?16:13,530);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='#05060bd1';ctx.strokeText(s,0,0)}txt(s,0,0,W>=1750?16:13,colored?530:430,colored?T[k][2]:k==topicHover?flare:'#d5dbe9');let len=ctx.measureText(s).width;ctx.restore();hits.push({k,x,y,ang,len})});ctx.globalAlpha=1
 }
 let drawPin=[]
 if(pins.length==2){
 let [a,b]=pins;ctx.globalAlpha=Math.min(a.opacity,b.opacity)
 line(a.x,a.y,b.x,b.y,'#e58c775c',.9,[2,4])
 pins.forEach(({x,y,r},i)=>{
 if(!inside(x,y))return;let c=i?flare:atlasInk,s=(i?1:-1)*(b.x>a.x?1:-1)
 let tx=clamp3(x+s*(mini?51:85),26,W-27),ty=y+(i?1:-1)*(mini?32:53);
 if(ty>H-100)ty=y-34;if(ty<Math.max(124,H*.153))ty=y+36
 used.push([tx,ty,54,28],[x,y,26,26]);hits.unshift({x,y,r,pin:true},{x:tx,y:ty,r,pin:true,w:48})
 drawPin.push(()=>{line(x,y,tx-s*24,ty,c,.95);circle(x,y,9,'#05060a',c,1.3);circle(x,y,3.5,c);ctx.fillStyle='#030407bb';ctx.fillRect(tx-21,ty-11,42,22);txt(r.id,tx,ty,mini?14:16,610,c)})
 })
 }
 const magnify=three?cam.k:tr.k,level=magnify<1.3?'map':magnify<3.2?'topics':'works',btn=id('zoomBranch');
 if(btn.dataset.level!==level){
  field.dataset.level=level;
  btn.dataset.level=level;btn.title=level==='map'?'세부 담론 확대':'화면 안의 세부 담론 목록';
  btn.setAttribute('aria-label',btn.title);btn.firstChild.textContent=level==='map'?'세부 담론':'담론 목록'
 }
 if(three)drawGridLabels(proj,reveal,used);
 const designXY=three||mode==='land'?projectDesign(proj,flight,reveal):null;
 if(constellation){hideBranches();drawThreads(now,designXY)}
 if(designXY)markDesign(designXY,used);
 if(constellation)return;
 if(magnify>=1.3&&!projecting)semanticZoom(q,used,now,magnify);else hideBranches();
 if(!inMotion&&(magnify>=3.2||hot||!id('topicLayer').childElementCount))label5(q,used,hot);if(hot&&hot.source!='target'&&drawn.has(hot.uid)){let pt=drawn.get(hot.uid);ctx.globalAlpha=1;circle(pt.x,pt.y,8,null,flare,1.6);circle(pt.x,pt.y,2.6,flare)}
 ctx.globalAlpha=pins.length?pins[0].opacity:1;for(let fn of drawPin)fn();ctx.globalAlpha=1
}


let spatial=false,compareFocus='',ordering='size',changeRows=[],netFocus='',nodes=[],edges=[];
const asYear=v=>v=='a'?'2021–25':v=='b'?'2022–26':String(v);
const pp=d=>d==null?'—':(Math.abs(d)<.0005?'0.0':(d>0?'+':'−')+(100*Math.abs(d)).toFixed(1))+'%p';
const surveys=()=>mode=='net'||mode=='split';
function openGroup(title,group,note){
 if(!group.length)return;
 stop();drawer('작품 살펴보기','<h2>'+esc(title)+'</h2><p>'+esc(note)+' · '+fmt(group.length)+'편</p><div class="studyGroup">'+list(group,group.length)+'</div>')
}
function surveyScope(){
 let s=id('scope').textContent;return s?'<div class="surveyScope">'+esc(s)+'</div>':''
}
function mountStudy(){
 const box=id('compare');
 box.insertAdjacentHTML('beforeend','<div class="desk"><div id="splitIntro" class="findings"><h2>어떤 담론의 비중이 달라졌을까?</h2><div id="chooseYears"></div><div id="changeSummary"></div></div><div id="changes"></div></div><button id="togglePlot"></button>');
 const periods=[...yearlist,'a','b'];
 for(let [i,k] of ['leftYear','rightYear'].entries()){
  let el=id(k);id('chooseYears').append(el);el.setAttribute('aria-label',i?'비교 시기':'기준 시기');
  html(k,join(periods,y=>choose(y,asYear(y),splitPair[i])));
  el.onchange=()=>{
   let y=el.value;if(y==splitPair[1-i]){splitPair[1-i]=splitPair[i];id(i?'leftYear':'rightYear').value=splitPair[i]}
   splitPair[i]=y;layout()
  }
 }
 id('togglePlot').onclick=()=>{spatial=!spatial;cleanHover();layout()};
 const ties=document.createElement('section');ties.id='ties';ties.hidden=true;field.append(ties);
 ties.innerHTML='<div class="desk"><div class="findings"><h2>어떤 담론이 함께 등장할까?</h2><div id="netInfo"></div></div><div id="starNet"></div></div>';
 box.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;if(!d)return;
  if(d.sort){ordering=d.sort;renderChanges();box.querySelector('[data-sort="'+ordering+'"]').focus({preventScroll:true})}
  if(d.compareTopic){compareFocus=d.compareTopic;selectChange();if(W<=800)id('splitIntro').scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'})}
  if(d.samples!=null){
   let v=+d.samples,g=splitData[v],a=g.filter(r=>has(r,compareFocus));
   openGroup(T[compareFocus][0],a,asYear(splitPair[v])+' · 분석 본문 '+fmt(g.length)+'편 중 '+pct(a.length,g.length))
  }
 });
 mountTies(ties);
}
function makeComparison(){
 splitData=splitPair.map(year=>base(all.filter(r=>r.words&&matches(r,{...f,year}))));
 changeRows=K.map(k=>{
  let n=splitData.map(g=>count(g,k)),v=splitData.map((g,j)=>g.length?n[j]/g.length:null);
  return {k,n,v,d:v.includes(null)?null:v[1]-v[0]}
 });
 if(!compareFocus)compareFocus=changeRows.slice().sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)||b.n[1]-a.n[1])[0].k;
 id('compare').classList.toggle('spatial',spatial);
 id('togglePlot').textContent=spatial?'비율 비교로 돌아가기':'작품 위치 대조';
 id('slider').hidden=!spatial;
 renderChanges()
}
function renderChanges(){
 const [a,b]=splitPair.map(asYear),top=Math.max(.1,Math.ceil(d3.max(changeRows.flatMap(o=>o.v)) * 10)/10||0);
 let sorted=changeRows.slice().sort((a,b)=>(ordering=='size'?Math.abs(b.d)-Math.abs(a.d):ordering=='up'?b.d-a.d:a.d-b.d)||b.n[1]-a.n[1]||b.n[0]-a.n[0]);
 html('changes','<div class="sorts">'+join([['size','변화 폭순'],['up','증가순'],['down','감소순']],([v,n])=>'<button data-sort="'+v+'" aria-pressed="'+(ordering==v)+'">'+n+'</button>')+'</div><div class="dumb head"><span>담론</span><span class="scale"><span>0%</span><span>'+Math.round(top*100)+'%</span></span><span class="first">'+a+'</span><span class="second">'+b+'</span><span>증감</span></div>'+
 join(sorted,({k,n,v,d})=>{
  let [x,y]=v.map(z=>100*z/top);
  let bridge=d==null?'':'<i class="bridge" style="left:'+Math.min(x,y)+'%;width:'+Math.abs(y-x)+'%;--slope:'+(d<0?'270':'90')+'deg"></i>';
  return '<button class="dumb" data-compare-topic="'+k+'"><span>'+T[k][0]+'</span><span class="rail">'+bridge+join(v,(r,i)=>r==null?'':'<i class="comet '+(i?'second':'first')+'" style="left:'+([x,y][i])+'%"></i>')+'</span>'+join(v,(r,j)=>'<span class="'+(j?'second':'first')+'">'+(r==null?'—':pct(r,1))+'</span>')+'<span class="delta">'+pp(d)+'</span></button>'
 }));
 selectChange()
}
function selectChange(){
 const {k,n,v,d}=changeRows.find(r=>r.k==compareFocus);
 for(let el of id('changes').querySelectorAll('[data-compare-topic]'))el.setAttribute('aria-pressed',el.dataset.compareTopic==k);
 const prior=new Set(splitData[0].map(r=>r.id));let overlap=splitData[1].some(r=>prior.has(r.id));
 html('changeSummary',surveyScope()+'<h3>'+sw(k)+T[k][0]+'</h3><div class="changeValue">'+pp(d)+'</div>'+
 join(splitData,(g,i)=>'<button class="sampleLink '+(i?'second':'first')+'" data-samples="'+i+'" '+(!n[i]?'disabled':'')+'><span>'+asYear(splitPair[i])+'</span><span>'+fmt(n[i])+' / '+fmt(g.length)+'편</span><b>'+pct(n[i],g.length)+'</b></button>')+
 '<p>'+(d==null?'한쪽에 분석 가능한 설명문이 없습니다. 시기 또는 탐색 조건을 바꿔 보세요.':'담론을 선택하고 시기별 편수를 누르면 해당 작품을 볼 수 있습니다.')+'</p><p>각 시기의 설명문 중 해당 담론을 언급한 비율입니다. 증감은 반올림 전 비율로 계산합니다. 기관별 공개량도 영향을 줍니다.'+(overlap?' 두 시기에 중복 작품이 있습니다.':'')+'</p>');
 pulse(id('changeSummary'))
}
function drawSplit(){
 if(!spatial)return;
 let edge=W*divider,mini=W<=800;
 for(let j of [0,1]){
  let col=j?'#ffa478':'#90baff',ox=mini?W*.5:W*(j?.75:.25)+W*(divider-.5)*.69,oy=H*.54;
  let rad=Math.max(35,Math.min(W*(mini?.4:.183),(H-(mini?330:216))*.405)),g=splitData[j].filter(r=>r.codes);
  ctx.save();ctx.beginPath();ctx.rect(j?edge:0,0,j?W-edge:edge,H);ctx.clip();
  ctx.fillStyle=j?'#100d0e':'#070d19';ctx.fillRect(0,0,W,H);
  const point=r=>[ox+r.mx*rad,oy+r.my*rad];
  for(let r of g){
   let [x,y]=point(r),on=has(r,compareFocus);
   star5(x,y,r===hover?.r?5:on?2.7:1.15,on?col:'#d3def7',on?.99:.35,on&&r.spark>.89);
   if((x>=edge)==Boolean(j))hits.push({x,y,r})
  }
  ctx.globalAlpha=1;
  if(!mini&&rad>175)K.forEach((k,i)=>{let a=i*twopi/15;ctx.save();ctx.translate(ox+(rad+25)*Math.sin(a),oy-(rad+25)*Math.cos(a));ctx.rotate(a+(i>3&&i<12?pi:0));txt(T[k][0],0,0,12,k==compareFocus?650:450,k==compareFocus?col:'#9da6bc');ctx.restore()});
  if(!g.length)txt('표시 가능한 작품 없음',ox,oy-32,14,520,'#fff');ctx.restore()
 }
}
function fitSourceKey(){
 const el=id('key3');if(el.hidden||tab!='map'||field.clientWidth<=800)return;
 const lead=$('.lead'),top=id('controls').offsetTop+lead.offsetTop+lead.offsetHeight;
 const floor=Math.min(...['mapHint','regionKey','sceneTools','quick'].map(k=>{
  let a=id(k);return a.hidden?Infinity:a.offsetTop+(k=='quick'?id('controls').offsetTop:0)
 }));
 const room=floor-top;
 el.style.top=(top+clamp3((room-134)/3,9,26))+'px';
 el.dataset.fit=Object.keys(S).length>6?(room>=128&&field.clientWidth>1000?'scroll':'mini'):room>=164?'full':room>=115?'tight':room>=85?'pair':'mini';
 el.style.setProperty('--keyHeight',Math.max(68,room-42)+'px');
 if(room<51){el.style.top='auto';el.dataset.fit='corner'}
}
function watchSourceKey(){
 const ro=new ResizeObserver(fitSourceKey);
 for(let el of [field,$('.lead'),id('regionKey'),id('sceneTools'),id('mapHint')])ro.observe(el)
}
function tools3(){syncRegions();hints();
 id('sceneTools').hidden=!['land','xy'].includes(mode);id('key3').hidden=cameraColor!='source'||id('sceneTools').hidden
 let before=document.activeElement?.dataset?.camera;
 html('sceneTools',join([...(mode=='land'?[['areas','영역색',regions]]:[]),['color',cameraColor=='source'?'기관색 켬':'기관색',cameraColor=='source'],...(mode=='xy'?[['spin',orbiting?'회전 정지':'자동 회전',orbiting],['spread',showSpace?'겹침 분리':'원좌표',showSpace],['grid','좌표축',axesVisible()]]:[])],([k,t,v])=>'<button data-camera="'+k+'" '+(v===undefined?'':'aria-pressed="'+v+'"')+'>'+t+'</button>'))
 if(mode==='land'&&mine3){
  id('sceneTools').insertAdjacentHTML('beforeend',designControl());
  id('myPoint').onclick=toggleDesign
 }
 if(before)$('[data-camera="'+before+'"]')?.focus({preventScroll:true})
 if(!id('key3').hidden){
 html('key3',join(Object.keys(S),k=>'<button data-src3="'+k+'" class="'+(f.source==k?'active':'')+'"><i class="d" style="background:'+palette3[k]+'"></i>'+S[k]+'</button>')+'<select aria-label="표시 기관" style="border-left:3px solid '+(palette3[f.source]||'transparent')+'">'+choose('','전체 기관',f.source)+join(Object.entries(S),([k,v])=>choose(k,v,f.source))+'</select>');
  $('#key3 select').onchange=e=>setFilter('source',e.target.value);fitSourceKey()
 }
}
function control3(action){if(action=='areas'){endDawn();regions=!regions;if(regions){regionPoints=null;zones=[]}else{focusArea='';pulse(cv)}}
 if(action=='spin'){camGoal=null;focus3=null;orbiting=!orbiting;fly=null;deferOrbit3(0);cleanHover()}
 if(action=='spread'){showSpace=!showSpace;layout('axis')}
 if(action=='color'){cameraColor=cameraColor=='white'?'source':'white';pulse(cv)}
 if(action=='grid'){if(cloudMode())showGrid=!showGrid;else boxAxes=!boxAxes}

 tools3();requestPaint()
}
function setMode(m,kind='project'){
 if(m==mode&&kind=='project')return;
 if(m=='split')spatial=false;
 let was=mode;oldMode=was;filters(false);halt3(0);let keep=['xy','land'].includes(m)?focus3||lock:null;focus3=m=='xy'?keep:null;lock=m=='land'?keep:null;motion=null;mode=m;cleanHover();cam=rad3();mouse3.clear();
 d3.select(cv).interrupt().call(zoom.transform,d3.zoomIdentity);panel();layout(kind)
 if(anim)anim.forward=m=='xy'||was=='land'
}
// One scalar field per topic. Coordinates are independent of window size, pan and zoom.
const fieldSide=97,fieldR=40,fieldMid=48,fieldN=fieldSide*fieldSide;
const cut=d3.contours().size([fieldSide,fieldSide]).smooth(true);
const veil=document.createElement('canvas'),fog=veil.getContext('2d');
veil.width=veil.height=fieldSide*3;
let regions=new URLSearchParams(location.search).get('areas')!=='0',focusArea='',regionPoints=null,prevZones=[],fadeZones=0,zoneSpan=0,zoneMix=-1,zoneMark='',surface=[];
const blurField=(v,r)=>d3.blur2({data:v,width:fieldSide,height:fieldSide},r);
// Two passes of a chamfer distance transform allow islands to join and split in transit.
function distanceToEdge(v){
 const n=fieldSide,b=new Float32Array(fieldN);b.fill(15);blurField(v,1.42);
 for(let j=n+1;j<fieldN-n-1;j++){
  const h=v[j]-.60;
  const slope=Math.max(.001,.5*Math.hypot(v[j+1]-v[j-1],v[j+n]-v[j-n]));
  b[j]=Math.min(15,Math.abs(h)/slope)
 }
 for(let j=0;j<n;j++)b[j]=b[fieldN-j-1]=15;
 for(let step of [1,-1])for(let j=step==1?n+1:fieldN-n-2;j>n&&j<fieldN-n-1;j+=step){
  let p=j-n*step;
  b[j]=Math.min(b[j],b[j-step]+1,b[p]+1,b[p-1]+1.4142,b[p+1]+1.4142)
 }
 for(let j=0;j<fieldN;j++)if(v[j]<.60)b[j]*=-1
 blurField(b,.85);return b
}
function density(points){
 const N=fieldN,w=fieldSide,fields=K.map(()=>new Float32Array(N)),total=new Float32Array(N),sizes=K.map(()=>0);
 for(let r of points){
  let x=fieldMid+r.mx*fieldR,y=fieldMid+r.my*fieldR,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,p=j*w+i;
  if(i<0||j<0||i+1>=w||j+1>=w)continue;
  function add(g){g[p]+=(1-u)*(1-v);g[p+1]+=u*(1-v);g[p+w]+=(1-u)*v;g[p+w+1]+=u*v}
  add(total);for(let k of r.codes){let a=K.indexOf(k);add(fields[a]);sizes[a]++}
 }
 for(let values of [total,...fields])blurField(values,3.75)
 const peak=d3.max(total),weights=sizes.map(n=>1/Math.pow(n||1,.63));
 for(let j=0;j<N;j++){
  const rad=Math.hypot(j%w-fieldMid,Math.floor(j/w)-fieldMid)/fieldR;
  let max=.000001,opacity=peak?Math.min(1,total[j]/peak*21)*clamp3((1.11-rad)*17):0;
  for(let i=0;i<K.length;i++){let a=fields[i][j]*=weights[i];if(a>max)max=a}
  for(let i=0;i<K.length;i++)fields[i][j]*=opacity/max;
 }
 return fields.map((v,i)=>({n:sizes[i],color:T[K[i]][2],k:K[i],sdf:distanceToEdge(v)}))
}
function syncRegions(){
 const group=id('regionKey'),visible=mode=='land'&&regions;
 group.hidden=!visible;if(!visible)return;
 if(regionPoints!==pts){
  // If the user scrubs quickly, continue from the shape actually on screen.
  prevZones=zones.length&&surface.length?surface.map(z=>({sdf:z.sdf.slice(),n:z.n})):zones;
  zones=density(pts);regionPoints=pts;zoneMix=-1;fadeZones=performance.now();
  zoneSpan=reduce?0:prevZones.length?Math.min(1550,1720/speed):640;
 }
 const menu=id('regionSelect');
 menu.innerHTML=choose('','모든 담론',focusArea)+join(K,k=>choose(k,T[k][0]+'  ·  '+fmt(count(pts,k))+'편',focusArea));
 group.style.setProperty('--region',T[focusArea]?.[2]||'#fff');
}
function contourCurve(f){
 const path=new Path2D(),line=d3.line().curve(d3.curveBasisClosed).context(path);
 for(const poly of cut.contour(f,0).coordinates)for(const ring of poly){
  if(ring.length<7)continue;
  const step=Math.max(1,Math.floor((ring.length-1)/Math.ceil((ring.length-1)/3)));
  const knots=[];for(let i=0;i<ring.length-1;i+=step)knots.push(ring[i]);
  line(knots);path.closePath()
 }
 return path
}
// Keep the colour field separate from the folds. Only the former lives in data space.
// Reconstruct the field with a cubic B-spline and shade each visible device pixel.
let rays=null,gpuTried=false,lightVersion=0;
function createRays(capture=false){
 const canvas=document.createElement('canvas'),g=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
 if(!g)return null;
 const pr=g.createProgram();
 function stage(type,source){
  let sh=g.createShader(type);g.shaderSource(sh,'#version 300 es\n'+source);g.compileShader(sh);
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
  g.attachShader(pr,sh);g.deleteShader(sh)
 }
 stage(g.VERTEX_SHADER,`precision highp float;
 uniform vec2 size,origin;uniform float side;out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=vec4(((origin+uv*side)/size*2.-1.)*vec2(1,-1),0,1);
 }`);
 stage(g.FRAGMENT_SHADER,`precision highp float;
 in vec2 uv;uniform sampler2D light;uniform float grid,wind;out vec4 color;
 vec3 smoothLight(vec2 st){
  vec2 p=st*grid-.5,f=fract(p),h=1.-f;
  vec2 a=h*h*h/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d;
  vec2 s=a+b,t=c+d;
  vec2 l=(floor(p)-.5+b/s)/grid,r=(floor(p)+1.5+d/t)/grid;
  return mix(mix(texture(light,l).rgb,texture(light,vec2(r.x,l.y)).rgb,t.x),
             mix(texture(light,vec2(l.x,r.y)).rgb,texture(light,r).rgb,t.x),t.y);
 }
 float fold(float phase){return sin(phase)*(1.-smoothstep(.9,3.1,fwidth(phase)));}
 void main(){
  float x=uv.x,y=uv.y;
  // Advect only the curtain texture. Leave density samples and contours fixed at uv.
  float a=sin(7.2*y+4.3*x-.46*wind),b=sin(11.*x-4.9*y+.33*wind);
  float sway=.0078*a+.0036*b+.0017*sin(17.*y+12.*x-.63*wind);
  float u=x+.026*sin(6.*y+5.*x)+.008*sin(13.*y+14.*x)+.105*y;
  float v=u+.0025*sin(29.*x-8.*y)+.0013*cos(73.*u+9.*y);
  // Short wavelengths move less, so fine threads never sparkle or strobe.
  float broad=.80+.145*sin((u+sway)*49.+y*5.)+.10*sin((u+.84*sway)*115.+1.5*y)+.068*fold((v+.76*sway)*227.);
  float fine=.78+.119*fold((v+.67*sway)*301.+.72*sin(151.*u))+.092*fold(v*832.+y*1.4+245.*sway)+.071*fold(u*1563.-y*6.+180.*sway)+.052*fold(v*2833.+1.4*sin(y*9.)+90.*sway)+.033*fold(v*5210.+8.*y)+.021*fold(u*10071.-5.*y);
  float silk=1.+.057*sin(19.*u+7.*y-.51*wind+.75*b);
  vec3 lit=smoothLight(uv)*min(1.12,1.22*broad*fine*silk);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  color=vec4(lit+grain/255.,1.);
 }`);
 g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));
 g.useProgram(pr);
 const loc=k=>g.getUniformLocation(pr,k),tex=g.createTexture();
 g.bindTexture(g.TEXTURE_2D,tex);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 for(let key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.LINEAR);
 for(let key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
 g.uniform1f(loc('grid'),veil.width);const origin=loc('origin'),sideLoc=loc('side'),sizeLoc=loc('size'),windLoc=loc('wind');
 // Cinema uses its own timeline, including when paused or scrubbing.
 let plateSource;
 if(capture)return (source,n,time)=>{
  if(g.isContextLost())return source;
  if(canvas.width!==n){canvas.width=canvas.height=n;g.viewport(0,0,n,n)}
  if(plateSource!==source){
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source);plateSource=source
  }
  g.uniform1f(windLoc,time);g.uniform2f(origin,0,0);g.uniform1f(sideLoc,n);g.uniform2f(sizeLoc,n,n);
  g.drawArrays(g.TRIANGLE_STRIP,0,4);
  return canvas
 };
 canvas.addEventListener('webglcontextlost',()=>{canvas.remove();rays=null;requestPaint()});
 let last=[],version=-1;
 return {canvas,show(x,y,side,time){
  if(last[0]===x&&last[1]===y&&last[2]===side&&last[3]===cv.width&&last[4]===cv.height&&version===lightVersion&&last[5]===time)return;
  if(canvas.width!==cv.width||canvas.height!==cv.height){
   canvas.width=cv.width;canvas.height=cv.height;g.viewport(0,0,canvas.width,canvas.height)
  }
  if(version!==lightVersion){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,veil);version=lightVersion}
  g.uniform1f(windLoc,time);g.uniform2f(origin,x*dpr,y*dpr);g.uniform1f(sideLoc,side*dpr);g.uniform2f(sizeLoc,canvas.width,canvas.height);
  g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLE_STRIP,0,4);
  last=[x,y,side,cv.width,cv.height,time]
 }}
}
// Canvas fallback shades a viewport-sized layer with continuous colour stops, never a stretched grain tile.
function canvasRays(){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 return {canvas,show(x,y,side,time){
  if(canvas.width!==cv.width||canvas.height!==cv.height){canvas.width=cv.width;canvas.height=cv.height}
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.imageSmoothingQuality='high';c.drawImage(veil,x,y,side,side);
  const tilt=.10+.012*Math.sin(time*.39);
  const grad=c.createLinearGradient(x,y,x+side*.99,y+side*tilt);
  for(let j=0;j<=700;j++){
   const u=j/700,s=.008*Math.sin(7*u-time*.46)+.0036*Math.sin(11*u+time*.33);
   const v=.72+.12*Math.sin(51*(u+s))+.08*Math.sin(116*u+95*s)+.08*Math.sin(303*u+200*s)+.07*Math.sin(836*u+245*s)+.055*Math.sin(1543*u+180*s);
   grad.addColorStop(u,'rgba(0,0,0,'+clamp3(v)+')')
  }
  c.globalCompositeOperation='destination-in';c.fillStyle=grad;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'
 }}
}
// Redraw only the light layer between map events. Keep one continuous phase across years.
let breezeFrame=0,breezeTime=0,breezeLast=0,breezeBox;
function breezeVisible(){
 return !reduce&&!document.hidden&&tab==='map'&&mode==='land'&&regions&&!film&&rays&&!rays.canvas.hidden&&display>0
}
function resumeBreeze(){
 if(!breezeFrame&&breezeVisible()){
  breezeLast=performance.now();
  breezeFrame=requestAnimationFrame(moveBreeze)
 }
}
function moveBreeze(now){
 breezeFrame=0;
 if(!breezeVisible())return;
 const dt=now-breezeLast;
 if(dt>=(rays.cpu?49:32)){
  breezeTime+=Math.min(dt,100)*.001;
  breezeLast=now;
  rays.show(...breezeBox,breezeTime)
 }
 breezeFrame=requestAnimationFrame(moveBreeze)
}
document.addEventListener('visibilitychange',resumeBreeze);
function shadeRays(x,y,side,opacity){
 if(!rays){
  if(!gpuTried){gpuTried=true;try{rays=createRays()}catch(e){console.warn(e)}}
  if(!rays)rays={...canvasRays(),cpu:true};
  rays.canvas.id='aurora';rays.canvas.setAttribute('aria-hidden','true');field.insertBefore(rays.canvas,cv)
 }
 rays.canvas.hidden=false;rays.canvas.style.opacity=opacity;
 breezeBox=[x,y,side];
 rays.show(x,y,side,breezeTime);
 resumeBreeze()
}
// Reveal the 15 density fields clockwise after the last entering star.
let dawn=0;
function endDawn(){
 if(!dawn)return;
 dawn=0;zoneMark=null;
 for(const z of surface)z.illumination=1
}
function buildGlow(mark,fields=surface,target=fog){

 const w=fieldSide,sz=veil.width,total=sz*sz,light=new Float32Array(total*3),img=fog.createImageData(sz,sz);
 for(const z of fields){
  if(!z.n||z.illumination===0)continue;
  let f=z.sdf,{r,g,b}=d3.rgb(z.color),a=(z.illumination??1)*(mark?(mark===z.k?1.48:.085):.86);
  const red=r*a,green=g*a,blue=b*a;
  for(let j=w+1;j<fieldN-w-1;j++){
   let d=f[j];if(d< -11)continue;
   const gx=f[j+1]-d,gy=f[j+w]-d,xy=f[j+w+1]-f[j+w]-gx;
   const base=((Math.floor(j/w)*3+1)*sz+(j%w)*3+1)*3;
   for(let fy=0;fy<3;fy++){
    const v=fy/3,step=(gx+xy*v)/3;let h=d+gy*v,p=base+fy*sz*3;
    for(let fx=0;fx<3;fx++,p+=3,h+=step){
     let q=h*h,glow=.24/(1+q*1.12)+.14/(1+q*.082)+.105/(1+q*.024);
     glow+=clamp3(.5+h*.85)*(.076+.033/(1+.2*(h-4)*(h-4)));
     glow*=clamp3((h+10)*.32);light[p]+=red*glow;light[p+1]+=green*glow;light[p+2]+=blue*glow
    }
   }
  }
 }
 const p=img.data;
 // Integrate the light upward to create a translucent curtain instead of a flat fill.
 for(let y=sz-1;y>=0;y--)for(let x=0;x<sz;x++){
  let i=y*sz+x,b=i*3;
  for(let m=0;m<3;m++){
   let h=light[b+m],v=y<sz-1?light[b+m+sz*3]:0;
   light[b+m]=h*.053+v*.947;
   let col=h*.60+light[b+m]*.48;
   p[i*4+m]=col/(1+col*.0063)
  }
  let low=Math.min(p[i*4],p[i*4+1],p[i*4+2]);for(let m=0;m<3;m++)p[i*4+m]=Math.max(0,p[i*4+m]*1.24-low*.51);p[i*4+3]=255*clamp3((1.145-Math.hypot(x+.5-sz/2,y+.5-sz/2)/(3*fieldR))*10)
 }
 target.putImageData(img,0,0)
 if(target===fog)lightVersion++;
}
function drawRegions(now,amt,mark){
 if(dawn===-1){
  if(anim?.kind==='boot')return;
  dawn=now+120
 }
 if(dawn>now){requestPaint();return}
 const t=zoneSpan?clamp3((now-fadeZones)/zoneSpan):1,u=.5-.5*Math.cos(t*Math.PI),start=!prevZones.length;
 if(t<1)requestPaint();
 const mix=start?1:u;
 if(zoneMix!==mix){
  surface=zones.map((z,i)=>{
   let from=prevZones[i],sdf=z.sdf;
   if(from&&mix<1){
    sdf=new Float32Array(fieldN);for(let j=0;j<fieldN;j++)sdf[j]=from.sdf[j]+(z.sdf[j]-from.sdf[j])*mix;
   }
   let n=z.n||(mix<1?from?.n:0);
   return {sdf,n,k:z.k,color:z.color,path:n?contourCurve(sdf):null}
  });
  zoneMix=mix;zoneMark=null;
 }
 if(dawn){
  let elapsed=now-dawn;
  surface.forEach((z,i)=>{z.illumination=d3.easeCubicInOut(clamp3((elapsed-i*120)/860))});
  zoneMark=null;
  if(elapsed>=(surface.length-1)*120+860){endDawn();finishIntro()}else requestPaint()
 }
 if(mark!==zoneMark){buildGlow(mark);zoneMark=mark}
 const alpha=amt*(start?u:1),unit=rx*tr.k/fieldR,side=unit*fieldSide;
 shadeRays(X(0)-side/2,Y(0)-side/2,side,alpha*(constellation ? .32 : 1)*(mark?.97:.88)*(1-.43*clamp3(Math.log2(tr.k)*.52)));
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(X(0)-side/2,Y(0)-side/2);

 ctx.globalCompositeOperation='lighter';ctx.scale(unit,unit);ctx.lineJoin='round';ctx.lineCap='round';
 for(let z of surface){
  if(!z.path)continue;
  let weight=alpha*(z.illumination??1)*(mark?mark===z.k?1.6:.07:1);
  ctx.globalAlpha=weight*.028;ctx.fillStyle=z.color;ctx.fill(z.path,'evenodd');
  ctx.strokeStyle=z.color;ctx.lineWidth=1.08/unit;ctx.globalAlpha=weight*.175;ctx.stroke(z.path)
 }
 ctx.restore()
}

function mountRegions(){
 let bar=document.createElement('div');bar.id='regionKey';bar.hidden=true;
 bar.innerHTML='<i></i><select id="regionSelect" aria-label="강조할 담론 영역"></select>';
 field.appendChild(bar);
 id('regionSelect').onchange=e=>{endDawn();focusArea=e.target.value;syncRegions();requestPaint()}
}

function begin5(){mountRegions();let hint=document.createElement('div');hint.id='mapHint';hint.hidden=true;field.appendChild(hint);watchSourceKey();
 for(let r of [...all,...targets]){r.spark=r.source=='target'?.4:(parseInt(r.uid,16)%65521)/65521}
 for(let group of d3.group(all.filter(r=>r.codes),r=>r.codes).values())group.forEach((r,i)=>r.partner=group[(i+1)%group.length].uid)
 mountStudy();mountCinema();
 id('slider').min=23;id('slider').max=77;id('slider').oninput=e=>{divider=+e.target.value/100;requestPaint()}
 id('speed').onclick=()=>{speed=speed==1?1.5:speed==1.5?.5:1;id('speed').textContent=speed+'×';if(play){stop();play=setInterval(tick,2100/speed);playLabel()}}
 id('dismiss').onclick=id('applyFilter').onclick=()=>{filters(false);id('filters').focus()}
 document.addEventListener('pointerdown',e=>{if(!id('filterbody').hidden&&!e.target.closest('#controls'))filters(false);if(e.target===cv){anim=null;stop();requestPaint()}})
 cv.addEventListener('wheel',()=>{anim=null;stop()},{passive:true})
 document.addEventListener('keydown',e=>{
 if(e.key=='Escape'&&!e.defaultPrevented){if(id('drawer').hidden&&id('filterbody').hidden&&!id('finder').open)unthread(true);if(!id('filterbody').hidden)id('filters').focus();filters(false);if(id('drawer').hidden)stop()}
 if(tab!='map'||!id('drawer').hidden||id('finder').open||e.target.closest('input,select,button'))return
 if(e.code=='Space'&&mode!='split'){e.preventDefault();auto()}
 if(mode!='split'&&(e.key=='['||e.key==']')){stop();tick(e.key=='['?-1:1)}
 if(mode!='xy'&&e.target==cv){
 let delta={ArrowRight:[-58,0],ArrowLeft:[58,0],ArrowUp:[0,58],ArrowDown:[0,-58]}[e.key];
 if(delta){d3.select(cv).call(zoom.translateBy,...delta.map(v=>v/tr.k));e.preventDefault()}
 if(e.key=='+')id('plus').click();if(e.key=='-')id('minus').click();if(e.key=='Home')id('home').click()
 }
 })
}
function returnMap(){
 document.body.classList.add('onmap');tab='map';id('other').hidden=true;id('mapPage').hidden=false;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('current',b.dataset.go==tab));size()
}

function hit(x,y){
 if(mine3&&mineVisible){
  for(const t of hits){
   if(!t.r?.localDesign)continue;
   if(t.w?Math.abs(x-t.x)<t.w/2&&Math.abs(y-t.y)<12:Math.hypot(x-t.x,y-t.y)<9)return t
  }
 }
 if(constellation){const point=threadHit(x,y);if(point)return point}
 let best=10,found=null;
 for(let t of hits){
 let dx=x-t.x,dy=y-t.y;
 if(t.k){let a=t.ang||0;if(t.len?Math.abs(dx*Math.cos(a)+dy*Math.sin(a))<t.len/2+5&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<11:Math.hypot(dx,dy)<t.ring)return t;continue}
 if(t.w&&Math.abs(dx)<t.w/2&&Math.abs(dy)<12)return t;
 let k=Math.hypot(dx,dy);if(t.pin&&k<13)return t;if(k<=best){best=k;found=t}}
 return found
}
// A single index of small WebP files, keyed by the catalogue UID.
// Reuse URLs for adjacent points. Only decode previews that are actually used.
let previewBytes,previewTask;
const previewOffsets=new Map(),previewURLs=new Map();
function primePreviews(){
 if(previewTask||location.protocol==='file:'||navigator.connection?.saveData)return;
 previewTask=fetch('./previews.bin',{priority:'low'}).then(async response=>{
  if(!response.ok)throw Error('No preview pack');
  const bytes=await response.arrayBuffer(),view=new DataView(bytes);
  if(view.getUint32(0)!==0x44415431)throw Error('Unknown preview pack');
  const n=view.getUint32(4,true);
  let off=8+n*8;
  for(let i=0;i<n;i++){
   const uid=view.getUint32(8+8*i,true),len=view.getUint32(12+8*i,true);
   if(off+len>bytes.byteLength)throw Error('Short preview pack');
   previewOffsets.set(uid,[off,len]);off+=len
  }
  previewBytes=bytes
 }).catch(()=>previewOffsets.clear())
}
function previewBlob(r){
 const loc=previewOffsets.get(parseInt(r.uid,16));
 if(!previewBytes||!loc)return;
 const [off,len]=loc;
 return new Blob([new Uint8Array(previewBytes,off,len)],{type:'image/webp'})
}
function previewURL(r){
 if(!previewBytes)return;
 const key=r.uid,cached=previewURLs.get(key);
 if(cached){previewURLs.delete(key);previewURLs.set(key,cached);return cached}
 const blob=previewBlob(r);
 if(!blob)return;
 const url=URL.createObjectURL(blob);
 previewURLs.set(key,url);
 if(previewURLs.size>96){
  const oldest=previewURLs.keys().next().value;
  URL.revokeObjectURL(previewURLs.get(oldest));previewURLs.delete(oldest)
 }
 return url
}
function showPreview(host,r,asButton=false){
 if(!r?.cover||r.source==='target')return;
 const item=document.createElement(asButton?'button':'span'),photo=new Image();
 item.dataset.preview=r.uid;
 item.className='workPreview';
 if(asButton){
  item.type='button';item.dataset.peergo=r.uid;
  item.setAttribute('aria-label',r.title+' · 이 작품을 기준으로 보기')
 }else item.setAttribute('aria-hidden','true');
 photo.alt='';photo.referrerPolicy='no-referrer';photo.decoding='sync';
 item.append(photo);host.prepend(item);
 const current=()=>item.isConnected&&!item.closest('[hidden]');
 const remote=()=>{
  if(current()&&!photo.hasAttribute('src'))photo.src=r.cover
 };
 photo.onload=()=>item.classList.add('loaded');
 photo.onerror=()=>{
  if(!current())return;
  if(photo.src.startsWith('blob:')){photo.src=r.cover;return}
  item.remove()
 };
 const url=previewURL(r);
 if(url){photo.src=url;return}
 // The visitor can hover before the pack arrives. Keep the caption usable
 // immediately and only request an external image for a stable selection.
 if(previewTask&&!previewBytes)previewTask.then(()=>{
  if(!current()||photo.naturalWidth)return;
  const local=previewURL(r);
  if(local)photo.src=local
 });
 setTimeout(remote,navigator.connection?.saveData?420:180)
}
// A single floating image for result lists. The modal search dialog has its
// own top layer, so previews of search hits must be mounted inside it.
function setupRowPreview(){
 const peek=document.createElement('div'),finder=id('finder');
 peek.id='rowPreview';peek.setAttribute('aria-hidden','true');
 const selector='.result[data-work],.matchList [data-work],.probe.extra [data-work]';
 let row=null;
 function hide(){
  if(!row)return;
  row=null;peek.remove();peek.replaceChildren()
 }
 function show(next,x){
  if(!next){hide();return}
  const panel=next.closest('#drawer,dialog');
  if(next===row&&(panel||x==null))return;
  if(next!==row){
   hide();
   const r=by[next.dataset.work];
   if(!r?.cover||r.source==='target')return;
   row=next;
   (panel===finder?finder:document.body).append(peek);
   showPreview(peek,r)
  }
  const box=row.getBoundingClientRect(),w=peek.offsetWidth,h=peek.offsetHeight;
  const pad=12,gap=18,right=document.documentElement.clientWidth-w-pad;
  // Use the drawer's final position even while it is sliding into view.
  const edge=panel===finder?finder.getBoundingClientRect():panel&&{left:innerWidth-panel.offsetWidth,right:innerWidth};
  let left,top;
  if(edge&&(edge.left>=pad+w+gap||edge.right+gap<=right)){
   left=edge.left>=pad+w+gap?edge.left-gap-w:edge.right+gap;
   top=box.top+(box.height-h)/2
  }else{
   // In the index, leave the entire current row readable.
   left=(x??(box.left+box.width/2))-w/2;
   top=box.top>=h+gap+pad||box.top>innerHeight-box.bottom?box.top-h-gap:box.bottom+gap
  }
  peek.style.left=Math.round(clamp3(left,pad,right))+'px';
  peek.style.top=Math.round(clamp3(top,pad,innerHeight-h-pad))+'px'
 }
 function over(e){
  if(e.pointerType==='touch'||e.buttons)return;
  // The small stars have their own discourse tooltip.
  show(e.target.closest('.constellation')?null:e.target.closest(selector),e.clientX)
 }
 for(const root of [id('other'),id('drawer'),finder]){
  root.addEventListener('pointerover',over);
  root.addEventListener('pointermove',over)
 }
 document.addEventListener('pointerout',e=>{if(row&&!row.contains(e.relatedTarget))hide()});
 document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show(e.target.matches(selector)?e.target:null)});
 document.addEventListener('focusout',hide);
 document.addEventListener('pointerdown',hide,true);
 document.addEventListener('click',hide,true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()},true);
 document.addEventListener('input',hide);
 document.addEventListener('scroll',hide,true);
 finder.addEventListener('close',hide);
 window.addEventListener('blur',hide);
 window.addEventListener('resize',hide)
}

function placeTip(t,x,y){
 const w=t.offsetWidth,h=t.offsetHeight,pad=10,dx=19;
 const left=x+dx+w<=W-pad?x+dx:x>=w+dx+pad?x-w-dx:clamp3(x-w/2,pad,W-w-pad);
 const side=left>x||left+w<x;
 const top=side?y-h*.48:y>h+24?y-h-16:y+16;
 t.style.left=Math.round(left)+'px';
 t.style.top=Math.round(clamp3(top,pad,H-h-pad))+'px'
}


function move(e){
 if(e.buttons||!D||mouse3.size||flatGoal||camGoal)return;
 const [x,y]=d3.pointer(e,cv),h=hit(x,y),t=id('tip');
 if(mode=='xy'&&orbiting&&h?.r)deferOrbit3();
 const changed=h?.r!==hover?.r||h?.k!==hover?.k;
 if(changed){hover=h;topicHover=h?.k||'';requestPaint()}
 cv.style.cursor=h?'pointer':'grab';
 if(!h){t.hidden=true;return}
 if(changed||t.hidden){
  const r=h.r;
  const content=r?'<b>'+esc(r.title)+'</b><small>'+esc(part(r))+'</small>'+((mode=='xy'?cam.k:tr.k)>=1.3&&r.subtags?'<small>'+Object.keys(r.subtags).slice(0,3).map(t=>D.branches[t][0]).join(' · ')+'</small>':'')+(mode=='land'&&regions?'<small>'+[...r.codes].map(k=>T[k][0]).join(' · ')+'</small>':'')+(mode=='xy'&&h.raw?'<small>'+(spaceMode()?spaceValue(h.raw):h.raw.map((v,i)=>(curve=='PCA'?'PC'+(i+1):trio()[i])+' '+(curve=='PCA'?v.toFixed(2):v>0?'있음':'없음')).join('　'))+'</small>':''):'<b>'+T[h.k][0]+'</b><small>'+count(valid,h.k)+'편 · '+pct(count(valid,h.k),valid.length)+'</small>';
  t.innerHTML='<div class="tipWords">'+content+threadTip(r)+'</div>';
  if(r)showPreview(t,r);
  t.hidden=false
 }
 placeTip(t,x,y)
}
function cleanHover(){hover=null;topicHover='';id('tip').hidden=true;requestPaint()}
// Keep input targets separate from rendered transforms. Use elapsed time for similar
// response on 60 Hz and high refresh displays. The D3 target preserves its cursor anchor.
let flatGoal=null,flatTime=0,flatTau=25,camGoal=null,camTau=30,camTime=0,panSample=null;
function followStep(elapsed,tau){return reduce?1:1-Math.exp(-clamp3(elapsed,1,48)/tau)}
function beginFlat(e){
 cleanHover();panSample=null
}
function setFlat(e){
 let ev=e.sourceEvent,now=performance.now(),t=e.transform;
 if(reduce||!ev||!['mousemove','touchmove','wheel'].includes(ev.type)){
  tr=t;flatGoal=null;requestPaint();return
 }
 if(!flatGoal)flatTime=now-10;
 if(ev.type=='mousemove'||ev.type=='touchmove'&&ev.touches.length==1){
  if(panSample){
   let dt=Math.max(7,now-panSample.t);
   panSample.vx=.54*panSample.vx+.46*(t.x-panSample.x)/dt;
   panSample.vy=.54*panSample.vy+.46*(t.y-panSample.y)/dt
  }else panSample={vx:0,vy:0};
  Object.assign(panSample,{t:now,x:t.x,y:t.y})
 }else panSample=null;
 flatTau=ev.type=='wheel'?78:ev.type=='touchmove'?19:21;
 flatGoal=t;requestPaint()
}
function endFlat(e){
 let p=panSample;panSample=null;
 if(!p||reduce||!flatGoal||!['mouseup','touchend'].includes(e.sourceEvent?.type)||performance.now()-p.t>55)return;
 let length=Math.hypot(p.vx,p.vy);if(length<.12)return;
 let dt=Math.min(60,87/length);
 flatGoal=flatGoal.translate(p.vx*dt/flatGoal.k,p.vy*dt/flatGoal.k);
 flatTau=70;requestPaint()
}
function frameFlat(t){
 if(!flatGoal)return;
 const f=followStep(t-flatTime,flatTau),g=flatGoal;flatTime=t;
 let dx=g.x-tr.x,dy=g.y-tr.y,dk=g.k-tr.k;
 if(Math.abs(dx)+Math.abs(dy)+Math.abs(dk)*W<.18||reduce){
  tr=g;flatGoal=null;
  if(d3.zoomTransform(cv)!==tr)d3.select(cv).call(zoom.transform,tr)
 }else{
  tr=d3.zoomIdentity.translate(tr.x+dx*f,tr.y+dy*f).scale(tr.k+dk*f);requestPaint()
 }
}
function stopFlat(){
 d3.select(cv).interrupt();panSample=null;
 if(flatGoal){flatGoal=null;d3.select(cv).call(zoom.transform,tr)}
}
function cameraTarget(tau){
 if(!camGoal){camTime=performance.now()-10;camGoal={...cam}}
 camTau=tau;requestPaint();return camGoal
}
function cameraUnits(g){return eye3().unit*g.k/cam.k}
function shiftView(g,x,y){
 let sy=Math.sin(g.yaw),cy=Math.cos(g.yaw),sp=Math.sin(g.pitch);
 g.x+=-x*cy+y*sp*sy;g.y+=y*Math.cos(g.pitch);g.z+=-x*sy-y*sp*cy;
}
function focusZoom(g,scale,x,y){
 const old=cameraUnits(g);g.k=clamp3(scale,.38,13);
 const d=1/cameraUnits(g)-1/old;
 shiftView(g,(x-cx)*d,(y-cy)*d)
}
function frameCamera(t){
 if(!camGoal)return;
 const f=followStep(t-camTime,camTau),g=camGoal;camTime=t;
 // Interpolate reciprocal magnification with the camera origin so the anchor stays fixed.
 let delta=0;
 for(let k of ['x','y','z','yaw','pitch']){let d=g[k]-cam[k];cam[k]+=f*d;delta+=Math.abs(d)}
 delta+=Math.abs(g.k-cam.k);
 cam.k=1/((1-f)/cam.k+f/g.k);
 if(reduce||delta<.00017){Object.assign(cam,g);camGoal=null}
 else requestPaint()
}
function zoomFlat(factor){
 let g=flatGoal||tr;
 const next=clamp3(g.k*factor,.65,18);
 zoomTo(next,g.invertX(cx),g.invertY(cy))
}
function zoomTo(k,x=cx,y=cy){
 stopFlat();let sel=d3.select(cv),to=d3.zoomIdentity.translate(cx,cy).scale(k).translate(-x,-y);
 if(reduce)sel.call(zoom.transform,to);
 else sel.transition().duration(460).ease(d3.easeCubicOut).call(zoom.transform,to,[cx,cy])
}
function startMap(){
 primePreviews();setupRowPreview();
 // Respect direct input, including an early pause, year pick, zoom or filter.
 for(const event of ['pointerdown','keydown','wheel','click','change'])document.addEventListener(event,cancelIntroPlay,{capture:true,passive:true,once:true});
 input3();zoom=d3.zoom().touchable(()=>true).filter(e=>mode!='xy'&&mode!='split'&&(!e.ctrlKey||e.type=='wheel')&&!e.button).scaleExtent([.65,18]).wheelDelta(e=>-clamp3(e.deltaY*(e.deltaMode?22:1),-290,290)*(e.ctrlKey?.0101:.0021)).on('start',beginFlat).on('zoom',setFlat).on('end',endFlat);
 d3.select(cv).call(zoom).on('mousemove',move).on('mouseleave',cleanHover).on('click',e=>{if(mode=='xy'&&performance.now()<skipClick)return;let h=hit(...d3.pointer(e,cv));if(h?.locate){locateDesign();return}if(h?.r?.localDesign){go('personal');return}if(h?.r){if(mode=='xy'){halt3();focus3=h.r}else if(mode=='land')lock=h.r;cv.focus({preventScroll:true});details(h.r)}else if(h?.k)theme(h.k);else if(mode=='xy'||mode=='land'){focus3=lock=null;requestPaint()}});
 id('plus').onclick=()=>mode=='xy'?zoom3(1.4):zoomFlat(1.5);
 id('minus').onclick=()=>mode=='xy'?zoom3(1/1.4):zoomFlat(1/1.5);
 id('home').onclick=()=>{if(!constellation?.root.localDesign)unthread();lock=null;mode=='xy'?reset3():zoomTo(1)};id('play').onclick=auto;id('clear').onclick=reset;
 id('filters').onclick=()=>filters(id('filterbody').hidden);
 id('loading').hidden=true;begin5();size();boot=false;filtered('boot');new ResizeObserver(size).observe(field);
}
function reset(){compareFocus=netFocus='';focusArea='';focus3=null;lock=null;listQuery='';f=defaults();stop();combo='';filtered();mode=='xy'?reset3():zoomTo(1)}
function openMap(){returnMap()}
document.addEventListener('change',e=>{let d=e.target.dataset;if(d.select&&tab!='trend'){stop();setFilter(d.select,e.target.value)}if(d.axis){halt3(0);cam=rad3();let j=axes.indexOf(e.target.value);if(j>=0)axes[j]=axes[d.axis];axes[d.axis]=e.target.value;layout('axis')}});
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||!zoom)return;let d=b.dataset;
 if('year'in d){stop();setFilter('year',+d.year||'')}
 if(d.layer){if(d.layer=='mine'){lock=null;focus3=null}show[d.layer]=!show[d.layer];panel();paint()}
 if(d.mode)setMode(d.mode);if(d.curve){curve=d.curve;setMode('xy','axis')}
 if(d.relink){designLinked=true;refreshDesignLinks()}
 if(d.reset)reset();if(d.go)go(d.go);if(d.work)details(by[d.work]);if(d.theme)theme(d.theme);
});

let pinnedPreference=null;
function applyResearchView(){
 const on=/^(?:tag|core|both|miss)/.test(f.pool);
 if(on&&pinnedPreference===null){pinnedPreference=show.mine;show.mine=false}
 if(!on&&pinnedPreference!==null){show.mine=pinnedPreference;pinnedPreference=null}
}
let branchParent='G',branchHot='',branchState=null,branchLast=0;
const branchCodes=k=>Object.keys(D.branches).filter(t=>t[0]===k).sort((a,b)=>D.branches[b][2]-D.branches[a][2]);
const contrasts={G:['G6','G8'],H:['H0','H2'],E:['E0','E1'],F:['F0','F1'],N:['N0','N2'],T:['T1','T3'],M:['M0','M1'],K:['K0','K1'],L:['L0','L2'],J:['J0','J1'],B:['B0','B1'],D:['D2','D1'],C:['C0','C1'],A:['A0','A3'],I:['I0','I1']};
function indexBranches(){
 const probes=D.audit.probes;
 for(const k of K)probes['core'+k]={name:T[k][0]+' · 대표 기록',items:Object.fromEntries(all.filter(r=>r.main&&r.words&&r.codes.includes(k)).map(r=>[r.uid,r.evidence[k]||[]]))};
 for(const [t,[name]] of Object.entries(D.branches)){
  for(let prefix of ['tag','miss'])probes[prefix+t]={name:T[t[0]][0]+' · '+name+(prefix=='miss'?' · 새로 분류':''),items:{}}
 }
 probes.tagEmpty={name:'세부 분류 보류',items:{}};
 probes.tagNew={name:'기존 미분류에서 발견한 단서',items:{}};
 for(const r of all){
  if(!r.main||!r.words)continue;
  let entries=Object.entries(r.subtags||{});
  if(!entries.length)probes.tagEmpty.items[r.uid]=[];
  if(!D.audit.previous[r.uid][0]&&r.codes)probes.tagNew.items[r.uid]=Object.values(r.evidence).flat();
  for(const [t,words] of entries){
   probes['tag'+t].items[r.uid]=words;
   if(!D.audit.previous[r.uid][1].includes(t))probes['miss'+t].items[r.uid]=words
  }
 }
 for(const [k,[a,b]] of Object.entries(contrasts)){
  const A=probes['tag'+a],B=probes['tag'+b];
  let items={};
  for(let [uid,m] of Object.entries(A.items))if(B.items[uid])items[uid]=[...m,...B.items[uid]];
  probes['both'+k]={name:D.branches[a][0]+' · '+D.branches[b][0]+' 함께 검출',items}
 }
 const b=document.createElement('button');
 b.id='zoomBranch';b.title='세부 담론 확대';b.setAttribute('aria-label','세부 담론 확대');
 b.innerHTML='<span>세부 담론</span><svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" stroke-width="1.35" fill="none" aria-hidden="true"><path d="M5 12h4q3 0 3-3t4-3h2M9 12q3 0 3 3t4 3h2"/><circle cx="4" cy="12" r="1.65"/><circle cx="19" cy="6" r="1.65"/><circle cx="19" cy="18" r="1.65"/></svg>';
 id('zoom').prepend(b);
 b.onclick=()=>{if((mode=='xy'?cam.k:tr.k)>=1.34){openVisibleBranches();return}
 if(mode=='xy')zoom3(1.66/cam.k);else zoomFlat(1.66/tr.k)};
 const layer=document.createElement('div');layer.id='topicLayer';field.append(layer);
 layer.addEventListener('pointerover',e=>{let t=e.target.closest('[data-near]')?.dataset.near;if(t&&e.pointerType!='touch')setBranchHot(t)});
 layer.addEventListener('pointerleave',()=>setBranchHot(''));
 layer.addEventListener('focusin',e=>{if(e.target.dataset.near)setBranchHot(e.target.dataset.near)});
 layer.addEventListener('focusout',()=>setBranchHot(''));
}
function coverOf(r){
 if(r.source=='target')return '';
 if(!r.cover)return '<p class="coverFallback">미리보기 이미지가 없습니다. 기관 원문에서 작품을 확인해 주세요.</p>';
 return '<figure class="projectCover"><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer"><img referrerpolicy="no-referrer" decoding="async" src="'+esc(r.cover)+'" alt="'+esc(r.title)+' 작품 이미지"><span hidden>이미지를 불러올 수 없습니다. 기관 원문에서 보기</span></a><figcaption>'+esc(S[r.source])+' · '+r.year+'　'+esc(r.author)+'</figcaption></figure>'
}
document.addEventListener('error',e=>{
 const im=e.target;if(im?.matches?.('.projectCover img')){im.hidden=true;im.nextElementSibling.hidden=false}
},true);
function branchInfo(r){
 if(r.source==='target')return '';
 const previous=D.audit.previous[r.uid];
 if(!r.words){
  const hint=D.audit.titleHints[r.uid];
  return hint?.length?'<section class="workTopics"><h3>제목에서 찾은 단서</h3><p>'+hint.map(k=>T[k][0]).join(' · ')+'</p><p class="note">본문을 확인하지 못해 지도와 통계에서 제외했습니다.</p></section>':''
 }
 const parts=Object.entries(r.subtags);
 const inferred=[...Object.values(r.evidence),...Object.values(r.subtags)].some(values=>values.some(v=>v.startsWith('의미 추론')));
 const changed=previous&&(previous[0]!==r.codes||previous[1].length!==parts.length||previous[1].some(k=>!r.subtags[k]));
 const difference=(a,b,label)=>{const tags=a.filter(k=>!b.includes(k)).map(k=>k.length===1?T[k][0]:D.branches[k][0]);return tags.length?'<p>'+label+'　'+tags.join(' · ')+'</p>':''};
 const past=previous?[...previous[0],...previous[1]]:[],now=[...r.codes,...Object.keys(r.subtags)];
 const contrast=changed?'<details class="auditMore"><summary>문맥 규칙만 적용했을 때와 비교</summary>'+difference(now,past,'추가')+difference(past,now,'제외')+'</details>':'';
 const keyNote=inferred?'<p class="note">‘의미 추론’은 직접 일치하는 표현 없이 추가한 담론입니다. 백분율은 수집한 본문에서 가장 비슷한 문장이 있는 위치입니다. 앞쪽이 0%, 끝이 100%입니다.</p>':'';
 const sections=join(roleLabels,(name,i)=>{
  const group=parts.filter(([k])=>roleOf[k]===i);
  if(!group.length)return '';
  return '<h4>'+name+'</h4>'+join(group,([t,v])=>'<button data-topicdetail="'+t+'" style="--tone:'+T[t[0]][2]+'"><span>'+D.branches[t][0]+'<small>'+T[t[0]][0]+'</small></span><em>'+esc(v.join(' · '))+'</em></button>')
 });
 return '<section class="workTopics"><h3>설명문에서 찾은 세부 담론</h3>'+keyNote+
 (sections?sections+'<p class="note">세부 항목을 네 관점으로 나눴습니다. 항목을 누르면 같은 담론을 다루는 작품을 볼 수 있습니다. 여기서는 대표 관점에 한 번씩 표시하고, 근접성 비교에서는 여러 관점에 포함될 수 있습니다.</p>':'<p>세부 주제를 정할 근거가 부족합니다.</p>')+contrast+'</section>'
}
function branchDrawer(t,group=null){
 const [name,en,n,inside,ns,ny]=D.branches[t],parent=T[t[0]];
 const sample=group||all.filter(r=>r.main&&r.subtags?.[t]);
 const terms=[...new Set(sample.flatMap(r=>r.subtags[t]))].filter(a=>a&&!a.startsWith('의미 추론')).slice(0,8);
 drawer(parent[0]+'　/　'+parent[1],'<h2>'+name+'</h2><p>'+en+'</p><p>공개 설명·요약 '+fmt(D.branchStats.total[0])+'편 중 '+fmt(n)+'편 · '+pct(n,D.branchStats.total[0])+'<br>'+ns+'개 기관 · '+ny+'개 연도</p><p>직접 확인한 표현 예시　'+esc(terms.join(' · ')||'없음')+'</p><div class="actions"><button class="primary" data-readset="tag'+t+'">전체 '+fmt(n)+'편 색인</button><button class="secondary" data-mapbranch="'+t+'">지도에서 보기</button></div><p class="note">세부 항목을 확인한 작품에는 해당 대범주도 함께 표시합니다.</p><h3>'+(group?'지금 화면의 작품 '+sample.length+'편':'작품 예시')+'</h3>'+list(sample,group?sample.length:12))
}
function branchReport(){
 const [n,any,multi]=D.branchStats.total,[un,found]=D.branchStats.outside;
 const chooseTopic=join(K,k=>'<button data-branchparent="'+k+'" aria-pressed="'+(branchParent===k)+'" style="--tone:'+T[k][2]+'">'+T[k][0]+'</button>');
 return '<div class="report taxonomy"><h3>같은 담론 안에서 무엇이 다를까?</h3><p>공개 설명·요약 '+fmt(n)+'편을 '+Object.keys(D.branches).length+'개 세부 담론으로 분석했습니다. '+fmt(any)+'편에서 하나 이상, '+fmt(multi)+'편에서 둘 이상의 단서가 나왔습니다.</p>'+
 '<div class="topicChoices">'+chooseTopic+'</div><div id="branchTable">'+branchTable()+'</div>'+
 '<div class="branchNotes"><button data-readset="tagNew">이전 미분류에서 새로 찾은 '+fmt(Object.keys(D.audit.probes.tagNew.items).length)+'편</button><button data-readset="tagEmpty">세부 분류 보류 '+(n-any)+'편</button></div>'+
 '<p class="note">작품별 중복 분류를 허용합니다. 전체 건수는 공개 기록 11,715건 중 중복 269건과 설명이 없는 708편을 제외한 값입니다. 전시 주제와 설계 수법, 사회적 조건이 섞인 분류라서 출현 횟수를 설계의 의도나 완성도로 해석할 수 없습니다. 언어와 설명문 길이도 검출률에 영향을 줍니다.</p></div>'+
 '<details class="priorStudy"><summary>이전 분류 실험과 검증 기록</summary>'+splitTopics()+'</details>'
}
function branchTable(){
 const k=branchParent,[,name,total,covered,rest]=D.branchStats.coverage.find(a=>a[0]==k);
 const keys=branchCodes(k),max=D.branches[keys[0]][2];
 const [a,b]=contrasts[k],left=D.branches[a],right=D.branches[b],both=Object.keys(D.audit.probes['both'+k].items).length;
 return '<div class="topicHeading"><h3>'+name+' <small>'+T[k][1]+'</small></h3><button class="txlink" data-parentmap="'+k+'">이 분야 지도에서 확대</button></div><p>이 담론에 속한 '+fmt(total)+'편 중 '+fmt(covered)+'편에서 이 분야의 세부 담론을 확인했습니다. '+fmt(rest)+'편은 세부 판단을 보류했습니다.</p>'+
 '<p class="pairInsight">전체 설명문 중 '+left[2]+'편에서 ‘'+left[0]+'’, '+right[2]+'편에서 ‘'+right[0]+'’이 나타났습니다. '+(both?'<button data-readset="both'+k+'">두 담론이 겹치는 작품은 '+both+'편입니다.</button>':'두 담론이 겹치는 작품은 없습니다.')+'</p>'+
 '<p class="note">막대는 설명문 전체에서 찾은 편수입니다. 색이 있는 구간은 두 방식 모두 분류한 작품, 회색은 의미를 반영해 새로 찾은 작품입니다. 전체 또는 추가 편수를 누르면 작품과 분류 근거을 확인할 수 있습니다.</p>'+
 '<div class="topicNumbers" style="--tone:'+T[k][2]+'"><div class="topicRow topicHead"><span>세부 담론</span><span></span><span>전체</span><span>유지</span><span>추가</span></div>'+
 join(keys,t=>{const [l,en,n]=D.branches[t],parent=n-Object.keys(D.audit.probes['miss'+t].items).length;return '<div class="topicRow"><button data-topicdetail="'+t+'">'+l+'<small>'+en+'</small></button><button class="topicTrack" aria-label="'+l+' 분포" data-topicdetail="'+t+'"><i style="width:'+n*100/max+'%"><b style="width:'+parent*100/Math.max(1,n)+'%"></b></i></button><button data-readset="tag'+t+'" aria-label="'+l+' 전체 '+n+'편">'+fmt(n)+'</button><span>'+fmt(parent)+'</span><button data-readset="miss'+t+'" '+(n===parent?'disabled':'')+' aria-label="'+l+' 추가 '+(n-parent)+'편">'+fmt(n-parent)+'</button></div>'})+'</div>'
}
function mapBranch(t,parent=false){
 closeDrawer();stop();f=defaults();f.pool=(parent?'core':'tag')+t;focus3=lock=null;focusArea='';mode='land';
 d3.select(cv).interrupt().call(zoom.transform,d3.zoomIdentity);
 go('map');zoomTo(1.68)
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.branchparent){
  branchParent=d.branchparent;
  document.querySelectorAll('[data-branchparent]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  html('branchTable',branchTable());
 }
 if(d.mapbranch)mapBranch(d.mapbranch);
 if(d.parentmap)mapBranch(d.parentmap,true);
 if(d.topicdetail)branchDrawer(d.topicdetail);
 if(d.near&&branchState?.groups.has(d.near))branchDrawer(d.near,branchState.groups.get(d.near).map(a=>a.r));
})


// The map retains the original coordinates. Labels follow a member closest to the local centroid.
function setBranchHot(t){
 if(branchHot===t)return;branchHot=t;
 if(mode=='xy'&&orbiting)deferOrbit3(t?0:350);
 requestPaint()
}
function hideBranches(){
 const l=id('topicLayer');if(!l)return;
 if(l.childElementCount)l.replaceChildren();
 branchState=null;branchHot='';branchLast=0
}
function openVisibleBranches(){
 const groups=branchState?.groups;
 if(!groups||!groups.size){
  drawer('세부 담론','<h2>현재 화면에서 찾은 세부 담론</h2><p>표시할 세부 담론이 없습니다. 지도를 이동하거나 확대 범위를 바꿔 보세요.</p><button class="primary" data-probes="1">전체 세부 경향 보기</button>');return
 }
 const order=[...groups.keys()].sort((a,b)=>groups.get(b).length-groups.get(a).length);
 drawer('세부 담론','<h2>지금 보이는 작품들</h2><p>화면 안의 공개 작품 '+fmt(branchState.n)+'편에 나타난 세부 담론입니다. 한 작품은 여러 항목에 들어갑니다.</p><div class="btnlist">'+join(order,t=>'<button data-near="'+t+'">'+sw(t[0])+D.branches[t][0]+'<small>'+groups.get(t).length+'편</small></button>')+'</div>')
}
function semanticZoom(q,used,now,z){
 const layer=id('topicLayer'),small=W<=800;
 if(z<1.3||!q.length){hideBranches();return}
 if(branchState&&branchState.w===W&&branchState.h===H&&branchState.pts===pts&&branchState.curve===curve&&branchState.mode===mode&&now-branchLast<85&&!flatGoal&&!camGoal&&!mouse3.size&&Math.abs(z-branchState.z)<.01&&!anim&&!fly&&mode=='xy'&&orbiting)return;
 branchLast=now;
 const groups=new Map(),visible=q.filter(a=>!a.leaving&&a.opacity>.35&&a.x>=0&&a.y>=0&&a.x<=W&&a.y<=H);
 for(const a of visible)for(const tag of Object.keys(a.r.subtags||{})){
  if(!groups.has(tag))groups.set(tag,[]);groups.get(tag).push(a)
 }
 branchState={groups,w:W,h:H,n:visible.length,pts,mode,curve,z};
 const alpha=clamp3((z-1.3)/.27)*clamp3((3.3-z)/.65);
 layer.style.opacity=alpha;layer.style.pointerEvents='none';
 if(alpha<.08){layer.replaceChildren();branchHot='';return}
 const parent=f.pool.startsWith('core')?f.pool.slice(4):K.includes(f.topic)?f.topic:mode=='land'&&regions?focusArea:'';
 let shown=new Set(),blocked=used.slice(),counts={},available=[...groups.keys()].filter(t=>!parent||t[0]===parent);
 const prior=new Map([...layer.children].map(e=>[e.dataset.near,e]));
 const wanted=f.pool?.startsWith('tag')?f.pool.slice(3):'';
 function priority(t){
  let n=groups.get(t).length;
  return (t===wanted?10000:0)+(branchHot===t?20000:0)+
   Math.sqrt(n)*Math.pow((n+2)/(D.branches[t][2]+6),.8)*(prior.has(t)?1.17:1)*(focusArea===t[0]||f.topic===t[0]?3:1)
 }
 available.sort((a,b)=>priority(b)-priority(a));
 const left=small?8:Math.min(W*.31,Math.max(237,W*.19)),right=W-(small?43:85),top=small?(mode=='xy'?(curve=='X'?259:224):199):(mode=='xy'?148:106),bottom=H-(small?177:105);
 const limit=small?4:Math.min(11,Math.max(6,Math.floor(W*H/133000)));
 const room=(x,y,w)=>x-w/2>left&&x+w/2<right&&y>top&&y<bottom&&!blocked.some(([a,b,h,v])=>Math.abs(x-a)<(w+h)/2+14&&Math.abs(y-b)<(v+30)/2+15);
 for(const t of available){
  if(shown.size>=limit)break;
  if(!parent&&counts[t[0]]>=2&&t!==branchHot)continue;
  const g=groups.get(t),label=D.branches[t][0],n=g.length;
  if(n<2&&visible.length>36&&t!==wanted)continue;
  ctx.font=font(small?12:14,500);
  const w=Math.ceil(ctx.measureText(label).width)+42+String(n).length*8;
  const cx=d3.mean(g,a=>a.x),cy=d3.mean(g,a=>a.y);
  const old=prior.get(t),distance=a=>(a.x-cx)**2+(a.y-cy)**2;
  let best=null,score=Infinity;
  for(const a of g){
   let d=distance(a);
   if(a.r.uid===old?.dataset.anchor)d-=15500;
   if(d>=score)continue;
   const x=clamp3(a.x,left+w/2+1,right-w/2-1),y=a.y-24;
   if(Math.abs(a.x-x)>w*.36||!room(x,y,w))continue;
   best=[x,y,a];score=d
  }
  if(!best)continue;
  let [x,y,a]=best;
  let el=old;
  if(!el){
   el=document.createElement('button');el.dataset.near=t;el.className='localTopic';
   el.innerHTML='<span>'+label+'</span><b></b>';el.style.setProperty('--tone',T[t[0]][2]);layer.append(el)
  }
  if(el.lastChild.textContent!=n){el.lastChild.textContent=n;el.setAttribute('aria-label',label+' 화면 안 '+n+'편')}
  el.dataset.anchor=a.r.uid;el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)';
  el.style.setProperty('--offset',Math.round(a.x-x)+'px');el.title=T[t[0]][0]+' · '+D.branches[t][1];
  shown.add(t);counts[t[0]]=(counts[t[0]]||0)+1;blocked.push([x,y,w,28])
 }
 for(const [t,el] of prior)if(!shown.has(t)){el.remove();if(branchHot===t)branchHot=''}
}



// projects enter document frequencies, candidate sets, or tie breaks.
const peerAxes=[
 ['all','종합',''],
 ['issue','문제의식','H0 H1 H2 H3 H4 H6 H7 H8 F4 F6 K0 K1 K2 K3 K4 K5 K6 K7 K8 L0 L1 L2 L3 L4 L5 L6 J0 J1 J2 J3 J4 J5 J6 B3 D0 D5 D6 D11 C0 C1 C6 C7 C8 A2 A3 A4 A5 A6 I3'],
 ['action','건축적 조작','G0 G1 G2 G3 G4 G6 G7 G8 F3 T1 T2 T4 M0 M1 M2 M3 M4 M5 K3 L3 L4 J0 J1 J5 J6 I5'],
 ['use','프로그램','H5 H6 E0 E1 E2 E3 E4 E5 F0 B0 B1 B2 B4 B5 B6 D1 D2 D4 D5 D6 D8 D9 C2 C3 C4 C5 C6 A0 A1 I1 I2'],
 ['space','공간 구성','N0 N1 N2 N3 N4 T0 T3 T4 T5 T6 D1 D2 D3 D8 D9 D10 A0 A1 A2 I0 I1 I2 I3 I4 I5 L5'],
 ['reuse','기존 건축','G0 G1 G2 G3 G4 G5 G6 G7 G8 H0 H4 H8 J5 J6'],
 ['base','대범주','']
];
let peerIndex=null,peer=null,peerResize=null;
function createPeerIndex(){
 const entries=all.filter(r=>r.main&&r.words);
 const byTag=new Map(),mass=new Map(),columns=new Map();
 for(const r of entries){
  const tags=Object.keys(r.subtags),groups=[...r.codes];columns.set(r.uid,[...tags,...groups]);
  for(const code of columns.get(r.uid)){
   if(!byTag.has(code))byTag.set(code,[]);
   byTag.get(code).push(r)
  }
 }
 for(const [tag,items] of byTag)mass.set(tag,1+Math.log((1+entries.length)/(1+items.length)));
 return {byTag,mass,columns,entries}
}
const peerName=t=>t.length===1?T[t][0]:D.branches[t][0];
const peerTags=r=>Object.keys(r.subtags||{});
function peerProfile(r,lens){
 const root=lens==='base'?[...r.codes]:peerTags(r);
 const filter=peerAxes.find(a=>a[0]===lens)[2];
 if(!filter)return root;
 const keep=new Set(filter.split(' '));return root.filter(t=>keep.has(t))
}
function scorePeers(r,lens){
 const {mass,byTag,columns}=peerIndex;
 const basis=peerProfile(r,lens),chosen=new Set(basis),pool=new Set();
 for(const t of basis)for(const d of byTag.get(t)||[])if(d.id!==r.id)pool.add(d);
 const sum=tags=>tags.reduce((s,t)=>s+(mass.get(t)||1),0);
 const total=sum(basis),results=[],axis=peerAxes.find(a=>a[0]===lens)[2],set=axis?new Set(axis.split(' ')):null;
 for(const d of pool){
  const tags=columns.get(d.uid).filter(t=>set?set.has(t):lens==='base'?t.length===1:t.length>1);
  const shared=tags.filter(t=>chosen.has(t)).sort((a,b)=>mass.get(b)-mass.get(a));
  const weight=sum(shared);
  if(weight===0)continue;
  const score=weight/(total+sum(tags)-weight);
  const common=[...r.codes].filter(k=>d.codes.includes(k)).length;
  const broad=common/Math.max(1,r.codes.length+d.codes.length-common);
  results.push({d,tags,shared,score,broad});
 }
 results.sort((a,b)=>b.score-a.score||b.shared.length-a.shared.length||b.broad-a.broad||a.d.uid.localeCompare(b.d.uid));
 return {basis,results,top:results.slice(0,12)}
}
function removePeers(){
 peerResize?.disconnect();peerResize=null;peer=null;
 id('peerBoard')?.remove();id('drawer').classList.remove('withPeers');
}
function showPeers(r,lens,history=[]){
 if(!r||(!r.codes&&!peerTags(r).length))return;
 if(!peerIndex)peerIndex=createPeerIndex();
 const enabled=peerAxes.filter(([v])=>peerProfile(r,v).length);
 if(!enabled.some(([v])=>v===lens))lens=enabled[0][0];
 peer={r,lens,history,enabled,pick:0};
 const board=document.createElement('div');board.id='peerBoard';
 board.innerHTML='<div class="peerIntro"><h3>건축적 근접성</h3><button class="peerBack" '+(history.length?'':'hidden')+'>이전 기준작</button></div><div class="peerChoices" role="group" aria-label="건축적 근접성 비교 기준">'+join(peerAxes,([v,title])=>'<button data-lenspeer="'+v+'" '+(enabled.some(e=>e[0]===v)?'':'disabled title="기준작에 해당 분류의 근거가 없습니다"')+'>'+title+'</button>')+'</div><div class="peerScope"></div><div class="peerPlot"></div><div class="peerMatch"></div><details class="peerHow"><summary>근접도 읽는 법</summary><p>본문이 있는 공개 대표작 10,738편에서 기준작과 같은 작품을 빼고, 선택한 항목을 하나 이상 공유한 작품을 찾습니다.</p><p>작품이 공유하는 표현의 가중치 합을 양쪽 표현의 합집합 가중치로 나눈 값입니다. 가중치는 1 + ln(10,739 ÷ (1 + 해당 작품 수))이며 드물게 나오는 표현에 더 큰 값을 줍니다. 계산은 선택한 기준에 속한 표현으로 한정됩니다.</p><p>동점은 공통 항목 수, 대범주 자카드 유사도, 기록 고유키 순으로 정렬합니다. 100점도 한 가지 표현만 같을 수 있습니다. 설계의 우열과 실제 평면의 유사성은 평가하지 않습니다.</p><p>지도와 별개로 중앙은 기준작, 중심에 가까울수록 높은 근접도입니다. 각도에는 의미가 없습니다. 희미한 점은 나머지 후보입니다. 밝은 별이나 제목을 선택해 두 작품의 근거를 확인하세요.</p></details>';
 id('drawer').classList.add('withPeers');
 const holder=id('peerSlot');
 function relocate(){
  const small=matchMedia('(max-width: 900px)').matches,place=small?holder:id('drawer');
  if(board.parentNode!==place)place.append(board)
 }
 relocate();
 board.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!peer)return;
  if(b.dataset.lenspeer){if(peer.lens!==b.dataset.lenspeer){peer.lens=b.dataset.lenspeer;renderPeers()}return}
  if(b.classList.contains('peerBack')){const prev=peer.history.at(-1);if(prev)details(prev.r,prev.lens,peer.history.slice(0,-1));return}
  if(b.dataset.peergo){details(by[b.dataset.peergo],peer.lens,[...peer.history,{r:peer.r,lens:peer.lens}].slice(-24));return}
  if(b.dataset.peerpick!=null){const i=+b.dataset.peerpick;peer.fixed=peer.fixed===i?null:i;selectPeer(i)}
 });
 board.addEventListener('focusin',e=>{if(e.target.dataset.peerpick!=null)selectPeer(+e.target.dataset.peerpick)});
 board.addEventListener('pointerover',e=>{
  const b=e.target.closest('[data-peerpick]');if(!b||e.pointerType==='touch'||!peer||peer.fixed!=null)return;
  selectPeer(+b.dataset.peerpick)
 });
 renderPeers();
 let old=innerWidth+':'+innerHeight;
 peerResize=new ResizeObserver(()=>{if(!peer||old===innerWidth+':'+innerHeight)return;old=innerWidth+':'+innerHeight;relocate();drawPeers()});peerResize.observe(document.body)
}
function renderPeers(){
 const {r,lens}=peer,board=id('peerBoard');
 Object.assign(peer,scorePeers(r,lens));peer.pick=-1;peer.fixed=null;
 for(const b of board.querySelectorAll('[data-lenspeer]'))b.setAttribute('aria-pressed',String(b.dataset.lenspeer===lens));
 const {top,results,basis}=peer,reason=!peerTags(r).length?'세부 담론이 없어 대범주로 비교합니다. ':'';
 board.querySelector('.peerScope').textContent=reason+(lens==='base'?'대범주':'세부 담론')+' '+basis.length+'개 기준 · 후보 '+fmt(results.length)+'편 중 '+top.length+'편';
 const guide=document.createElement('span');guide.className='peerGuide';
 guide.textContent='중앙에 가까울수록 근접도가 높습니다. '+(basis.length===1?'한 항목만 비교합니다.':'별이나 제목을 누르면 선택이 고정됩니다.');
 board.querySelector('.peerScope').append(guide);
 drawPeers();
 if(top.length)selectPeer(0);else board.querySelector('.peerMatch').textContent='공개 표본에서 같은 표현을 공유한 다른 작품이 없습니다.'
}
function selectPeer(i){
 if(!peer||i===peer.pick||!peer.top[i])return;
 peer.pick=i;
 const {d,score,shared,tags}=peer.top[i],root=peer.r;
 const section=id('peerBoard').querySelector('.peerMatch');
 for(const b of id('peerBoard').querySelectorAll('[data-peerpick]'))b.setAttribute('aria-pressed',String(+b.dataset.peerpick===i));
 for(const line of id('peerBoard').querySelectorAll('[data-peerline]'))line.classList.toggle('bright',+line.dataset.peerline===i);
 const terms=(t,r)=>(t.length===1?r.evidence?.[t]:r.subtags?.[t])?.slice(0,2).join(' · ')||'';
 const diff=(a,b)=>a.filter(t=>!b.includes(t)).map(peerName).join(' · ')||'없음';
 section.innerHTML='<div class="peerSummary"><div class="peerWork"><button data-peergo="'+d.uid+'">'+esc(d.title)+'</button><span>'+Math.round(score*100)+'점</span></div><div class="peerMeta">'+esc(S[d.source])+' · '+d.year+'　'+esc(d.author)+'</div></div><div class="peerProof"><div><span>공통 '+shared.length+'개</span><span>기준작</span><span>비교작</span></div>'+
 join(shared,t=>'<div><b style="color:'+T[t[0]][2]+'">'+peerName(t)+'</b><span>'+esc(terms(t,root))+'</span><span>'+esc(terms(t,d))+'</span></div>')+
 '</div><p>기준작에만　'+esc(diff(peer.basis,tags))+'<br>비교작에만　'+esc(diff(tags,peer.basis))+'</p>'+
 '<button class="peerVisit" data-peergo="'+d.uid+'">이 작품을 기준으로 보기</button>'
 showPreview(section.querySelector('.peerSummary'),d,true)
}

function drawPeers(){
 const plot=id('peerBoard').querySelector('.peerPlot'),{r,top,results,pick}=peer;
 const w=plot.clientWidth||640,h=plot.clientHeight||384,mobile=w<480,cx=w/2,cy=h/2;
 const reach=Math.min(w*.235,h*.44),inner=Math.max(24,reach*.22);
 const radius=s=>inner+(reach-inner)*(1-s);
 let svg='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><defs><radialGradient id="kinGlint"><stop stop-color="#fff"/><stop offset=".24" stop-color="#e6eefc" stop-opacity=".5"/><stop offset="1" stop-color="#d3e5ff" stop-opacity="0"/></radialGradient></defs>';
 const limit=Math.min(1.6,Math.max(1,reach/112));
 // Dim points represent the other matching records. UID distributes angles only.
 for(let i=top.length;i<results.length;i++){
  const a=results[i],angle=(parseInt(a.d.uid,16)%65521)/65521*twopi,dist=radius(a.score);
  svg+='<circle cx="'+(cx+Math.cos(angle)*dist).toFixed(1)+'" cy="'+(cy+Math.sin(angle)*dist).toFixed(1)+'" r=".78" fill="#d0dcff" opacity=".34"/>'
 }
 let buttons='';
 top.forEach(({d,score},i)=>{
  const side=i%2?-1:1,n=side>0?Math.ceil(top.length/2):Math.floor(top.length/2),j=Math.floor(i/2),u=(j+.5)/n;
  const theta=(u-.5)*Math.PI,delta=radius(score),x=cx+side*Math.cos(theta)*delta,y=cy+Math.sin(theta)*delta;
  const end=cx+side*(reach+12),row=cy+(u-.5)*(h-12);
  const dx=x-cx,dy=y-cy,lag=reduce?0:i*37;
  svg+='<g data-peerline="'+i+'" class="peerRay '+(i===pick?'bright':'')+'" style="--lag:'+lag+'ms"><path pathLength="1" d="M'+cx+' '+cy+'Q'+(cx+dx*.48-dy*.09)+' '+(cy+dy*.48+dx*.09)+' '+x+' '+y+'"/><path pathLength="1" d="M'+x+' '+y+'L'+end+' '+row+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(3.2*limit)+'" fill="url(#kinGlint)"/><circle cx="'+x+'" cy="'+y+'" r="1.65"/></g>';
  const common=' data-peerpick="'+i+'" aria-pressed="'+(pick===i)+'"';
  buttons+='<button class="peerPoint" tabindex="-1" aria-hidden="true"'+common+' style="left:'+x+'px;top:'+y+'px"></button><button class="peerLabel '+(side>0?'east':'west')+'"'+common+' title="'+esc(d.title)+'" style="--lag:'+lag+'ms;top:'+row+'px;width:'+Math.max(35,cx-reach-18)+'px"><span>'+esc(d.title)+'</span><small>'+Math.round(score*100)+'점'+(mobile?'':'　'+d.year)+'</small></button>'
 });
 svg+='<circle cx="'+cx+'" cy="'+cy+'" r="9" fill="none" stroke="#ff795a" stroke-width=".8"/><circle cx="'+cx+'" cy="'+cy+'" r="3.2" fill="#ff795a"/></svg>';
 plot.innerHTML=svg+buttons
}

// Ranking and co-occurrence share a denominator within each year.
// A representative belongs to one edition only, even if two archives list it.
let driftAnchor='',driftPick='D',driftPanel=false,driftModel=null;
function driftData(body,anchor,panel){
 const corpus=body.filter(r=>r.main),sources=uniq(corpus.map(r=>r.source));
 const common=sources.filter(s=>yearlist.every(y=>corpus.some(r=>r.source===s&&r.year==y)));
 const sample=panel?corpus.filter(r=>common.includes(r.source)):corpus;
 const groups=yearlist.map(y=>sample.filter(r=>r.year==y&&(!anchor||has(r,anchor))));
 const series=K.filter(k=>k!==anchor).map(k=>({k,points:groups.map(g=>g.length?{n:count(g,k),base:g.length}:null)}));
 for(let i=0;i<yearlist.length;i++){
  if(!groups[i].length)continue;
  const sorted=series.slice().sort((a,b)=>b.points[i].n-a.points[i].n);
  sorted.forEach((s,j)=>{
   let p=s.points[i],prev=sorted[j-1]?.points[i];p.rank=p.n===prev?.n?prev.rank:j+1;p.slot=j
  })
 }
 for(const s of series){
  const a=s.points[0],b=s.points.at(-1);
  s.change=a&&b?100*(b.n/b.base-a.n/a.base):null
 }
 return {series,groups,common,sources}
}
const driftDelta=n=>n===null?'—':(n>=.05?'+':n<=-.05?'−':'')+Math.abs(n).toFixed(1)+'%p';
function renderDrift(intro,filters,body){
 clearStars();driftObserver.disconnect();
 const model=driftModel=driftData(body,driftAnchor,driftPanel),{series,groups,common,sources}=model;
 if(common.length&&sources.length>common.length)model.alt=driftData(body,driftAnchor,!driftPanel);
 if(!series.some(s=>s.k===driftPick))driftPick=series.slice().sort((a,b)=>(b.change??-101)-(a.change??-101))[0].k;
 const opts=join(K,k=>choose(k,'함께 등장 · '+T[k][0],driftAnchor));
 const menu='<select id="driftAnchor" aria-label="함께 나타난 담론 기준">'+choose('','전체 담론',driftAnchor)+opts+'</select>';
 const filterbar=filters.replace('<div class="filters">','<div class="filters">'+menu).replace('</div>','<button class="quiet" id="driftPanel" aria-pressed="'+driftPanel+'">'+(driftPanel?'✓ ':'')+'6년 공통 기관만</button></div>');
 let total=d3.sum(groups,g=>g.length);
 const unavailable=driftPanel&&!common.length?'6년 모두 자료가 있는 기관이 없습니다. 공통 기관 조건을 해제하면 자료가 있는 해를 볼 수 있습니다.':'선택한 조건에서 분석할 설명문이 없습니다.';
 html('other',intro+filterbar+'<section id="drift">'+(total?'<div id="driftStory" aria-live="polite"></div><div id="driftPlot"></div><div id="driftSamples"></div>':'<p class="note">'+unavailable+'</p>')+
 '<p class="note" id="driftDensity"></p><p class="note">'+(driftPanel?'6년 공통 기관　'+(common.map(s=>S[s]).join(' · ')||'없음')+'<br>':'')+
 (driftAnchor?'각 연도에 ‘'+T[driftAnchor][0]+'’이 검출된 작품 중 다른 주제도 함께 검출된 비율입니다.':'각 연도 전체 설명문 중 해당 담론이 검출된 비율입니다.')+
 ' 한 작품에 여러 담론이 잡힐 수 있습니다. 중복 게재를 제외하고 대표 기록의 연도와 기관을 적용했습니다. 같은 비율은 공동 순위이며 지도 순서로 나란히 표시합니다. 자료가 없는 해는 선을 끊었습니다.</p>'+
 '<p class="note">2021년에는 BauNetz 표본이 없습니다. 공통 기관으로 좁혀도 기관별 작품 수와 설명문 길이는 해마다 달라집니다. 변화량은 반올림 전 비율로 계산합니다. 선은 연도별 순위를 이으며, 개별 작품의 이동을 나타내지 않습니다.</p></section>');
 id('driftAnchor').onchange=e=>{driftAnchor=e.target.value;trend();id('driftAnchor').focus({preventScroll:true})};
 id('driftPanel').onclick=()=>{driftPanel=!driftPanel;trend();id('driftPanel').focus({preventScroll:true})};
 if(!total)return;
 chooseDrift(driftPick);
 id('driftPlot').style.height='500px';plotDrift(true);
 const start=groups[0],finish=groups.at(-1),mean=a=>d3.mean(a,r=>r.codes.length).toFixed(2);
 if(start.length&&finish.length)id('driftDensity').textContent='선택한 표본에서 한 작품에 잡힌 대범주는 2021년 평균 '+mean(start)+'개, 2026년 평균 '+mean(finish)+'개입니다. 한 작품에서 여러 주제가 검출되면 순위가 내려가면서 비율이 오를 수도 있습니다.';
 driftObserver.disconnect();driftObserver.observe(id('driftPlot'));
 id('drift').onclick=e=>{
  const el=e.target.closest('[data-river],[data-sampleyear]');if(!el)return;
  if(el.dataset.river){chooseDrift(el.dataset.river);return}
  let j=+el.dataset.sampleyear;
  openGroup((driftAnchor?T[driftAnchor][0]+' × ':'')+T[driftPick][0],groups[j].filter(r=>has(r,driftPick)),yearlist[j]+'년 · 기준 표본 '+fmt(groups[j].length)+'편')
 }
}
function chooseDrift(k){
 driftPick=k;
 const {series,groups}=driftModel,selected=series.find(s=>s.k===k),p=selected.points;
 const first=p[0],last=p.at(-1),rate=a=>a?pct(a.n,a.base):'—';
 const scope=driftAnchor?T[driftAnchor][0]+' × ':'';
 const other=driftModel.alt?.series.find(s=>s.k===k)?.change;
 const alt=other==null?'':'<span class="driftAside"> '+(driftPanel?'공통 기관 제한을 풀면 ':'6년 공통 기관만 보면 ')+driftDelta(other)+'</span>';
 const desc=first&&last?'2021년 '+first.rank+'위 ('+rate(first)+') · 2026년 '+last.rank+'위 ('+rate(last)+')'+alt:'양 끝 연도의 자료가 있어야 변화량을 계산할 수 있습니다.';
 id('drift').style.setProperty('--flow',T[k][2]);
 html('driftStory','<div><h3>'+scope+T[k][0]+' <small>'+(driftAnchor?T[driftAnchor][1]+' × ':'')+T[k][1]+'</small></h3><p>'+desc+'</p></div><div class="driftChange"><span>'+(driftPanel?'6년 공통 기관':'선택한 표본')+' · 비중 변화</span><strong>'+driftDelta(selected.change)+'</strong></div>');
 html('driftSamples','<h4>'+scope+T[k][0]+' · 연도별 작품 보기</h4><div>'+join(p,(a,j)=>'<button data-sampleyear="'+j+'" '+(!a?.n?'disabled':'')+'><span>'+yearlist[j]+(a?'　'+a.rank+'위':'')+'</span><b>'+rate(a)+'</b><small>'+(a?fmt(a.n)+' / '+fmt(a.base)+'편':'자료 없음')+'</small></button>')+'</div>');
 for(const el of id('driftPlot').querySelectorAll('[data-river]')){
  const on=el.dataset.river===k;el.classList.toggle('pinned',on);if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',on)
 }
}

function plotDrift(animate=false){
 const root=id('driftPlot');if(!root||tab!=='trend'||sub!=='drift')return;
 const {series,groups}=driftModel,w=root.clientWidth,compact=w<740,small=w<525;
 const left=compact?18:Math.min(235,w*.25),right=small?110:compact?179:Math.min(283,w*.30);
 root.dataset.width=w;if(animate)root.dataset.enter=performance.now();
 const step=Math.min(40,Math.max(28,Math.round(w*.028))),h=70+series.length*step;
 const x=i=>left+(w-left-right)*i/5,y=a=>50+(a.slot+.5)*step;
 const end=groups.findLastIndex(g=>g.length),start=groups.findIndex(g=>g.length);
 const path=d3.line().defined(Boolean).x((p,i)=>x(i)).y(y).curve(d3.curveBumpX);
 const fs=small?10:13;
 let svg='<svg width="100%" height="'+h+'" aria-hidden="true"><g font-family="Mono,Pre" font-size="'+fs+'" text-anchor="middle">'+
 join(groups,(g,i)=>'<text fill="#eeeef4" x="'+x(i)+'" y="17">'+(small?'’'+String(yearlist[i]).slice(-2):yearlist[i])+'</text><text fill="#909aaf" x="'+x(i)+'" y="36">'+(g.length?fmt(g.length)+(small?'':'편'):'—')+'</text><path stroke="#9fb3d5" stroke-opacity=".12" d="M'+x(i)+' 46V'+(h-18)+'"/>')+
 '</g><text text-anchor="end" x="'+(w-1)+'" y="34" fill="#aab1c1" font-size="12">'+(small?'담론':w>=900&&end===5?'2026 비중　　변화 (%p)':'변화 (%p)')+'</text>';
 let labels='';
 for(const {k,points,change} of series){
  const name=T[k][0],tone=T[k][2],d=path(points),last=points[end],first=points[start],on=driftPick===k;
  const attr=' data-river="'+k+'" style="--strand:'+tone+';--delay:'+(animate&&!reduce?first.slot*27:0)+'ms';
  svg+='<g '+attr+'" class="driftPath '+(on?'pinned':'')+'">'+
   '<path class="ribbon" d="'+d+'" pathLength="1"/><path class="thread" d="'+d+'" pathLength="1"/><path d="'+d+'" fill="none" stroke="transparent" stroke-width="12" cursor="pointer"/>'+
   join(points,(a,i)=>!a?'':'<g transform="translate('+x(i)+' '+y(a)+')" data-star="'+k+'" data-ratio="'+pct(a.n,a.base)+'" data-base="'+fmt(a.base)+'" data-amount="'+fmt(a.n)+'" data-when="'+yearlist[i]+'년 · '+a.rank+'위 · '+(driftAnchor?T[driftAnchor][0]:'전체')+'" style="--at:'+(i*185)+'ms"><circle class="driftCore" r="2.4"/><circle class="starHit" r="11" fill="transparent" cursor="pointer"/></g>')+'</g>';
  if(!compact&&start===0)labels+='<button tabindex="-1" class="driftStart '+(on?'pinned':'')+'" '+attr+';top:'+y(first)+'px;width:'+(left-15)+'px"><span>'+name+'</span><small>'+pct(first.n,first.base)+'</small></button>';
  labels+='<button class="driftEnd '+(on?'pinned':'')+'" '+attr+';top:'+y(last)+'px;width:'+(right-14)+'px" aria-label="'+name+' 선택" aria-pressed="'+on+'"><span>'+name+'</span>'+(w>=900&&end===5?'<small class="value26">'+pct(last.n,last.base)+'</small>':'')+(small?'':'<small>'+driftDelta(change).replace('%p','')+'</small>')+'</button>';
 }
 root.style.height=h+'px';
 root.innerHTML='<div class="'+(animate&&!reduce?'driftAnimate':'')+'">'+svg+'</svg>'+labels+'</div>';
 const mark=k=>{for(const el of root.querySelectorAll('[data-river]'))el.classList.toggle('preview',el.dataset.river===k)};
 root.onpointerover=e=>{if(e.pointerType!=='touch')mark(e.target.closest('[data-river]')?.dataset.river)};
 root.onpointerleave=()=>mark('');
 root.onfocusin=e=>mark(e.target.dataset.river);
 root.onfocusout=()=>mark('')
}
const driftObserver=new ResizeObserver(([entry])=>{
 const node=id('driftPlot');if(node&&entry.target===node&&node.clientWidth!==+node.dataset.width)plotDrift(performance.now()-Number(node.dataset.enter)<140)
});


// A reading path through annual cohorts. The links encode shared evidence, never influence.
let family=null,familyTrail=[],familyWatch=new ResizeObserver(()=>{});
function familyInit(r){
 const broad=!peerTags(r).length;
 return {r,lens:broad?'base':'all',tag:'',chosen:'',compare:'',broad}
}
function openFamily(r,remember=false){
 if(!r)return;
 if(remember&&family)familyTrail=[...familyTrail,family].slice(-20);
 else familyTrail=[];
 family=familyInit(r);sub='lineage';go('trend')
}
function familyData(state){
 const {r,lens,tag}=state;
 if(!peerIndex)peerIndex=createPeerIndex();
 const {basis,results}=scorePeers(r,lens);
 const pool=results.filter(a=>+a.d.year!==+r.year&&(!tag||a.shared.includes(tag)));
 const columns=yearlist.map((year,i)=>{
  const origin=year==r.year;
  const candidates=origin?[{d:r,tags:basis,shared:basis,score:1}]:pool.filter(a=>a.d.year==year);
  const rows=candidates.slice(0,4);
  for(const [j,a] of rows.entries()){
   a.i=i;a.j=j;a.y=53+81*((4-rows.length)/2+j);a.links=[]
  }
  return {year,origin,candidates,rows}
 });
 let edges=[];
 columns.slice(1).forEach((col,i)=>{
  for(const a of columns[i].rows)for(const b of col.rows){
   const terms=a.shared.filter(k=>b.shared.includes(k));
   if(!terms.length)continue;
   edges.push({a,b,terms});a.links.push(b);b.links.push(a)
  }
 });
 const nodes=columns.flatMap(c=>c.rows);
 const options=nodes.filter(a=>a.d!==r);
 const fallback=options.slice().sort((a,b)=>Math.abs(a.d.year-r.year)-Math.abs(b.d.year-r.year)||a.i-b.i)[0];
 const active=options.find(a=>a.d.uid===state.chosen)||fallback;
 return {basis,columns,edges,nodes,active,pool}
}
function renderFamily(intro){
 familyWatch.disconnect();if(!family)family=familyInit(all.find(d=>d.main&&d.year==2024&&peerTags(d).length>=5));
 const state=family,{r,lens,broad,tag}=state;
 const model=familyData(state),{columns,nodes,edges,basis,pool,active}=model;
 const filters=peerAxes.filter(([v])=>peerProfile(r,v).length);
 const header='<div class="famTitle"><div><button class="famRoot" data-work="'+r.uid+'">'+esc(r.title)+'</button><p>'+esc(r.id+'　·　'+r.year+'　·　'+(S[r.source]))+'　·　'+(lens==='base'?'대범주':'세부 담론')+' '+basis.length+'개</p></div><div class="actions">'+(familyTrail.length?'<button class="txlink" id="famBack">이전 기준작</button>':'')+'<button class="secondary" id="famFind">기준작 변경</button></div></div>';
 const controls='<div class="filters"><select id="famLens" aria-label="공통 담론 비교 기준">'+join(filters,([v,title])=>choose(v,title,lens))+'</select><select id="famTag" aria-label="탐색할 공통 담론">'+choose('','공통 담론 전체',tag)+join(basis,k=>choose(k,peerName(k),tag))+'</select></div>';
 const note='<p class="famHelp">'+(broad?'이 기준작은 세부 분류가 없어 대범주로 비교합니다. ':'')+'기준작과 공통점이 있는 다른 연도 작품 '+fmt(pool.length)+'편 중 해마다 근접도순으로 최대 4편을 표시합니다. 이웃한 해의 두 작품이 기준작과 같은 항목을 공유할 때 선으로 잇습니다. 실제 영향 관계는 확인되지 않았습니다.</p>';
 const method='<details class="famHow"><summary>공통 담론 탐색 방법과 표본</summary><p>중복 기록을 제외한 설명문 10,738편에서 기준작과 연도가 다른 작품을 비교합니다. 각 열은 공개 연도입니다. 기준작보다 이른 작품은 선행 사례, 늦은 작품은 후속 시기의 사례로 읽습니다.</p><p>연도마다 위에서부터 건축적 근접도가 높은 순서입니다. 선택한 범위에서 두 작품이 공유하는 항목의 가중치 합을 전체 항목의 가중치 합으로 나눕니다. 드문 담론에 더 큰 가중치를 둡니다. 같은 점수는 공통 항목 수, 대범주 유사도, 고유키 순으로 정렬합니다. 추적할 담론을 지정하면 그 담론이 있는 후보만 남깁니다.</p><p>선은 이웃한 두 연도 작품과 기준작 세 곳에 공통된 항목이 있을 때 그립니다. 같은 담론이 다음 해에 보이지 않아도 건축적 관심이 사라졌다고 단정할 수 없습니다.</p></details>';
 html('other',intro+'<section id="family">'+header+controls+note+'<div id="famScroll" tabindex="0" aria-label="연도별 공통 담론 연결"><div id="famPlot"></div></div><div id="famBridge"></div><div id="famProof"></div>'+method+'</section>');
 const repaint=key=>{state.chosen=state.compare='';trend();id(key)?.focus({preventScroll:true})};
 id('famLens').onchange=e=>{state.lens=e.target.value;state.tag='';repaint('famLens')};
 id('famTag').onchange=e=>{state.tag=e.target.value;repaint('famTag')};
 id('famFind').onclick=familyFinder;
 if(id('famBack'))id('famBack').onclick=()=>{family=familyTrail.pop();trend()};
 if(!active){
  id('famScroll').hidden=true;
  html('famProof','<p>이 조건에 맞는 다른 연도의 작품이 없습니다. 비교 기준을 넓히거나 추적할 담론을 바꿔 보세요.</p><button class="txlink" id="famReset">제한 해제</button>');
  id('famReset').onclick=()=>{family={...familyInit(r)};trend()};return
 }
 familyPlot(model);
 familySelect(model,active,state.compare);
 const sc=id('famScroll');
 function center(){sc.scrollLeft=((model.nodes.find(n=>n.d.uid===state.chosen)||active).i+.5)*sc.scrollWidth/6-sc.clientWidth/2}
 center();familyWatch.disconnect();familyWatch=new ResizeObserver(center);familyWatch.observe(sc)
}
function familyFinder(){
 drawer('공통 담론 탐색 기준작 변경','<input id="famQuery" placeholder="작품명, 설계자, 작품 번호" type="search" aria-label="공통 담론 기준작 검색"><div id="famOptions"></div>');
 const q=id('famQuery');
 function update(){
  const term=q.value.trim().toLowerCase(),items=[...targets,...peerIndex.entries].filter(r=>(r.codes||peerTags(r).length)&&(!term||[r.id,r.author,r.title,r.school].join(' ').toLowerCase().includes(term)));
  html('famOptions','<p>'+fmt(items.length)+'편'+(items.length>60?' 중 60편 표시':'')+'</p>'+join(items.slice(0,60),r=>'<button class="result" data-pickroot="'+r.uid+'">'+esc(r.title)+'<small>'+esc(r.id+' · '+part(r))+'</small></button>'))
 }
 id('famOptions').onclick=e=>{const b=e.target.closest('[data-pickroot]');if(b)openFamily(by[b.dataset.pickroot],true)};
 q.oninput=update;update();q.focus()
}

function familyPlot(model){
 const {columns,edges,nodes}=model,root=id('famPlot'),r=family.r;
 let svg='<svg width="100%" height="355" viewBox="0 0 1200 355" preserveAspectRatio="none" aria-hidden="true">';
 const X=a=>a.i*200+100;
 for(const {a,b,terms} of edges){
  const middle=X(a)+100,curve='M'+X(a)+' '+a.y+' C'+middle+' '+a.y+' '+middle+' '+b.y+' '+X(b)+' '+b.y;
  svg+='<path pathLength="1" class="famLine" data-from="'+a.d.uid+'" data-to="'+b.d.uid+'" style="--lag:'+a.i*155+'ms;--color:'+T[terms[0][0]][2]+'" d="'+curve+'"/>'
 }
 root.innerHTML=svg+'</svg>'+join(columns,({year,origin,rows,candidates},i)=>{
  const head=origin?'기준작':candidates.length?fmt(candidates.length)+'편':'해당 없음';
  return '<div class="famYear"><div>'+year+'<small>'+head+'</small></div>'+join(rows,a=>{
   const d=a.d;
   return '<button class="famNode '+(origin?'origin':'')+'" style="top:'+a.y+'px;--lag:'+i*155+'ms" title="'+esc(d.title)+'" '+(origin?'data-work="'+d.uid+'"':'data-kin="'+d.uid+'"')+' aria-label="'+esc(year+' '+d.title)+'"><i></i><span>'+esc(d.title)+'</span><small>'+(origin?r.id:esc(S[d.source])+' · '+a.shared.length+'개 공통')+'</small></button>'
  })+'</div>'
 });
 root.onclick=e=>{
  const pick=e.target.closest('[data-kin]')?.dataset.kin;
  if(pick){familySelect(model,nodes.find(a=>a.d.uid===pick),'');if(id('famBridge').getBoundingClientRect().bottom>innerHeight)id('famBridge').scrollIntoView({block:'nearest',behavior:reduce?'instant':'smooth'})}
 };
 const light=el=>{
  const code=el?.closest?.('[data-kin]')?.dataset.kin;
  for(const p of root.querySelectorAll('.famLine'))p.classList.toggle('preview',!!code&&[p.dataset.from,p.dataset.to].includes(code))
 };
 root.onpointerover=e=>light(e.target);root.onpointerleave=()=>light(null);
 root.onfocusin=e=>light(e.target);root.onfocusout=()=>light(null)
}
function familySelect(model,a,compare){
 const state=family,r=state.r,root=id('famPlot'),d=a.d;
 const options=[model.nodes.find(n=>n.d===r),...a.links.filter(n=>n.d!==r)];
 const b=options.find(n=>n.d.uid===compare)||options[0],reference=b.d;
 state.chosen=d.uid;state.compare=reference.uid;
 const linked=new Set(a.links.map(t=>t.d.uid));
 for(const el of root.querySelectorAll('[data-kin]')){
  el.setAttribute('aria-pressed',String(el.dataset.kin===state.chosen));el.classList.toggle('related',linked.has(el.dataset.kin));el.classList.toggle('compared',state.compare===el.dataset.kin)
 }
 for(const el of root.querySelectorAll('.famLine')){
  const ends=[el.dataset.from,el.dataset.to];
  el.classList.toggle('lit',ends.includes(state.chosen));el.classList.toggle('pair',ends.includes(state.chosen)&&ends.includes(state.compare))
 }
 const common=a.tags.filter(t=>b.tags.includes(t)).sort((x,y)=>Number(model.basis.includes(y))-Number(model.basis.includes(x)));
 const diff=(c,other)=>c.tags.filter(t=>!other.tags.includes(t)).map(peerName).join(' · ')||'없음';
 const terms=(v,k)=>(k.length===1?v.evidence?.[k]:v.subtags?.[k])?.slice(0,3).join(' · ')||'—';
 const work=(c,other)=>{
  const v=c.d;
  return '<article><p>'+esc(v.year+'　'+(S[v.source]||v.id)+'　'+(v.author||''))+'</p><button data-work="'+v.uid+'">'+esc(v.title)+'</button>'+(v.source==='target'?'<p>'+esc(v.summary)+'</p>':'')+'<p>이 작품에만　'+esc(diff(c,other))+'</p><div class="actions"><button class="txlink" data-work="'+v.uid+'">작품 보기</button>'+sourceLink(v)+(v!==r?'<button class="txlink" data-newroot="'+v.uid+'">기준작으로</button>':'')+'</div></article>'
 };
 const group=model.columns[a.i];
 const bridge=common.filter(t=>model.basis.includes(t));
 html('famBridge','<button id="famRead">'+reference.year+' · '+d.year+' 근거 보기</button>'+join(bridge,t=>'<span style="color:'+T[t[0]][2]+'">'+esc(peerName(t))+'</span>'));
 id('famRead').onclick=()=>id('famProof').scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
 html('famProof','<div class="famPick"><h3>'+d.year+'년 · 공통 항목 '+common.length+'개</h3><label>비교 대상 <select id="famAgainst">'+join(options,t=>choose(t.d.uid,t.d===r?'기준작 '+r.year:t.d.year+' · '+t.d.title,reference.uid))+'</select></label><button class="txlink" id="famMore">'+d.year+'년 후보 '+fmt(group.candidates.length)+'편 보기</button></div>'+
 '<div class="famWorks">'+work(b,a)+work(a,b)+'</div><div class="famTerms"><div><strong>공통 담론</strong><span>'+reference.year+'년 근거</span><span>'+d.year+'년 근거</span></div>'+join(common,k=>'<div><b style="color:'+T[k[0]][2]+'">'+esc(peerName(k))+'</b><span>'+esc(terms(reference,k))+'</span><span>'+esc(terms(d,k))+'</span></div>')+'</div>');
 id('famAgainst').onchange=e=>{familySelect(model,a,e.target.value);id('famAgainst').focus({preventScroll:true})};
 id('famMore').onclick=()=>openGroup(d.year+'년 공통 담론 후보',group.candidates.map(v=>v.d),'공통 분류가 있는 작품');
 id('famProof').onclick=e=>{const k=e.target.closest('[data-newroot]')?.dataset.newroot;if(k)openFamily(by[k],true)}
}


// A scrub-safe time axis. No mutation of the research filters, main camera or point positions.
let film=null,filmShader;
const stillTimes=[6,14,25,30.8,50,61];
function filmPlate(areas){
 const light=document.createElement('canvas');light.width=light.height=veil.width;
 buildGlow('',areas,light.getContext('2d'));
 return light
}
function filmCurtain(source,t){
 if(filmShader===undefined){
  try{filmShader=createRays(true)}catch{filmShader=null}
 }
 if(!filmShader)return source;
 const n=Math.min(1400,Math.max(720,Math.round(innerHeight*devicePixelRatio)));
 return filmShader(source,n,reduce?0:t)
}
function filmArea(s,j,k){
 const cacheKey=j+k;
 if(s.plates.has(cacheKey))return s.plates.get(cacheKey);
 const map=j<0?s.areas:(s.zones[j]??=density(s.years[j].filter(r=>r.codes)));
 const zone=map[K.indexOf(k)];
 const plate={path:zone.path||contourCurve(zone.sdf),light:filmPlate([zone])};
 if(s.plates.size>=3)s.plates.delete(s.plates.keys().next().value);
 s.plates.set(cacheKey,plate);return plate
}
// Keep the original choreography in cue units. The player clock and controls use seconds.
const cuesPerSecond=2;
const cuts=[[0,'담론 지도'],[8,'입체'],[19,'시간 단면'],[28,'연도별 변화'],[46,'비중 비교'],[54,'함께 나타난 담론']],runTime=64/cuesPerSecond;
const filmTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function mountCinema(){
 id('quick').insertAdjacentHTML('beforeend','<button id="showFilm" aria-label="시네마틱 모드" title="시네마틱 모드"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="5" width="20" height="14" rx="2"/><path fill="currentColor" stroke="none" d="M10 9l5 3-5 3z"/></svg></i><span>시네마틱 모드</span></button>');
 const dlg=document.createElement('dialog');dlg.id='cinema';dlg.setAttribute('aria-label','시네마틱 모드');
 dlg.innerHTML='<canvas id="filmSky" aria-hidden="true"></canvas><div class="filmTop"><span>Diploma Atlas</span><select id="filmTopic" aria-label="연도별 변화에서 볼 담론" title="연도별 변화에서 볼 담론">'+join(K,k=>choose(k,T[k][0],'A'))+'</select><button id="filmFull" title="전체 화면" aria-label="전체 화면">'+icon('fit')+'</button><button id="filmExit" aria-label="시네마틱 모드 닫기" title="닫기">'+icon('close')+'</button></div><div id="filmFullNote" hidden role="status"></div><div id="filmCopy"></div><div class="filmFoot"><div id="filmCuts">'+join(cuts,([t,label],i)=>'<button data-cut="'+i+'">'+label+'</button>')+'</div><div class="filmBar"><button id="filmToggle"></button><time id="filmClock"></time><input type="range" aria-label="시네마틱 재생 위치" id="filmSeek" min="0" max="'+runTime+'" step=".1" value="0"><time>'+filmTime(runTime)+'</time><button id="filmSpeed">1×</button><button id="filmColors" aria-pressed="true" title="작품을 기관별 색으로 표시">기관색</button><button id="filmLoop" aria-label="반복 재생" aria-pressed="false">반복</button></div></div>';
 document.body.append(dlg);
 id('showFilm').onclick=startCinema;id('filmExit').onclick=endCinema;
 id('filmToggle').onclick=filmSwitch;
 id('filmColors').onclick=e=>{
  film.sourceColors=!film.sourceColors;
  e.currentTarget.setAttribute('aria-pressed',film.sourceColors);
  filmDraw()
 };
 id('filmTopic').onchange=()=>{if(!film)return;film.topic=id('filmTopic').value;filmSeekTo(film.time>=28/cuesPerSecond&&film.time<54/cuesPerSecond?film.time:30.8/cuesPerSecond)};
 id('filmLoop').onclick=e=>{film.loop=!film.loop;e.currentTarget.setAttribute('aria-pressed',film.loop)};
 id('filmSpeed').onclick=e=>{film.rate=film.rate===1?1.5:film.rate===1.5?2:film.rate===2?.5:1;e.currentTarget.textContent=film.rate+'×'};
 id('filmSeek').oninput=e=>filmSeekTo(+e.target.value);
 id('filmCuts').onclick=e=>{const i=e.target.dataset.cut;if(i!=null)filmSeekTo((film.playing&&!reduce?cuts[i][0]:stillTimes[i])/cuesPerSecond)};
 id('filmFull').hidden=!document.fullscreenEnabled;
 id('filmFull').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(error){
   const message=id('filmFullNote');message.textContent='브라우저에서 전체 화면 전환을 허용하지 않았습니다. 창을 최대화해 보세요.';message.hidden=false;
   console.warn('Presentation fullscreen',error.name,error.message);
   clearTimeout(message.timer);message.timer=setTimeout(()=>{message.hidden=true},3800)
  }
 };
 document.addEventListener('fullscreenchange',()=>{let label=document.fullscreenElement?'전체 화면 종료':'전체 화면';id('filmFull').title=label;id('filmFull').setAttribute('aria-label',label)});
 dlg.oncancel=e=>{e.preventDefault();endCinema()};
 dlg.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();endCinema();return}
  if(e.target.matches('select,input'))return;
  if(e.code==='Space'){e.preventDefault();filmSwitch()}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();filmSeekTo(film.time+(e.key==='ArrowLeft'?-5:5))}
 };
 document.addEventListener('visibilitychange',()=>{if(film)film.last=0});
 window.addEventListener('resize',()=>{if(film)resizeFilm()})
}
function startCinema(){
 if(film)return;
 const resume=!!play;stop();cleanHover();filters(false);
 const corpus=all.filter(r=>r.main&&r.words),points=corpus.filter(r=>r.codes),years=yearlist.map(y=>corpus.filter(r=>r.year==y));
 const areas=density(points),light=filmPlate(areas);
 // Spread identical PCA triples in the same deterministic order as the interactive volume.
 const pc=new Map();
 for(const g of d3.group(all.filter(d=>d.pc),d=>d.pc.join('/')).values()){
  const radius=Math.min(.177,.021*Math.cbrt(g.length)*1.57);
  g.forEach((r,i)=>{
   const u=2*(i+.5)/g.length-1,s=Math.sqrt(1-u*u),phi=i*2.39996322973,dr=g.length===1?0:radius*Math.cbrt(.09+.91*((parseInt(r.uid,16)>>>0)%1021)/1021);
   pc.set(r.uid,[r.pc[0]+dr*s*Math.cos(phi)-.3,r.pc[1]+dr*s*Math.sin(phi),r.pc[2]+dr*u])
  })
 }
 film={time:reduce?stillTimes[0]/cuesPerSecond:0,zones:[],plates:new Map(),last:0,rate:1,frame:0,playing:!reduce,loop:false,sourceColors:true,resume,full:!!document.fullscreenElement,topic:id('filmTopic').value,corpus,years,points,areas:areas.map(z=>({...z,path:contourCurve(z.sdf)})),light,
  layerCounts:yearlist.map(y=>points.filter(d=>d.year==y).length),data:points.map(r=>({r,p:pc.get(r.uid),i:r.year-2021})),g:id('filmSky').getContext('2d')};
 id('filmSpeed').textContent='1×';id('filmColors').setAttribute('aria-pressed',true);id('filmLoop').setAttribute('aria-pressed',false);
 id('filmFullNote').hidden=true;id('cinema').showModal();resizeFilm();filmControl();id('filmToggle').focus({preventScroll:true});
}
function endCinema(){
 if(!film)return;
 const last=film;cancelAnimationFrame(last.frame);film=null;id('cinema').close();
 if(!last.full&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 lastFrame=0;size();requestPaint();
 if(last.resume&&!play){play=setInterval(tick,2100/speed);playLabel()}
 id('showFilm').focus({preventScroll:true})
}
function resizeFilm(){
 const s=film,c=id('filmSky'),d=Math.min(2,devicePixelRatio||1);
 s.w=c.clientWidth;s.h=c.clientHeight;c.width=s.w*d;c.height=s.h*d;s.g.setTransform(d,0,0,d,0,0);
 s.last=0;filmDraw()
}
function filmControl(){
 const s=film,name=s.playing?'일시 정지':s.time>=runTime?'다시 재생':'재생';
 id('filmToggle').setAttribute('aria-label',name);id('filmToggle').title=name;html('filmToggle',icon(s.playing?'stop':'play'));
 cancelAnimationFrame(s.frame);s.last=0;
 if(s.playing)s.frame=requestAnimationFrame(filmStep)
}
function filmSwitch(){
 if(!film)return;
 if(film.time>=runTime)film.time=0;
 film.playing=!film.playing;filmControl();filmDraw()
}
function filmSeekTo(t){
 const s=film;s.time=clamp3(t,0,runTime);s.last=0;
 if(s.time>=runTime||reduce){s.playing=false;filmControl()}
 filmDraw()
}
function filmStep(now){
 const s=film;if(!s?.playing)return;
 if(s.last)s.time+=(now-s.last)*s.rate/1000;
 s.last=now;
 if(s.time>=runTime){
  if(s.loop)s.time%=runTime;
  else{s.time=runTime;s.playing=false;filmControl()}
 }
 filmDraw();if(s.playing)s.frame=requestAnimationFrame(filmStep)
}

function filmWords(s,cut,yi){
 const k=s.topic,key=[k,cut,yi].join('/');
 if(key===s.key)return;s.key=key;

 for(const b of id('filmCuts').children)b.setAttribute('aria-pressed',+b.dataset.cut===cut);
 const ns=s.years.map(rs=>count(rs,k)),ps=ns.map((n,i)=>n/s.years[i].length),clr=T[k][2];
 let big,body,title,graph='';
 if(cut===0){
  big=fmt(s.points.length)+'<em>편</em>';title='졸업설계 담론 지도';
  body='2021–2026년 공개 설명·요약 '+fmt(s.corpus.length)+'편 중 15개 담론과 연결된 작품을 별 하나씩으로 표시했습니다. 기관색을 켜면 별의 색으로 작품이 수록된 출처를 구분합니다.'
 }else if(cut===1){
  big='3<em>차원</em>';title='담론이 닮은 작품들';
  body='작품마다 나타나는 담론의 조합을 세 축으로 압축했습니다. 서로 가까운 별은 비슷한 주제를 다룹니다.'
 }else if(cut===2){
  big='6<em>년</em>';title='연도별 시간 단면';
  body='같은 지도를 공개 연도에 따라 여섯 층으로 나눴습니다. 각 층에 표시한 숫자는 담론이 확인된 작품 수입니다.'
 }else if(cut===3||cut===4){
  const change=ps[5]-ps[0];
  big=cut===3?yearlist[yi]:pp(change);title=T[k][0];
  body=cut===3?'이 해의 설명문 '+fmt(s.years[yi].length)+'편 중 '+fmt(ns[yi])+'편에서 이 담론이 나타납니다.':'2021년 '+pct(ps[0],1)+'에서 2026년 '+pct(ps[5],1)+'. 기관별 공개량과 설명문 길이는 해마다 다릅니다.';
  const x=i=>7+i*45,y=p=>64-55*p/Math.max(.1,...ps),path=d3.line().x((_,i)=>x(i)).y(y).curve(d3.curveMonotoneX)(ps);
  graph='<svg class="filmSpark" viewBox="0 0 240 95" role="img" aria-label="'+ps.map((p,i)=>yearlist[i]+'년 '+pct(p,1)).join(', ')+'"><path d="'+path+'" stroke="'+clr+'" stroke-width="1.25" fill="none"/>'+join(ps,(p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p)+'" fill="'+(cut===3&&i===yi?'white':clr)+'" r="'+(cut===3&&i===yi?3.8:2.1)+'"/><text x="'+x(i)+'" y="87" text-anchor="middle" fill="#acb6c9" font-size="11">'+String(yearlist[i]).slice(-2)+'</text>')+'</svg>';
  if(cut===3)title+='　<span style="color:'+clr+'">'+pct(ps[yi],1)+'</span>'
 }else{
  const sample=s.corpus.filter(r=>has(r,k));
  const pairs=K.filter(v=>v!==k).map(v=>[v,count(sample,v)]).sort((a,b)=>b[1]-a[1]);
  const [pair,n]=pairs[0];
  for(const v of s.data)v.shared=has(v.r,k+pair);
  big=fmt(n)+'<em>편</em>';title=T[k][0]+' × '+T[pair][0];
  body='‘'+T[k][0]+'’ 관련 작품 '+fmt(sample.length)+'편에서 가장 자주 함께 나타난 주제는 ‘'+T[pair][0]+'’입니다. 두 담론이 함께 언급된 작품을 밝게 표시했습니다.';
 }
 html('filmCopy','<div class="filmMetric">'+big+'</div><h2>'+title+'</h2><p>'+body+'</p>'+graph);
 if(!reduce)id('filmCopy').animate([{opacity:0,transform:'translateY(11px)'},{opacity:1,transform:'translateY(0)'}],{duration:520,easing:'cubic-bezier(.15,.74,.26,1)'});
}
function filmDraw(){
 const s=film,{g,w,h,topic:k}=s,t=s.time*cuesPerSecond,cut=cuts.findLastIndex(([at])=>t>=at),yi=clamp3(Math.floor((t-28)/3),0,5),portrait=w<=740&&h>w;
 const seek=id('filmSeek');seek.value=s.time;seek.style.setProperty('--elapsed',100*s.time/runTime+'%');
 const time=filmTime(s.time);if(id('filmClock').textContent!==time){id('filmClock').textContent=time;seek.setAttribute('aria-valuetext',time+' · '+cuts[cut][1])}
 filmWords(s,cut,yi);
 const ease=(a,b)=>reduce?+(t>=a):d3.easeCubicInOut(clamp3((t-a)/(b-a)));
 const cx=w*(portrait?.5:.65),cy=portrait?h*.56:h*.465,R=Math.max(40,Math.min(w*(portrait?.395:.265),(h-(portrait?305:190))*.41));
 const entry=ease(0,2.45),volume=ease(8,12.3),fold=ease(19,23),back=ease(28,30.7),series=ease(28,30)-ease(46,48),ending=ease(54,56.7);
 const yaw=reduce?-.62:-1.15+(t-8)*.276,ang=reduce?.25:.36*Math.cos((t-10)*.48),cs=Math.cos(yaw),sn=Math.sin(yaw),ca=Math.cos(ang),sa=Math.sin(ang);
 const pan=reduce?1:1+.065*Math.sin((t-3)*.4),tilt=reduce?-.38:-.46+.16*Math.sin((t-21)*.36),ct=Math.cos(tilt),st=Math.sin(tilt);
 const dim=volume-fold,shelf=fold-back;
 const finalZoom=0;
 const unit=R*(1+.29*finalZoom),fieldSize=unit*fieldSide/fieldR;
 g.globalAlpha=1;g.clearRect(0,0,w,h);
 const wash=ease(.95,4.6)*(1-volume),sx0=cx-fieldSize/2,sy0=cy-fieldSize/2;
 function glow(plate,weight,base){
  if(weight<.002)return;
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=weight*(base?.86:.78);
  g.imageSmoothingQuality='high';g.drawImage(filmCurtain(plate.light,t),sx0,sy0,fieldSize,fieldSize);
  g.translate(sx0,sy0);g.scale(unit/fieldR,unit/fieldR);g.lineWidth=fieldR/unit*.85;
  g.globalAlpha=weight*(base?.22:.4);
  if(base)for(const z of s.areas){g.strokeStyle=z.color;g.stroke(z.path)}
  else{g.strokeStyle=T[k][2];g.stroke(plate.path)}
  g.restore()
 }
 glow(s,wash,true);
 const phase=reduce?1:ease(28+yi*3,28.85+yi*3);
 if(back>0&&ending<1){
  const amount=back*(1-ending);
  if(series>0){
   if(yi&&phase<1)glow(filmArea(s,yi-1,k),amount*series*(1-phase),false);
   glow(filmArea(s,yi,k),amount*series*phase,false)
  }
  if(series<1)glow(filmArea(s,-1,k),amount*(1-series),false)
 }
 if(shelf>0){
  g.save();g.textAlign=portrait?'center':'right';g.textBaseline='middle';g.font=font(portrait?11:14);
  for(let i=0;i<6;i++){
   const a=cy+R*(2.5-i)*.36;
   g.globalAlpha=shelf*.27;g.strokeStyle=tints[i];g.beginPath();g.ellipse(cx,a,.85*R,.134*R,0,0,twopi);g.stroke();
   g.globalAlpha=shelf;g.fillStyle=tints[i];g.fillText(yearlist[i]+'   '+fmt(s.layerCounts[i])+'편',cx-R*(portrait?.66:.905),a-R*(portrait?.155:0))
  }g.restore()
 }
 const theme=T[k][2];
 const focus=ease(28,30)-ending;
 for(const v of s.data){
  const {r,p,i,shared}=v,spark=r.spark,flatX=unit*r.mx,flatY=unit*r.my;
  const q=cs*p[2]-sn*p[0],z=sa*p[1]+ca*q,mag=8/(8-z);
  const distance=R*.59*pan*mag,ox=(cs*p[0]+sn*p[2])*distance,oy=(sa*q-ca*p[1])*distance;
  const sx=(r.mx*ct-r.my*st)*R*.85,sy=R*((2.5-i)*.36+.134*(r.my*ct+r.mx*st));
  let mix=dim,slice=shelf,dx=ox-flatX,dy=oy-flatY,turn=4*(volume*(1-volume)-fold*(1-fold)+back*(1-back))*(.12+.18*spark);
  let x=cx+flatX+dx*mix+(sx-flatX)*slice-dy*turn+finalZoom*R*.25,y=cy+flatY+dy*mix+(sy-flatY)*slice+dx*turn+finalZoom*R*.56;
  const rise=reduce?1:clamp3((entry-spark*.3)/.7);
  if(rise<1){let a=1-rise;x+=a*(cy-y)*.56;y+=a*(x-cx)*.55}
  let alpha=rise*(.45+spark*.25)*clamp3(1+z*mix*.22,.5,1.45);
  const hot=r.codes.includes(k);
  const yr=i===yi?yi===0?1:phase:i===yi-1?1-phase:0;
  alpha*=1-series*(1-yr)*.995;
  alpha*=1-focus*(hot?0:.88);
  alpha*=1-ending*(shared?0:.963);
  if(alpha<.006)continue;
  const col=s.sourceColors?palette3[r.source]:ending>.5&&shared?'#ffb999':focus>.45&&hot?theme:shelf>.5?tints[i]:spark>.47?'#fffefa':'#cddcff';
  let rad=((.62+spark**3*1.02)*(1+mix*(mag-.92))+(hot?.65:0)*focus+(shared?1.02:0)*ending)*(portrait?.77:1);
  if(!reduce&&spark>.36&&Math.abs(turn)>.012){
   g.globalAlpha=alpha*.54*Math.min(1,Math.abs(turn)*8);g.strokeStyle=s.sourceColors?col:'#d9e6ff';g.lineWidth=.38+spark*.32;
   const ax=fold>.5?flatX-sx:volume>.5&&fold>0?ox-sx:dx,ay=fold>.5?flatY-sy:volume>.5&&fold>0?oy-sy:dy;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-ax*turn*.22,y-ay*turn*.22,x-ax*turn*.47-ay*turn*.08,y-ay*turn*.47+ax*turn*.08);g.stroke()
  }
  g.globalAlpha=clamp3(alpha*starLight);
  if(rad<.89){const a=rad*lightScale;g.fillStyle=col;g.fillRect(x-a,y-a,2*a,2*a)}
  else{const a=rad*4.3*lightScale;g.drawImage(glyph(col,spark>.992),x-a,y-a,2*a,2*a)}
 }
 g.globalAlpha=1;
 if(!portrait&&w>850&&cut<2&&volume<1){
  g.save();g.font=font(w>1500?14:12);g.textAlign='center';g.textBaseline='middle';
  K.forEach((code,i)=>{
   const a=i*twopi/K.length;
   g.save();g.globalAlpha=wash;g.fillStyle=T[code][2];g.translate(cx+1.14*R*Math.sin(a),cy-1.14*R*Math.cos(a));g.rotate(Math.cos(a)<0?a+Math.PI:a);g.fillText(T[code][0],0,0);g.restore()
  });g.restore()
 }

}

async function init(){
 let resp=await fetch('atlas.json');if(!resp.ok)throw Error(resp.status);D=await resp.json();T=D.themes;K=Object.keys(T);K.forEach((k,i)=>T[k][2]=colors[i]);S=D.sources;targets=[];all=D.rows;for(const r of all)if(r.grade){if(!selections.has(r.id))selections.set(r.id,[]);selections.get(r.id).push(r)}
 for(const group of selections.values())group.sort((a,b)=>gradeKeys.indexOf(a.grade)-gradeKeys.indexOf(b.grade));
 by=Object.fromEntries(D.rows.map(d=>[d.uid,d]));
 await Promise.allSettled([document.fonts.load('550 14px Pre'),document.fonts.load('400 15px Mono'),document.fonts.load('400 50px Display')]);spread();indexBranches();restoreDesign();startMap()
}

let netMetric='n',netPreview='';
function mountTies(box){
 const key=e=>e.target.closest('[data-node]')?.dataset.node;
 box.addEventListener('pointerover',e=>{
  if(e.pointerType=='touch')return;
  let k=key(e);if(!k||k==netPreview)return;
  netPreview=k;inkTies(k)
 });
 box.addEventListener('pointerout',e=>{
  if(netPreview&&key(e)&&!e.target.closest('[data-node]').contains(e.relatedTarget)){netPreview='';inkTies(netFocus)}
 });
 box.addEventListener('focusin',e=>{if(key(e)&&e.target.matches(':focus-visible'))inkTies(key(e))});
 box.addEventListener('focusout',e=>{if(key(e))inkTies(netFocus)});
 box.addEventListener('keydown',e=>{
  if(key(e)&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.closest('[data-node]').dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  if(e.key=='Escape'&&netFocus){netFocus=netPreview='';inkTies('')}
 });
 box.addEventListener('click',e=>{
  let el=e.target.closest('[data-node],button'),d=el?.dataset;if(!d)return;
  if(d.metric){netMetric=d.metric;rankTies();inkTies(netFocus);id('netInfo').querySelector('[data-metric="'+netMetric+'"]').focus({preventScroll:true})}
  if(d.node||d.unpick){netFocus=netFocus==d.node?'':d.node||'';netPreview='';inkTies(netFocus)}
  if(d.pair){let [a,b]=d.pair;openGroup(T[a][0]+' · '+T[b][0],valid.filter(r=>has(r,d.pair)),yearsText()+' · 두 담론이 함께 등장하는 작품')}
  if(d.inspect)theme(d.inspect)
 })
}
function rankTies(){edges.sort((a,b)=>b[netMetric]-a[netMetric]||b.n-a.n)}
function makeNet(kind){
 nodes=K.map((k,i)=>({k,n:count(valid,k),a:i*twopi/K.length}));edges=[];
 for(let [i,a] of nodes.entries())for(let b of nodes.slice(i+1)){
  let n=count(valid,a.k+b.k);if(n)edges.push({a,b,n,w:n/Math.sqrt(a.n*b.n)})
 }
 rankTies();renderTies(kind=='year'&&!reduce)
}
// Key the 15 stars and their possible pairs once. Keep focus and the displayed
// interpolation state when a new year is requested before the last has settled.
let netFrame=0,netScene=null;
const tieMix=(a,b,u)=>a+(b-a)*u,netEase=u=>u*u*(3-2*u);
function stopTies(){
 if(netFrame)cancelAnimationFrame(netFrame);
 netFrame=0
}
function tiePaths(a,b){
 const key=a.k+b.k;
 return '<g data-edge="'+key+'" class="dormant" fill="none" stroke="url(#beam'+key+')">'+
  '<path class="spine" pathLength="1" stroke-linecap="round"/></g>'
}
function bindTie(g,small,x,y){
 const [a,b]=[...g.dataset.edge].map(k=>nodes[K.indexOf(k)]);
 const midX=(a.x+b.x)/2,midY=(a.y+b.y)/2;
 const pull=.32+.36*Math.hypot(b.x-a.x,b.y-a.y)/(small?234:444);
 const spine=g.firstElementChild;
 spine.setAttribute('d','M'+a.x+','+a.y+' Q'+(midX+(x-midX)*pull)+','+(midY+(y-midY)*pull)+' '+b.x+','+b.y);
 const obj={g,w:0,alpha:0,open:0,delay:Math.min(K.indexOf(a.k),K.indexOf(b.k))/15};
 obj.draw=(w,alpha,open)=>{
  obj.w=w;obj.alpha=alpha;obj.open=open;
  g.classList.toggle('dormant',!alpha);
  g.style.opacity=alpha;
  if(!alpha)return;
  spine.setAttribute('stroke-width',(.51+(small?1.53:2.14)*w**1.45).toFixed(3));
  // Reveal from both ends, without adding parallel paths or implying direction.
  spine.style.strokeDasharray=open>=.9999?'none':(open*.5)+' '+(1-open)+' '+(open*.5)+' 0'
 };
 return obj
}
function moveRankings(before,duration){
 const info=id('netInfo');
 info.querySelector('.contextLine')?.animate([{opacity:.36,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:duration*.45,easing:'ease-out'});
 const rows=[...info.querySelectorAll('[data-pair]')].map(el=>[el,el.getBoundingClientRect().top]);
 rows.forEach(([el,y],i)=>{
  const prev=before.get(el.dataset.pair),dy=prev==null?11:prev-y;
  el.animate([{transform:'translateY('+dy+'px)',opacity:prev==null?0:.64},{transform:'translateY(0)',opacity:1}],
   {duration:duration*.58,delay:i*duration*.045,fill:'backwards',easing:'cubic-bezier(.18,.72,.26,1)'})
 })
}
function shiftTies(focus,active,peers,animate){
 stopTies();
 const root=id('starNet'),max=active[0]?.[netMetric]||1,selected=new Map(active.map(e=>[e.a.k+e.b.k,e]));
 root.classList.toggle('morphYear',animate);
 // Retain a visible floor for weak ties. Cap contrast when all scores are close.
 const floor=Math.min((active.at(-1)?.[netMetric]||0)*.78,max*.58);
 const links=[],stars=[];
 for(const obj of netScene.lines){
  let {g}=obj,edge=selected.get(g.dataset.edge),w=edge?(edge[netMetric]-floor)/(max-floor):0;
  const alpha=edge?(focus ? .29+.69*w : .22+.72*w):0;
  if(!obj.alpha&&!edge)continue;
  links.push({obj,w,alpha,oldW:obj.w,oldAlpha:obj.alpha,oldOpen:obj.open})
 }
 for(let [i,el] of netScene.stars.entries()){
  const {k,n,rad}=nodes[i],peer=peers.get(k),star=el.querySelector('.netStar'),text=el.querySelector('tspan');
  el.setAttribute('aria-pressed',k==netFocus);el.classList.toggle('targetNode',k==focus);
  el.setAttribute('aria-label',T[k][0]+' '+fmt(n)+'편');
  el.style.opacity=focus&&focus!=k&&!peer?.45:1;
  text.textContent=focus&&k!=focus?'함께 '+fmt(peer||0)+'편':fmt(n)+'편';
  let point=el.querySelector('.netPoint'),core=el.querySelector('.netCore');
  let last=+point.getAttribute('r')||rad;
  point.setAttribute('fill',n?'var(--hue)':'#565b68');
  stars.push({i,point,core,rad,last,star,n,oldLight:+core.getAttribute('opacity')})
 }
 const duration=Math.min(1870,1570/speed),start=performance.now();
 function update(t){
  const f=animate?clamp3((t-start)/duration):1;
  for(const {i,point,core,last,rad,n,oldLight} of stars){
   let p=clamp3((f-.205*i/15)/.73),u=netEase(p);
   let pulse=n&&p<1?Math.sin(Math.PI*Math.min(1,p*1.68))**2:0;
   const r=tieMix(last,rad,u)*(1+pulse*.3);
   point.setAttribute('r',r);core.setAttribute('r',r*(.46+.27*pulse));
   core.setAttribute('opacity',tieMix(oldLight,n?.78:0,u)+pulse*.21)
  }
  for(const {obj,w,alpha,oldW,oldAlpha,oldOpen} of links){
   const shift=obj.delay*.165,adding=alpha>0&&oldOpen<.9999;
   const p=clamp3((f-shift-(adding?.13:0))/(alpha?(adding?.71:.81):.56)),u=netEase(p);
   obj.draw(tieMix(oldW,w,u),u===1?alpha:tieMix(oldAlpha,alpha,u),tieMix(oldOpen,alpha?1:0,u))
  }
  if(f<1)netFrame=requestAnimationFrame(update);
  else{netFrame=0;root.classList.remove('morphYear')}
 }
 update(start)
}
function renderTies(animate=false){
 const small=W<=800,wide=small?432:860,h=small?394:598,x=wide/2,y=h/2,r=small?117:222,max=d3.max(nodes,d=>d.n)||1;
 for(let n of nodes){
  n.x=x+Math.sin(n.a)*r;n.y=y-Math.cos(n.a)*r;
  n.rad=n.n?Math.sqrt(n.n/max)*(small?2.4:2.65)+.59:1.05
 }
 if(netScene?.small===small){
  inkTies(netPreview||netFocus,animate);return
 }
 stopTies();
 const pairs=nodes.flatMap((a,i)=>nodes.slice(i+1).map(b=>({a,b})));
 let svg='<svg viewBox="0 0 '+wide+' '+h+'" role="group" aria-label="담론별 동시 언급 관계"><defs>'+
 join(pairs,({a,b})=>'<linearGradient gradientUnits="userSpaceOnUse" id="beam'+a.k+b.k+'" x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'"><stop stop-color="'+T[a.k][2]+'"/><stop offset=".47" stop-color="#d5dff2"/><stop offset="1" stop-color="'+T[b.k][2]+'"/></linearGradient>')+'</defs>';
 svg+=join(pairs,({a,b})=>tiePaths(a,b));
 svg+=join(nodes,({k,n,x:u,y:v,rad},i)=>{
  let s=i<=7?1:-1,mid=i===0,z=mid?x:x+s*(r+(small?10:37)),t=mid?y-r-(small?35:49):y+((i<8?i-1:14-i)/6-.5)*r*2.04;
  let arm=mid?'':'<path d="M'+u+' '+v+' L'+(z-s*6)+' '+t+'" class="leader" stroke="var(--hue)" fill="none" stroke-width=".6"/>';
  return '<g data-node="'+k+'" tabindex="0" role="button" aria-label="'+T[k][0]+' '+fmt(n)+'편" style="--hue:'+T[k][2]+'">'+arm+
  '<g class="netStar" transform="translate('+u+' '+v+')"><circle class="netPoint" r="'+rad+'" fill="'+(n?'var(--hue)':'#565b68')+'"/><circle class="netCore" r="'+(rad*.46)+'" fill="#fff" opacity="'+(n?.78:0)+'"/></g>'+
  '<circle class="netHit" cx="'+u+'" cy="'+v+'" r="'+(small?16:22)+'" fill="transparent"/><rect x="'+(mid?z-64:s==1?z-6:z-(small?88:158))+'" y="'+(t-17)+'" width="'+(mid?128:small?91:167)+'" height="38" fill="transparent"/>'+
  '<text x="'+z+'" y="'+t+'" fill="#e5e8ef" font-size="'+(small?12.8:16.4)+'" text-anchor="'+(mid?'middle':s==1?'start':'end')+'">'+T[k][0]+'<tspan x="'+z+'" dy="'+(small?15:20)+'" fill="#9fa9ba" font-size="'+(small?11.8:13.6)+'">'+fmt(n)+'편</tspan></text></g>'
 });
 html('starNet',svg+'</svg>');
 const root=id('starNet');
 netScene={small,stars:[...root.querySelectorAll('[data-node]')],lines:[...root.querySelectorAll('[data-edge]')].map(g=>bindTie(g,small,x,y))};
 inkTies(netPreview||netFocus)
}
function inkTies(focus,animate=false){
 const sample=nodes.find(o=>o.k==focus);
 let active=focus?edges.filter(e=>e.a.k==focus||e.b.k==focus):edges.slice(0,26),peers=new Map();
 for(let e of active)peers.set(e.a.k==focus?e.b.k:e.a.k,e.n);
 const before=animate?new Map([...id('netInfo').querySelectorAll('[data-pair]')].map(el=>[el.dataset.pair,el.getBoundingClientRect().top])):null;
 shiftTies(focus,active,peers,animate);
 const label=focus?T[focus][0]:'전체 담론',listRows=active.slice(0,5);
 html('netInfo','<div class="contextLine">'+yearsText()+' · 분석 본문 '+fmt(valid.length)+'편</div>'+surveyScope()+
 '<div class="sorts"><button data-metric="n" aria-pressed="'+(netMetric=='n')+'">함께 언급된 편수</button><button data-metric="w" aria-pressed="'+(netMetric=='w')+'">연관도</button></div>'+
 (sample?'<div class="netTitle"><button data-inspect="'+focus+'">'+sw(focus)+label+'　'+pct(sample.n,valid.length)+'</button><button data-unpick="1">전체 보기</button></div>':'')+
 '<div class="pairRows">'+(listRows.length?join(listRows,({a,b,n,w})=>{
  const peer=a.k==focus?b.k:a.k;
  return '<button data-pair="'+a.k+b.k+'"><span>'+(focus?sw(peer)+T[peer][0]:sw(a.k)+T[a.k][0]+' · '+T[b.k][0])+'</span><strong>'+fmt(n)+'편</strong>'+(netMetric=='w'?'<em>'+w.toFixed(2)+'</em>':'')+'</button>'
 }):'<p>함께 언급된 담론이 없습니다. 탐색 조건을 넓혀 보세요.</p>')+'</div>'+
 '<p>'+(netMetric=='n'?'선이 굵고 선명할수록 두 담론을 함께 언급한 작품이 많습니다.':'선이 굵고 선명할수록 연관도가 높습니다. 각 담론의 등장 빈도를 감안한 값입니다.')+'</p><p>'+(sample?'선택한 담론과 함께 나온 편수입니다. 목록에서 작품을 확인하세요.':'별을 눌러 담론을 고정하고, 목록에서 두 담론이 함께 나온 작품을 확인하세요.')+'</p>')
 if(animate)moveRankings(before,Math.min(1870,1570/speed));
}
function closeDrawer(){removePeers();let active=!id('drawer').hidden;id('drawer').hidden=id('shade').hidden=true;document.body.style.overflow='';for(let el of document.querySelectorAll('header,main'))el.inert=false;if(active){let to=openFocus?.isConnected?openFocus:tab=='map'?cv:$('nav .current');to?.focus({preventScroll:true});openFocus=null}}
function drawer(name,s){removePeers();
 stop();cleanHover();id('finder').close();if(id('drawer').hidden)openFocus=document.activeElement;for(let el of document.querySelectorAll('header,main'))el.inert=true;html('drawerTitle',name);pulse(id('detail'));html('detail',s);id('drawer').hidden=id('shade').hidden=false;id('detail').scrollTop=0;document.body.style.overflow='hidden';id('close').focus({preventScroll:true})
}
const infoRow=(a,b)=>b?'<div class="row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>':'',toWork=r=>r.codes?'<button class="primary" data-focus="'+r.uid+'">지도에서 보기</button>':'',sourceLink=r=>/^https?:/.test(r.url)?link(r.url,r.archiveUrl?'학교 행사 안내':'출처 보기'):'';
function details(r,lens='all',history=[]){
 if(!r)return;if(r.localDesign){go('personal');return}
 let target=r.source=='target',comparable=!!(r.codes||peerTags(r).length);
 let members=all.filter(d=>d.id==r.id&&d.uid!=r.uid)
 drawer(r.id+'　/　'+(S[r.source])+'　'+r.year,
 coverOf(r)+'<div class="meta">'+esc(r.kind)+'</div><h2>'+esc(r.title)+'</h2><p>'+esc(r.author)+'</p>'+badges(r)+'<div class="actions">'+toWork(r)+sourceLink(r)+'<button class="secondary" data-share="'+esc(r.uid)+'">작품 링크 복사</button>'+(comparable?'<button class="secondary" data-lineage="'+r.uid+'">공통 담론 탐색</button><button id="peerJump" class="secondary">건축적 근접성</button>':'')+'</div>'+
 '<div id="peerSlot"></div>'+(r.archiveUrl?'<p class="note">전시 사이트가 만료되어 현재는 개별 작품 페이지를 열 수 없습니다. 전시 당시의 자료로 분류했습니다.</p><details class="recordUrl"><summary>당시 작품 주소</summary><p>'+esc(r.archiveUrl)+'</p></details>':'')+infoRow('학교',r.school)+infoRow('과정',r.degree)+infoRow('스튜디오',r.studio)+(r.grade?'':infoRow('수상',r.award))+selectionDetails(r)+
 (members.length?'<h3>같은 작품의 다른 기록</h3>'+list(members):'')+
 branchInfo(r)+detailOfProbe(r)+'<h3>'+(target?'설계에서 읽은 단서':'분류 근거')+'</h3>'+(r.codes?join([...r.codes],k=>infoRow(T[k][0],(r.evidence[k]||[]).join(', ')))+infoRow('지형도 X / Y',r.x.toFixed(3)+' / '+r.y.toFixed(3))+infoRow('PC1 / 2 / 3',r.pc.map(v=>v.toFixed(3)).join(' / ')):'<p>'+(r.words?'대범주를 판별할 표현이 충분하지 않습니다.':'본문을 확인하지 못해 분류를 보류했습니다.')+'</p>')+
 (D.hold[r.uid]?'<h3>검증 표본의 독립 판독</h3><p>'+esc(D.hold[r.uid].reason)+'</p><p>'+[...D.hold[r.uid].codes].map(k=>T[k]?.[0]).join(' · ')+'</p>':'')+
 (comparable?'':'<p>공통점을 비교할 분류 근거가 부족합니다.</p>'))
 organizeWork(r);
 if(comparable){
  showPeers(r,lens,history);
  id('peerJump').onclick=()=>id('peerSlot').scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'})
 }
}
function theme(k){
 let group=valid.filter(d=>has(d,k));
 let pairs=K.filter(c=>c!=k).map(c=>[c,count(group,c)]).sort((a,b)=>b[1]-a[1]).filter(p=>p[1]).slice(0,5)
 drawer('담론 탐색','<h2>'+sw(k)+' '+T[k][0]+'</h2><p>'+T[k][1]+'</p><p>현재 본문 '+fmt(valid.length)+'편에서 '+fmt(group.length)+'편이 이 주제를 언급합니다.</p><div class="actions"><button class="primary" data-only="'+k+'">이 담론만 보기</button><button class="secondary" data-series="'+k+'">연도별 변화</button><button class="secondary" data-driftwith="'+k+'">함께 나타난 담론의 이동</button></div>'+
 (pairs.length?'<h3>함께 등장한 담론</h3><div class="btnlist">'+join(pairs,([c,n])=>'<button data-theme="'+c+'">'+sw(c)+T[c][0]+'<small>'+fmt(n)+'편</small></button>')+'</div>':'')+
 (group.length?'<h3>작품 살펴보기</h3>'+list(group.sort((a,b)=>b.year-a.year),8):''))
}
function focusPoint(r){
 if(peer?.r===r&&r.source!=='target'){showConstellation(r,peer.lens);return}
 closeDrawer();filters(false);openMap();
 if(r.source=='target')show.mine=true;else if(!pts.includes(r)){f=defaults();if(!r.main)f.source=r.source}
 if(mode=='xy'){
 filtered('restore');aim3(r);return
 }
 mode='land';filtered('restore');lock=r.source=='target'?null:r;zoomTo(4,cx+r.mx*rx,cy+r.my*ry)
}


function go(k){archiveObserver?.disconnect();archiveObserver=null;unthread();clearStars();stopTies();netPreview='';if(tab=='map'){stopFlat();halt3()}
 stop();closeDrawer();tab=k;filters(false);window.scrollTo(0,0);
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('current',b.dataset.go==tab))
 document.body.classList.toggle('onmap',k=='map');document.body.classList.remove('comparing');if(k=='map'){deferOrbit3(0);openMap();filtered('restore');return}
 id('mapPage').hidden=true;id('other').hidden=false;
 if(k=='trend')trend();if(k=='list')archive();if(k=='personal')personalPage()
}
function sample(){
 let options=D.audit?.probes[f.pool]?[...pools,[f.pool,poolName()]]:pools
 drawer('비교할 표본','<h2>어떤 작품을 볼까요?</h2><div class="btnlist">'+join(options,([k,l])=>'<button class="'+(f.pool===k?'active':'')+'" data-pool="'+k+'">'+l+(f.pool===k?' ✓':'')+'</button>')+'</div><h3>5년 구간 비교</h3><div class="btnlist">'+join([['a','2021–2025'],['b','2022–2026'],['','전체 연도']],([k,l])=>'<button data-period="'+k+'">'+l+(f.year==k?' ✓':'')+'</button>')+'<button data-omit="1">멘드리시오 제외 '+(f.omit?'✓':'')+'</button></div><p>두 구간은 4개 연도가 겹칩니다. S–C는 30개 출처에서 확인한 선정 이력입니다. 중복 작품은 가장 높은 단계에 한 번 집계합니다. 기관을 지정하면 해당 기관의 기록을 따릅니다.</p>')
}

const choices=(arr,key,val)=>'<div class="tabset">'+join(arr,([k,t])=>'<button class="'+(k==val?'active':'')+'" data-'+key+'="'+k+'">'+t+'</button>')+'</div>';
let study='',degree='',noUsi=false;
// The horizontal slots always follow the fifteen topics in map order.

// One topic identifier links every visible occurrence across the reading surface.
let topicTip,litStar;
function clearStars(){
 if(!litStar)return;
 const root=id('other');root.classList.remove('tracing');
 root.querySelectorAll('.linkedStar').forEach(el=>el.classList.remove('linkedStar'));
 topicTip.hidden=true;litStar=null
}
function traceStar(star){
 if(!star||litStar===star)return;
 clearStars();litStar=star;
 if(!topicTip){
  topicTip=document.createElement('div');topicTip.id='starTip';topicTip.role='tooltip';document.body.append(topicTip)
 }
 let k=star.dataset.star,root=id('other'),{rates,total}=topicRates(),col=T[k][2];
 root.classList.add('tracing');
 for(let el of root.querySelectorAll('[data-star="'+k+'"]'))el.classList.add('linkedStar');
 let rate=star.dataset.ratio||pct(rates[k],1),n=star.dataset.amount||fmt(Math.round(total*rates[k])),den=star.dataset.base||fmt(total);
 topicTip.style.setProperty('--tone',col);
 topicTip.innerHTML='<strong>'+T[k][0]+'<b>'+rate+'</b></strong><small>'+(star.dataset.when||'전체 설명문')+' '+den+'편 중 '+n+'편</small>';
 topicTip.hidden=false;
 let b=(star.querySelector('.starHit')||star).getBoundingClientRect(),w=topicTip.offsetWidth,h=topicTip.offsetHeight;
 topicTip.style.left=clamp3(b.x+b.width/2-w/2,8,innerWidth-w-12)+'px';
 topicTip.style.top=(b.top>h+15?b.top-h-10:b.bottom+10)+'px'
}
function findStar(e){
 const star=e.target.closest?.('#other [data-star]');if(star)return star;
 let sky=e.target.closest?.('.skyRow');if(!sky||!('clientX' in e))return null;
 let best=e.pointerType=='touch'?19:12,nearest;
 for(let point of sky.querySelectorAll('.skyPoint')){
  let b=point.querySelector('.starHit').getBoundingClientRect(),d=Math.hypot(e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2);
  if(d<best){best=d;nearest=point}
 }
 return nearest
}
document.addEventListener('pointermove',e=>{if(e.pointerType!='touch'&&e.target.closest('.skyRow')){let next=findStar(e);if(next)traceStar(next);else clearStars()}});
document.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')traceStar(findStar(e))});
document.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&litStar&&!litStar.contains(e.relatedTarget)&&!e.relatedTarget?.closest?.('.skyRow'))clearStars()});
document.addEventListener('focusin',e=>{let a=findStar(e);if(a?.matches(':focus-visible'))traceStar(a)});
document.addEventListener('focusout',e=>{if(e.target===litStar)clearStars()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')clearStars()});
document.addEventListener('pointerdown',e=>{if(!findStar(e))clearStars()},true);
document.addEventListener('click',e=>{
 let star=findStar(e);
 if(!star?.closest('.skyRow'))return;
 e.preventDefault();e.stopImmediatePropagation();traceStar(star)
},true);
document.addEventListener('scroll',clearStars,true);
window.addEventListener('resize',clearStars);window.addEventListener('blur',clearStars);
new MutationObserver(()=>{if(litStar&&!litStar.isConnected)clearStars()}).observe(id('other'),{childList:true,subtree:true});
function skyPoint(k,x,y,r,selected,label,attr=''){
 const chart=attr.includes('data-when');
 const width=chart?(selected?6.2:3.1):4.5;
 return '<g transform="translate('+x+' '+y+')" class="skyPoint" data-star="'+k+'" style="--star:'+T[k][2]+';--dot:'+width+'px" aria-label="'+esc(label)+'" '+attr+'>'+
 '<path class="speck" d="M0 0h.001" stroke="var(--star)" stroke-width="'+width+'" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path class="core" d="M0 0h.001" stroke="#fff" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'+
 '<circle class="starHit" r="'+(chart?Math.max(r,4.3):5.45)+'" fill="transparent"/></g>'
}
let corpusRates,probeY=0;
function topicRates(){
 if(!corpusRates){
  const works=base(all.filter(r=>r.words));
  corpusRates={total:works.length,rates:Object.fromEntries(K.map(k=>[k,count(works,k)/works.length]))}
 }
 return corpusRates
}
function skyGuide(){
 return '<p class="skyGuide">별에 마우스를 올리거나 터치하면 같은 담론이 함께 빛납니다. 왼쪽부터 지도의 시계 방향 순서이며, 위에 있을수록 전체 '+fmt(topicRates().total)+'편의 설명문에서 자주 등장합니다.</p>'
}
function skyRow(r){
 const {rates}=topicRates(),keys=K.filter(k=>r.codes.includes(k)),name=k=>T[k][0]+' '+pct(rates[k],1),names=keys.map(name).join(' · ');
 if(!keys.length)return '<span class="noSky">미분류</span>';
 const pts=keys.map(k=>[12+K.indexOf(k)*11,+(29-48*rates[k]).toFixed(2)]);
 // A single hairline links the topics present in this project.
 const trace=d3.path();trace.moveTo(...pts[0]);
 for(let i=1;i<pts.length;i++){
  let [x,y]=pts[i-1],[u,v]=pts[i];
  trace.quadraticCurveTo((x+u)/2,(y+v)/2-Math.min(8,(u-x)*.085),u,v)
 }
 return '<svg class="skyRow" viewBox="0 0 178 36" role="group" aria-label="'+names+'">'+
 (keys.length>1?'<path class="skyThread" d="'+trace.toString()+'" fill="none" stroke="#c9d4eb" stroke-width=".91" vector-effect="non-scaling-stroke"/>':'')+
 join(keys,(k,i)=>skyPoint(k,...pts[i],2.4,true,name(k),'role="img" tabindex="0"'))+'</svg>'
}
function trendLight(k,p,x,y){
 const area=d3.area().defined(v=>v!==null).x((v,j)=>x(j)).y0(312).y1(y).curve(d3.curveMonotoneX)(p);
 if(!area)return '';
 const c=T[k][2],folds=Array.from({length:276},(_,i)=>{let t=3*i+21;
 return '<path d="M'+t+' 0q-32 93 1 179t-2 146" fill="none" stroke="'+c+'" stroke-width="'+(2+.97*Math.cos(.67*i))+'" opacity="'+(.18+.084*Math.cos(i*.19)+.087*Math.sin(1.45*i))+'"/>'}).join('');
 return '<defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".55"/><stop offset="1" stop-color="'+c+'" stop-opacity=".01"/></linearGradient><linearGradient id="veilFade" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="trendCurtain"><path d="'+area+'" fill="url(#veilFade)"/></mask></defs><g class="trendCurtain" mask="url(#trendCurtain)" pointer-events="none"><path fill="url(#tint)" d="'+area+'"/>'+folds+'</g>'
}
function trend(){
 let body=all.filter(r=>r.words&&(!noUsi||r.source!='USI')&&(!degree||degree==r.level)&&(!study||r.source==study)),data=base(body);
 let years=yearlist.map(y=>base(body.filter(d=>d.year==y))),a=base(body.filter(r=>r.year<=2025)),b=base(body.filter(r=>r.year>=2022));
 let intro='<h2>졸업설계가 다루는 주제들</h2>'+choices([['time','연도별 변화'],['drift','담론의 이동'],['lineage','공통 담론 탐색'],['source','기관별 분포'],['degree','과정별 분포'],['probes','세부 경향'],['check','분류 검증']],'sub',sub);
 let filters='<div class="filters">'+(sub=='source'?'':select('study','전체 기관',Object.entries(S),study))+(sub=='degree'?'':select('degreeStudy','전체 과정',uniq(all.map(r=>r.level)).map(d=>[d,d]),degree))+'<button class="quiet" data-exclude="1">'+(noUsi?'✓ ':'')+'멘드리시오 제외</button></div>';
 let out='';if(sub==='lineage'){renderFamily(intro);return}if(sub==='drift'){renderDrift(intro,filters,body);return}if(sub=='probes'){html('other',intro+branchReport());return}if(sub=='check'){html('other',intro+validity());return}
 if(sub=='time'){
 let i=trendKey,m=count(a,i),n=count(b,i);
 let x=j=>60+150*j,y=v=>312-253*v/peak,ratio=(arr,k)=>arr.length?count(arr,k)/arr.length:null,series=K.map(k=>({k,pts:years.map(arr=>ratio(arr,k))})),peak=Math.max(.1,Math.ceil(d3.max(series,d=>d3.max(d.pts)||0)*10)/10);
 let chart='<svg class="graph" viewBox="0 0 855 390" role="img" aria-label="연도별 담론 비율"><g font-size="14" fill="#b4bdce">'+join([0,.25,.5,.75,1],f=>'<path d="M52 '+y(f*peak)+'H829" stroke="#323742"/><text x="4" y="'+(5+y(f*peak))+'">'+Math.round(100*peak*f)+'%</text>')+
 join(yearlist,(t,j)=>'<text x="'+x(j)+'" y="346" text-anchor="middle">'+t+'</text><text x="'+x(j)+'" y="368" text-anchor="middle">'+fmt(years[j].length)+'편</text>')+'</g>';
 chart+=trendLight(i,series.find(s=>s.k==i).pts,x,y);
 for(let {k,pts:p} of series.sort((a,b)=>Number(a.k==i)-Number(b.k==i))){
 let path=d3.line().defined(v=>v!==null).x((v,j)=>x(j)).y(y).curve(d3.curveMonotoneX)(p),on=k==i;if(!path)continue;
 chart+='<g data-line="'+k+'" style="cursor:pointer"><path fill="none" stroke="'+(on?'#f9faff':T[k][2])+'" opacity="'+(on?1:.39)+'" stroke-width="'+(on?1.7:1.2)+'" d="'+path+'"/>'+join(p,(v,j)=>v===null?'':skyPoint(k,x(j),y(v),on?5.3:2.45,on,T[k][0]+' · '+yearlist[j]+' · '+count(years[j],k)+' / '+years[j].length,'data-when="'+yearlist[j]+'년 설명문" data-amount="'+fmt(count(years[j],k))+'" data-base="'+fmt(years[j].length)+'" data-ratio="'+pct(v,1)+'"')+(on?'<text fill="#f3f6fd" text-anchor="middle" font-size="17" font-weight="650" stroke="#05070c" stroke-width="6" paint-order="stroke" x="'+x(j)+'" y="'+(y(v)-21)+'">'+pct(v,1)+'</text>':''))+'</g>'
 }
 chart+='</svg>';
 out=filters+'<div class="report"><div class="row"><h3>'+sw(i)+'　'+T[i][0]+'　<small>'+T[i][1]+'</small></h3><span class="meta">분석 본문 '+fmt(data.length)+'편</span></div><div class="series"><div class="wide">'+(data.length?chart:'<p class="empty">해당 구간의 본문이 없습니다.</p>')+'</div><div class="legend">'+join(K,k=>'<button data-line="'+k+'" class="'+(k==i?'active':'')+'">'+sw(k)+T[k][0]+'<span>'+pct(count(data,k),data.length)+'</span></button>')+'</div></div></div>'+
 '<div class="spread">'+join([[a,m,'2021–2025'],[b,n,'2022–2026']],([arr,h,t])=>'<div class="report"><div class="meta">'+t+'</div><div class="big">'+pct(h,arr.length)+'</div><p>'+fmt(h)+' / '+fmt(arr.length)+'편</p></div>')+'</div><p class="note">두 기간은 4년이 겹칩니다. 2021년과 2026년의 기관별 공개량도 다릅니다. 그래프의 비율은 해당 연도의 분석 가능한 작품 중 선택한 주제의 단어가 등장한 비율입니다.</p>';
 }else{
 let groups=sub=='source'?Object.entries(S).filter(([k])=>!noUsi||k!='USI').map(([k,t])=>[t,base(body.filter(r=>r.source==k))]):sub=='degree'?uniq(all.map(r=>r.level)).map(k=>[k,data.filter(r=>r.level==k)]):[['전체',data]];
 const moving=['source','degree'].includes(sub);
 let heat='<div class="wide heat'+(moving?' heatWave':'')+'"><table><thead><tr><th>담론</th>'+join(groups,([name,arr])=>'<th>'+name+'<small>'+fmt(arr.length)+'편</small></th>')+'</tr></thead><tbody>'+join(K,(k,row)=>'<tr><td><button data-series="'+k+'">'+sw(k)+T[k][0]+'</button></td>'+join(groups,([t,g],col)=>{let n=count(g,k);
 if(moving){
  const share=pct(n,g.length);
  return '<td class="lumen" style="--delay:'+(row*36+col*72)+'ms;--tint:'+T[k][2]+';--intensity:'+Math.min(.88,1.26*n/(g.length||1))+';--amount:'+(100*n/(g.length||1))+'%"><button data-heat="'+k+'" data-column="'+col+'" aria-label="'+esc(t+' · '+T[k][0]+' · '+n+'편 · '+share)+'" '+(n?'':'disabled')+'><span class="count">'+fmt(n)+'편</span><span>'+share+'</span></button></td>'
 }
 return '<td class="lumen" style="--tint:'+T[k][2]+';--intensity:'+Math.min(.88,1.26*n/(g.length||1))+'"><span class="count">'+n+'편　</span>'+pct(n,g.length)+'</td>'})+'</tr>')+'</tbody></table></div>';
 out=filters+(sub==='source'?'<p class="note">30개 출처를 좌우로 넘겨 보세요. 출처별 표본 수는 설명을 확인한 작품 기준입니다.</p>':'')+heat+'<div class="note">한 작품이 여러 담론에 포함됩니다. 열마다 분석 가능한 본문의 수가 다릅니다. '+(moving?'선의 길이는 해당 집단에서 차지하는 비율입니다. 수치를 누르면 해당 작품이 열립니다. ':'색이 진할수록 그 집단에서 비중이 높습니다. ')+(sub=='source'?'같은 작품이 두 기관에 소개됐다면 각각 집계합니다.':'')+'</div>'
 if(moving){
  html('other',intro+out);
  const table=$('#other .heatWave');
  table.onclick=e=>{
   const b=e.target.closest('[data-heat]');if(!b)return;
   const [name,g]=groups[+b.dataset.column],k=b.dataset.heat;
   openGroup(name+' · '+T[k][0],g.filter(r=>has(r,k)),'분석 본문 '+fmt(g.length)+'편')
  };
  return
 }
 }
 html('other',intro+out)
}
const searchIn=(a,q)=>!q.trim()?a:a.filter(r=>[r.id,r.title,r.author,r.school,r.studio,r.year,r.award,selectionText(r),...[...r.codes].map(k=>T[k].slice(0,2).join(' ')),S[r.source],matchedWords(r),...(r.subtags?Object.keys(r.subtags).map(t=>D.branches[t][0]+' '+D.branches[t][1]):[])].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
function archive(){
 html('other',(D.audit?.probes[f.pool]?'<button class="txlink" data-probes="1">세부 경향으로 돌아가기</button><p class="note">'+esc(poolName())+'</p>':'')+'<div class="row"><h2>작품 색인</h2><button class="secondary" data-csv="1">CSV 저장</button></div><div class="filters"><input type="search" id="q" value="'+esc(listQuery)+'" placeholder="작품명, 설계자, 학교, 상명, 담론 검색" aria-label="색인 검색">'+select('source','전체 기관',Object.entries(S))+select('year','전체 연도',yearlist.map(y=>[y,y]).concat([['a','2021–25'],['b','2022–26']]))+select('degree','전체 과정',uniq(all.map(r=>r.level)).map(v=>[v,v]))+select('topic','전체 담론',K.map(k=>[k,T[k][0]]).concat([['none','미분류'],['GI','전용 · 연결'],['GIA','전용 · 연결 · 공동 이용']]))+(D.audit?.probes[f.pool]?select('pool','전체 표본',[...pools.slice(1),[f.pool,poolName()]]):'')+'<button class="quiet" data-reset="1">초기화</button></div>'+gradeBar()+(f.source==='KIA'?'<p class="note">공식 자료에서 확인한 수상작 58편 중 졸업설계로 대조된 3편을 표시합니다. <a class="txlink" href="./guide.html#kia">졸업설계 여부 미확인 55편 보기</a></p>':'')+archiveTools()+skyGuide()+'<div id="results"></div>')
 if(new URLSearchParams(location.search).get('view')==='list'){
  const u=new URL(location.href);
  for(const k of ['pool','source'])f[k]?u.searchParams.set(k,f[k]):u.searchParams.delete(k);
  history.replaceState(history.state,'',u)
 }
 id('q').oninput=e=>{limit=50;listQuery=e.target.value;results()};results()
}
const archiveKey='diploma-atlas.archive.layout';
let archiveLayout='list',archiveObserver;
try{if(localStorage.getItem(archiveKey)==='grid')archiveLayout='grid'}catch{}
const initialLayout=new URLSearchParams(location.search).get('layout');
if(['grid','list'].includes(initialLayout))archiveLayout=initialLayout;
function archiveTools(){
 const view=(value,label,path)=>'<button data-layout="'+value+'" aria-controls="results" aria-pressed="'+(value===archiveLayout)+'"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'+label+'</button>';
 return '<div class="archiveTools"><span class="meta" id="listcount" aria-live="polite"></span><div role="group" aria-label="색인 보기 방식">'+
  view('list','목록','M1 3h2m2 0h10M1 8h2m2 0h10M1 13h2m2 0h10')+
  view('grid','썸네일','M1.5 1.5h5v5h-5zM9.5 1.5h5v5h-5zM1.5 9.5h5v5h-5zM9.5 9.5h5v5h-5z')+
  '</div><button class="txlink" data-go="map">지도 보기</button></div>'
}
function switchArchive(layout){
 if(layout===archiveLayout)return;
 // Keep the first visible work in sight when switching deep in the index.
 const bar=$('.archiveTools'),root=id('results'),edge=bar.getBoundingClientRect().bottom;
 let anchor;
 if(root.getBoundingClientRect().top<edge){
  const tiles=root.querySelectorAll('[data-work]');
  for(const tile of tiles)if(tile.getBoundingClientRect().bottom>edge+12){anchor=tile.dataset.work;break}
 }
 archiveLayout=layout;
 try{localStorage.setItem(archiveKey,layout)}catch{}
 for(const b of bar.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',String(b.dataset.layout===layout));
 if(initialLayout){
  const url=new URL(location.href);url.searchParams.set('layout',layout);history.replaceState(history.state,'',url)
 }
 clearStars();results();
 if(anchor){
  const tile=root.querySelector('[data-work="'+anchor+'"]');
  if(tile)window.scrollBy(0,tile.getBoundingClientRect().top-edge)
 }
}
function printTile(r){
 return '<button class="printTile" data-work="'+r.uid+'"><span class="plate" data-plate="'+r.uid+'">'+(r.cover?'':'이미지 없음')+'</span>'+
  '<span class="printMeta">'+esc(S[r.source])+' · '+r.year+'</span><b>'+esc(r.title)+'</b>'+
  '<small>'+esc(r.author)+'</small>'+selectionNote(r)+wordNote(r)+'</button>'
}
// Only decode works near the viewport. Each tile owns its URL until load,
// independent of the map's small, rotating hover cache.
async function loadPlate(host){
 const r=by[host.dataset.plate];
 if(!r?.cover)return;
 await previewTask;
 if(!host.isConnected||tab!=='list')return;
 const img=new Image(),blob=previewBlob(r);
 img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
 const url=blob?URL.createObjectURL(blob):'';
 img.onload=()=>{if(url)URL.revokeObjectURL(url);img.classList.add('ready')};
 img.onerror=()=>{
  if(url&&img.src===url){URL.revokeObjectURL(url);img.src=r.cover;return}
  host.textContent='이미지 없음'
 };
 host.replaceChildren(img);
 img.src=url||r.cover
}
function showPrints(works,root){
 let shown=0;
 const more=document.createElement('button');
 more.className='secondary more';more.textContent='50편 더 보기';
 root.append(more);
 const observer=new IntersectionObserver(entries=>{
  if(!root.isConnected||observer!==archiveObserver||tab!=='list')return;
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue;
   observer.unobserve(target);
   if(target===more)append();else loadPlate(target)
  }
 },{rootMargin:'450px 0px'});
 archiveObserver=observer;
 function append(){
  const end=Math.min(works.length,shown?shown+50:limit);
  if(shown>=end)return;
  const batch=document.createElement('template');
  batch.innerHTML=join(works.slice(shown,end),printTile);
  for(const plate of batch.content.querySelectorAll('[data-plate]'))observer.observe(plate);
  more.before(batch.content);shown=end;limit=Math.max(limit,end);
  if(shown<works.length){more.textContent=fmt(Math.min(50,works.length-shown))+'편 더 보기';observer.observe(more)}else more.remove()
 }
 more.onclick=append;
 append()
}
function matchedWords(r){
 const g=D.audit?.probes[f.pool];if(!g)return '';
 const a=g.items[r.uid]||[];return [...new Set(a)].join(' · ')
}
function wordNote(r){
 let s=matchedWords(r);if(!s)return '';
 let intro=f.pool.endsWith('rest')?'대범주 검출어':f.pool.endsWith('flag')?'문맥 확인':'분류 근거';
 return '<span class="matchedTerms">'+intro+'　'+esc(s)+'</span>'
}
function updateStageCounts(){
 const buttons=document.querySelectorAll('#other [data-grade-count]');
 if(!buttons.length)return;
 const p={...f,pool:''};
 const candidates=searchIn(base(all.filter(r=>matches(r,p))),listQuery);
 const counts={'':candidates.length,S:0,A:0,B:0,C:0};
 for(const r of candidates)counts[gradeOf(r)]++;
 for(const label of buttons)label.textContent=fmt(counts[label.dataset.gradeCount])
}
function results(){
 updateStageCounts();
 let a=searchIn(rows,listQuery);html('listcount',fmt(a.length)+'편'+(f.pool&&!gradeKeys.includes(f.pool)&&!D.audit?.probes[f.pool]?'　'+esc(poolName()):'')+(f.school?'　'+esc(f.school):'')+(f.omit?'　멘드리시오 제외':''));
 archiveObserver?.disconnect();archiveObserver=null;
 const root=id('results'),grid=archiveLayout==='grid';
 root.className=grid?'printGrid':'projectlist';
 $('#other .skyGuide').hidden=grid;
 if(grid&&a.length){root.replaceChildren();showPrints(a,root);return}
 html('results',join(a.slice(0,limit),r=>'<button data-work="'+r.uid+'" class="result"><small>'+r.id+'</small><b>'+esc(r.title)+selectionNote(r)+wordNote(r)+'</b><small>'+esc(r.author)+'</small><small>'+S[r.source]+'　'+r.year+'</small><small class="constellation">'+skyRow(r)+'</small></button>')+(a.length>limit?'<button class="secondary more" data-more="1">50편 더 보기</button>':!a.length?'<p class="empty">조건에 맞는 작품이 없습니다.</p>':''))
}
function csv(){
 let keys=['id','year','title','author','school','source','level','url','award','선정 단계','tier','awardUrl','archiveUrl','선정 이력','codes','x','y','PC1','PC2','PC3','세부 담론','이전 대범주','제목 단서'],data=searchIn(rows,listQuery).map(r=>({...r,'세부 담론':Object.keys(r.subtags).map(t=>D.branches[t][0]).join(' / '),'이전 대범주':D.audit.previous[r.uid]?.[0]||'','제목 단서':(D.audit.titleHints[r.uid]||[]).map(k=>T[k][0]).join(' / '),'선정 단계':gradeOf(r)||'','선정 이력':selectionText(r)}));
 if(D.audit?.probes[f.pool]){
  keys.push('세부 탐색 조건','분류 근거');data=data.map(r=>({...r,'세부 탐색 조건':poolName(),'분류 근거':matchedWords(r)}))
 }
 let quote=s=>'"'+String(s??'').replace(/^[=+@-](?![0-9])/,"'$&").replaceAll('"','""')+'"';
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+keys.join(',')+'\r\n'+data.map(r=>keys.map(k=>quote(k.startsWith('PC')?r.pc?.[+k[2]-1]:r[k])).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Diploma-Atlas-'+data.length+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
const lensNames={PCA:'주제 유사도',cluster:'세부 담론 군집',X:'세 축 선택',method:'설계 접근법',refs:'기준작 근접성',rare:'담론 희소성'};
function hints(){
 let el=id('mapHint');if(!el)return;
 el.hidden=mode!='xy';if(el.hidden)return;
 if(spaceMode()){
  const [long,short]=spaceText();
  el.innerHTML='<span>'+long+'</span><small>'+short+'</small><button data-guide="1">'+lensNames[curve]+' 읽는 법</button>';return
 }
 let text={PCA:'15개 주제의 조합이 비슷할수록 가까이 모입니다.',X:'세 주제의 검출 여부에 따라 여덟 곳에 모입니다.'}[curve]
 let mini={PCA:'가까울수록 주제 조합이 비슷합니다',X:'세 주제로 나눈 여덟 가지 조합'}[curve]
 el.innerHTML='<span>'+text+'</span><small>'+mini+'</small><button data-guide="1">'+(curve=='PCA'?'PCA 읽는 법':'XYZ 읽는 법')+'</button>';
}
function trio(){
 return axes.map(k=>T[k][0])
}
function combRows(){
 return [7,6,5,3,4,2,1,0].map(bits=>{
 let rows=list3.filter(q=>q.raw.every((v,i)=>(v>0)===!!(bits&(4>>i)))).map(q=>q.r)
 return {bits,rows,label:trio().filter((_,i)=>bits&(4>>i)).join(' · ')||'세 조건 모두 없음'}
 })
}
function whichGroup(k){
 let group=combRows().find(g=>g.bits==k);
 if(!group)return;
 drawer('해당 조합의 작품','<button class="txlink" data-guide="1">조합표로 돌아가기</button><h2>'+group.label+'</h2><p>'+fmt(group.rows.length)+'편'+(group.rows.length>60?' 중 앞의 60편':'')+'</p><div class="btnlist">'+list(group.rows,60)+'</div>')
}
function readVolume(){
 if(spaceMode()){readSpace();return}
 let pca=curve=='PCA',marks='XYZ';
 let desc={PCA:'비슷한 주제의 작품을 찾으려면',X:'직접 고른 세 주제를 비교하려면'}[curve]
 let note={PCA:'작품 한 편에 표시된 15개 주제의 조합을 세 방향으로 압축했습니다. 가까운 두 별을 눌러 실제로 어떤 주제를 공유하는지 확인하세요.',X:'화면 위에서 X, Y, Z에 담론을 하나씩 고르세요. 각 주제가 설명문에 등장하면 그 축의 이름이 붙은 쪽으로, 없으면 반대쪽으로 갑니다.'}[curve]
 let axesInfo=pca?['기존 자산 전용, 공동 이용, 지역과 생산, 도시 연결이 함께 나타날수록 값이 커집니다.','공동 이용·주거 쪽에서 높고, 자원·기후·구축 쪽에서 낮은 경향이 있습니다.','학습·문화와 기억 쪽에서 높고, 주거·기후·유형 쪽에서 낮은 경향이 있습니다.']:axes.map(k=>'관련 표현 예시　'+({G:'재사용, 리모델링, 증축',H:'기억, 유산, 정체성',E:'학교, 전시, 교육',F:'디지털, 가상, 알고리즘',N:'감각, 지각, 음향',T:'유형학, 원형, 표준화',M:'목재, 모듈, 구조',K:'기후, 홍수, 탄소',L:'생태, 습지, 서식지',J:'재활용, 순환, 빗물',B:'농업, 제작, 공방',D:'주거, 아파트, 공동생활',C:'돌봄, 건강, 노인',A:'공공 공간, 개방, 공유',I:'단절, 연결, 도시 조직'})[k]);
 let part='<div class="axisInfo">'+join(axesInfo,(s,i)=>'<div><b>'+(pca?'PC'+(i+1):marks[i])+'</b><div><strong>'+(pca?'전체 차이의 '+D.pca[i]+'%':trio()[i])+'</strong><p>'+s+'</p></div></div>')+'</div>'
 let ex=pca?'<p>세 축은 작품 간 주제 차이의 38.03%를 설명합니다. 화면에서 겹쳐도 앞뒤 거리가 다를 수 있습니다. 회전한 뒤 작품의 설명문과 분류 근거를 함께 보세요.</p>':'<p>세 조건에 각각 있음과 없음이 있어 조합은 8가지입니다. 같은 무리 속 점의 간격은 겹침을 푼 결과입니다. 조건이 얼마나 강한지는 나타내지 않습니다.</p><h3>현재 화면의 조합별 작품 수</h3><p>진하게 표시한 글자가 해당 조건입니다. 행을 누르면 그 조합의 작품이 열립니다.</p><div class="comboList">'+join(combRows(),g=>'<button data-bits="'+g.bits+'" '+(!g.rows.length?'disabled':'')+' style="--portion:'+100*g.rows.length/Math.max(1,list3.length)+'%"><span class="flag3" aria-hidden="true">'+join([4,2,1],(m,i)=>'<i class="'+((g.bits&m)?'yes':'')+'">'+marks[i]+'</i>')+'</span><span>'+g.label+'</span><b>'+fmt(g.rows.length)+'편</b></button>')+'</div>'
 let choices=join(Object.keys(lensNames),k=>'<button data-lens="'+k+'" aria-pressed="'+(k==curve)+'">'+lensNames[k]+'</button>')
 drawer('입체 지도 읽는 법','<div class="reader"><div class="readLenses">'+choices+'</div><h2>'+desc+'</h2><p>'+note+'</p>'+part+ex+'<button class="primary" data-returnscene="1">이 지도로 돌아가기</button><h3>작품을 살피는 방법</h3><p>확대하면 화면 안의 세부 담론이 나타납니다. 숫자는 해당 담론으로 분류한 현재 화면의 작품 수입니다. 이름을 누르면 작품과 분류 근거을 확인할 수 있습니다. 더 확대하면 작품명이 보입니다.</p><p>입체 지도는 기본으로 천천히 회전합니다. 기기에서 동작 줄이기를 켜면 정지 상태로 시작합니다. 드래그나 확대·축소를 마친 뒤 3초가 지나면 부드럽게 다시 회전합니다. 회전 정지를 누르면 분류를 바꿔도 멈춰 있습니다. 자동 회전 버튼으로 다시 시작할 수 있습니다. Shift를 누르고 끌면 평행 이동합니다. 터치 화면에서는 두 손가락을 사용하세요. 전체 보기로 처음 시점에 돌아옵니다.</p><p>겹침 분리를 끄면 같은 좌표에 놓인 작품이 한 점으로 겹칩니다. 다시 켜면 개별 작품을 골라 읽을 수 있습니다.</p><button class="txlink" data-probes="1">세부 경향 비교</button></div>')
}
function guide(){
 if(!D||boot)return;
 if(mode=='xy'){readVolume();return}
 let entries={
 land:['점 하나가 작품 한 편입니다','15개 담론을 원 둘레에 놓았습니다. 여러 주제가 함께 나타나면 그 사이에 점을 배치하고, 겹치는 점은 살짝 벌렸습니다. 원 중심은 평균이나 우수성을 뜻하지 않습니다.','영역색을 켜 보세요','주변 작품에서 상대적으로 두드러지는 담론에 색이 생깁니다. 넓이가 작품 수를 뜻하지는 않습니다. 원 둘레의 이름에 마우스를 올리거나 모든 담론에서 하나를 고르면 그 주제만 강조됩니다.'],
 stack:['높이가 공개 연도입니다','아래부터 2021년, 맨 위는 2026년입니다. 한 층 안에서는 평면 지도와 같은 좌표를 사용합니다.','같은 작품은 어떻게 세나요?','전체에서는 첫 공개 연도에 한 번만 놓습니다. 한 해를 선택하면 그해 다른 기관에 다시 등장한 작품도 포함합니다.'],
 split:['어떤 담론의 비중이 달라졌을까?','기준 시기는 파랑, 비교 시기는 주황입니다. 한 시기 안에서는 중복 작품을 합치고, 분류되지 않은 작품까지 포함해 분석 가능한 모든 설명문을 분모로 씁니다. 두 비율의 차이는 반올림 전에 계산한 퍼센트포인트(%p)입니다.','작품까지 확인하기','담론 행을 고르면 두 시기의 편수와 비율이 표시됩니다. 편수를 눌러 원문이 있는 작품을 보거나 작품 위치 대조에서 밝게 빛나는 해당 담론의 작품을 확인하세요. 가운데 손잡이로 좌우 범위를 조절합니다.'],
 net:['어떤 담론이 함께 등장할까?','별은 담론입니다. 별이 클수록 해당 담론을 언급한 작품이 많습니다. 담론 한 쌍을 선 하나로 잇습니다. 현재 보이는 연결 중 값이 클수록 선이 굵고 선명합니다. 전체 화면에서는 상위 26쌍까지 연결합니다. 별을 누르면 해당 담론을 고정하고 모든 연결을 봅니다.','편수와 연관도','편수는 두 담론이 함께 나온 작품 수입니다. 연관도는 이 수를 각 담론의 작품 수의 기하평균으로 나눈 값입니다. 작품이 적을 때도 큰 값이 나올 수 있어 편수를 함께 표시합니다. 함께 등장한다는 사실만으로 두 담론의 인과관계를 알 수는 없습니다.']
 }[mode]
 drawer('지도 읽는 법','<div class="reader"><h2>'+entries[0]+'</h2><p>'+entries[1]+'</p><h3>'+entries[2]+'</h3><p>'+entries[3]+'</p>'+(mode=='land'?'<button class="primary" data-viewareas="1">영역색 살펴보기</button><p>확대하면 세부 담론의 이름과 현재 화면의 해당 작품 수가 나타납니다. 한 작품이 여러 담론에 포함될 수 있습니다. 이름을 누르면 작품 목록이 열리고, 더 확대하면 작품명이 보입니다.</p><p>가는 선은 같은 주제 조합을 가진 일부 이웃을 이으며, 전환 중 궤적은 같은 작품의 이동입니다.</p>':'')+(surveys()?'':'<h3>연도와 작품 수</h3><p>큰 수는 이 화면에 표시할 수 있는 작품 수, 옆의 작은 수는 조건에 포함되는 전체 작품 수입니다. 연도를 누르거나 재생하고, 지도에 초점을 둔 채 대괄호 키로 앞뒤 연도를 선택하세요.</p>')+'<h3>입체 지도 선택하기</h3><div class="btnlist">'+join([['PCA','비슷한 주제의 작품 찾기'],['X','주제 세 개 직접 고르기']],([k,t])=>'<button data-lens="'+k+'">'+t+'<small>'+lensNames[k]+'</small></button>')+'</div><h3>담론 목록</h3><button class="txlink" data-probes="1">세부 경향 비교</button><div class="btnlist">'+join(K,k=>'<button data-theme="'+k+'">'+sw(k)+T[k][0]+'<small>'+T[k][1]+'</small></button>')+'</div><button class="secondary" data-checks="yes">분류 검증 보기</button></div>')
}
function detailOfProbe(r){
 let g=D.audit?.probes[f.pool],keys=g?.items[r.uid];
 let note=['N0029','N0076','N0124','N0560','N0564'].includes(r.id)?'<p>이 작품의 기존 디지털 매개 판정에는 이탈리아어 전치사 ai가 잡혔습니다. 인공지능의 근거로 볼 수 없습니다.</p>':'';
 if(g&&f.pool.startsWith('deep_')&&keys){
 let held=f.pool.endsWith('rest'),flag=f.pool.endsWith('flag');
 return note+'<h3>'+esc(g.name)+'</h3><p>'+esc(keys.join(' · '))+'</p><p>'+(held?'기존 대범주를 검출한 말입니다. 세부 주제를 정하기에 단서가 부족합니다.':flag?'다른 의미로 쓰일 수 있어 원문 확인이 필요한 표현입니다.':'설명문에 이 표현이 등장합니다. 설계의 핵심 논지인지는 원문과 도면을 함께 확인하세요.')+'</p>'
 }
 return note+(keys?'<h3>'+esc(g.name)+'</h3><p>'+(keys.length?'분류 근거　'+esc(keys.join(' · ')):'두 어휘군 모두 검출되지 않았습니다.')+'</p>':'')
}
function fineTopics(items){
 const {refined,totals}=D.audit;
 const action=(key,label,n)=>'<button data-readset="'+key+'" '+(!label?'aria-label="'+esc(D.audit.probes[key].name)+' '+n+'편" ':'')+(!n?'disabled':'')+'>'+label+' <b>'+fmt(n)+'</b></button>';
 const rows=items.slice(0,9).sort((a,b)=>b[7]-a[7]);
 return '<div class="refinement"><h3>‘그 외’에 어떤 주제가 남았을까?</h3><p class="note">아홉 대범주의 ‘그 외’ '+fmt(totals.기존)+'건을 다시 검색했습니다. 43개 세부 어휘군을 추가해 '+fmt(totals.추가)+'건에서 관련 표현을 찾았고 '+fmt(totals.보류)+'건은 판단을 보류했습니다. 한 작품이 여러 담론에 포함돼 실제 작품은 2,365편입니다.</p><p class="note">막대는 대범주 안에서 작품을 한 번씩 셉니다. 세부 항목은 중복될 수 있습니다. 항목을 누르면 작품 목록에서 검출어와 원문을 확인할 수 있습니다.</p>'+
 join(rows,([k,l,h,n,a,b,c,old])=>{
  const {sub,found,rest,risk,freq}=refined[k],parts=[a,b,c,found[2],rest[2]];
  return '<div class="probe expandedProbe"><h3>'+sw(k)+T[k][0]+'<small>'+fmt(n)+'편</small></h3><div><div class="probeBar" aria-hidden="true">'+join(parts,x=>'<i style="width:'+100*x/n+'%"></i>')+'</div><div class="probeNames">'+join([l+'만',h+'만','두 어휘군 모두','추가 검출','판단 보류'],(title,i)=>action(i<3?'pair'+k+i:i==3?found[0]:rest[0],'<i></i>'+title,parts[i]))+'</div>'+
  '<details '+(k=='D'?'open':'')+'><summary>기존 ‘그 외’ '+fmt(old)+'편 중 '+fmt(found[2])+'편에서 추가 검출 · '+pct(found[2],old)+'</summary>'+
  '<div class="deepList"><div><span>세부 어휘</span><span>기존 그 외 중</span><span>대범주 전체 중</span></div>'+
  join(sub,([key,label,total,full])=>'<div style="--portion:'+100*total/old+'%;--shade:'+T[k][2]+'"><span>'+label+'</span>'+action(key,'',total)+action(key+'all','',full)+'</div>')+
  '</div><p class="residual">판단 보류 작품에서 자주 나온 대범주 검출어　'+join(freq,([s,x])=>esc(s)+' ('+x+')　')+'</p><div class="auditLinks">'+action('pair'+k+'3','기존 그 외',old)+(risk[2]?action(risk[0],'문맥 확인 필요',risk[2]):'')+'</div></details></div></div>'
 })+'<p class="note">새 어휘는 설명문에서 발견한 표현입니다. 예를 들어 주거지가 대지 주변 설명에만 나오거나 기후위기가 배경으로만 쓰인 경우가 있습니다. 세부 어휘만으로 설계의 중심 주제를 확정할 수 없습니다.</p><p class="note">‘문맥 확인 필요’는 기존 ‘그 외’에서 지명, 동음이의어, 다른 의미로 쓰일 수 있는 표현을 별도 표시한 목록입니다. 추가 검출 및 판단 보류와 중복됩니다. 대범주와 지도 좌표는 기존 집계를 유지했습니다.</p></div>'
}
function splitTopics(){
 let items=D.audit.counts;
 let examples=['N0093','N2335','N0982','N1545','N0443'];
 let b=join(items.slice(9),([l,n,m,y,t],i)=>{let r=all.find(o=>o.id===examples[i]);return '<div class="probe extra"><button data-readset="extra'+i+'">'+l+' <b>'+n+'편</b><small>'+m+'개 기관 · '+y+'개 연도 · 기존 미분류 '+t+'편</small></button><button data-work="'+r.uid+'">'+esc(r.title)+'<small>'+S[r.source]+'　'+r.year+'</small></button></div>'})
 return '<div class="report probes">'+fineTopics(items)+'<p class="note">어휘는 설계 논지를 검토할 단서입니다. 이탈리아어 전치사 ai가 AI로 집계된 5편을 확인해 세부 검색에서는 대문자 AI만 약어로 인정했습니다. 비교를 위해 기존 대범주 수치는 유지합니다.</p><h3>여러 범주에 흩어진 의제</h3><p class="note">왼쪽은 전체 설명문에서 찾은 후보입니다. 오른쪽 작품을 열어 대범주가 놓친 논점을 확인하세요. 언어별 표현과 문맥에 따라 검출 차이가 있어 빈도 순위로 해석할 수 없습니다.</p>'+b+'</div>'
}
function auditSets(k,prior=false){
 const groups=[[],[],[]];
 for(const [uid,v] of Object.entries(D.audit.validation.labels)){
  const r=by[uid],sub=k.length>1,was=D.audit.previous[uid];
  const x=prior?was[+sub].includes(k):sub?!!r.subtags[k]:r.codes.includes(k),y=sub?v.sub.includes(k):v.main.includes(k);
  if(x||y)groups[x&&y?0:x?1:2].push(r)
 }
 return groups
}
function validationOverview(){
 const test=D.audit.validation,n=Object.keys(test.labels).length;
 function table(keys,label){
  const totals=[[0,0,0],[0,0,0]];
  function row(name,sets){
   const ratio=(a,b)=>b?pct(a,b):'—';const [tp,fp,fn]=sets[0],a=tp+fp,b=tp+fn,[p,f,u]=sets[1];
   return '<tr><th scope="row">'+name+'</th><td>'+a+'</td><td>'+b+'</td><td>'+tp+'</td><td>'+ratio(tp,a)+'</td><td>'+ratio(tp,b)+'</td><td>'+ratio(2*p,2*p+f+u)+'</td><td>'+ratio(2*tp,a+b)+'</td></tr>'
  }
  const body=join(keys,k=>{
   const sets=[false,true].map((prev,i)=>auditSets(k,prev).map((g,j)=>{totals[i][j]+=g.length;return g.length}));
   const title=k.length>1?D.branches[k][0]:T[k][0];
   return row('<button data-auditkey="'+k+'">'+sw(k[0])+esc(title)+'</button>',sets)
  });
  return '<div class="wide"><table class="auditTable" aria-label="'+label+'"><thead><tr><th>'+label+'</th><th>분류</th><th>판독</th><th>일치</th><th>정밀도</th><th>재현율</th><th>이전 F1</th><th>현재 F1</th></tr></thead><tbody>'+row('합계',totals)+body+'</tbody></table></div>'
 }
 function summary(keys,name){
  const sets=[true,false].map(old=>keys.reduce((a,k)=>auditSets(k,old).map((g,i)=>g.length+a[i]),[0,0,0]));
  return '<tr><th scope="row">'+name+'</th>'+join(sets,([tp,fp,fn])=>'<td>'+pct(tp,tp+fp)+'</td><td>'+pct(tp,tp+fn)+'</td><td>'+pct(2*tp,2*tp+fp+fn)+'</td>')+'</tr>'
 }
 return '<div class="report"><h3>설계 설명에서 어떤 담론을 더 찾았을까?</h3><p class="note">기존 판독과 겹치지 않는 '+test.sourceCount+'개 출처 '+n+'편에서 두 분류 방식을 비교했습니다. 같은 작품의 설명문에 기존 문맥 규칙만 적용한 결과와 문장 의미까지 반영한 결과를 대조했습니다.</p>'+
 '<div class="wide"><table class="auditTable summary19"><thead><tr><th></th><th colspan="3">문맥 규칙</th><th colspan="3">규칙 + 의미</th></tr><tr><th>구분</th>'+('<th>정밀도</th><th>재현율</th><th>F1</th>').repeat(2)+'</tr></thead><tbody>'+summary(K,'대범주')+summary(Object.keys(D.branches),'세부 담론')+'</tbody></table></div>'+
 '<p class="note">정밀도는 분류한 항목 중 AI 판독과 일치한 비율, 재현율은 AI가 읽어낸 항목 중 분류기가 찾은 비율입니다. F1은 두 비율의 조화평균입니다. 작품과 담론의 조합을 한 건으로 세어 합산했습니다. 대범주에서는 정밀도와 재현율이 함께 올랐습니다. 세부 담론에서는 놓친 항목이 127건 줄고 오탐은 68건 늘었습니다. 담론명을 누르면 일치하거나 엇갈린 작품을 볼 수 있습니다.</p>'+
 '<details class="auditMore"><summary>의미를 판정한 방법과 오차 범위</summary><p class="note">설명문을 짧은 문장과 겹치는 긴 구간으로 나눴습니다. 다국어 모델 E5로 각 구간을 15개 대범주와 112개 세부 담론에 관한 질문·설계 예시·혼동 사례와 비교했습니다. 문맥 규칙과 이 유사도를 함께 사용해 분류를 추가하거나 제외했습니다. 세부 담론이 확인되면 상위 담론에도 포함합니다.</p><p class="note">작품 단위로 5,000회 복원 추출한 F1 변화의 95% 구간은 '+test.deltaCI.map((bounds,i)=>(i?'세부 담론 ':'대범주 ')+bounds.map(v=>(v>0?'+':'')+(100*v).toFixed(1)).join(' ~ ')+'%p').join(', ')+'입니다. 판독자의 해석 차이는 이 구간에 반영되지 않습니다. 한 작품의 대범주 전체가 일치한 경우는 두 방식 모두 180편 중 11편입니다. 세부 담론 중 디지털 노동·접속 격차, 가뭄·물 부족, 호스피스·요양은 표본에서 판독된 사례가 없어 재현율을 평가할 수 없습니다.</p></details>'+table(K,'대범주')+'<details class="auditMore"><summary>세부 담론 '+Object.keys(D.branches).length+'개 비교</summary>'+table(Object.keys(D.branches),'세부 담론')+'</details>'+
 '<p class="note">초기 144편은 규칙 개발에, 지난 검증 180편은 의미 분류 학습에 사용했습니다. 새 표본에서는 분류 결과를 가린 채 세 AI가 설명문에서 문제의식, 설계 조작과 핵심 프로그램을 판독했습니다. 24편을 다른 AI가 반복 판독했을 때 대범주 F1은 '+esc(test.repeat[0])+', 세부 담론은 '+esc(test.repeat[1])+'였습니다. 같은 모델의 판독이며 외부 전문가 검증은 거치지 않았습니다. 설명문이 없는 작품은 평가에서 제외했습니다. 빈도가 낮은 담론은 편수와 함께 읽어 주세요.</p></div>'
}
function showTestCases(k){
 const name=k.length>1?D.branches[k][0]:T[k][0];
 const sections=join(auditSets(k),(g,i)=>'<h3>'+['양쪽에서 확인','현재 분류에서만 확인','논지 판독에서만 확인'][i]+' · '+g.length+'편</h3>'+join(g,r=>{
  const hits=k.length>1?r.subtags[k]:r.evidence[k],was=D.audit.previous[r.uid][+(k.length>1)].includes(k);
  return '<button class="result" data-work="'+r.uid+'">'+esc(r.title)+'<small>'+esc(part(r))+'</small><small>'+esc(D.audit.validation.labels[r.uid].why)+'</small><small>이전 분류　'+(was?'포함':'미포함')+'</small>'+(hits?'<small>분류 근거　'+esc(hits.join(' · '))+'</small>':'')+'</button>'
 }));
 drawer('분류 검증','<h2>'+esc(name)+'</h2><p class="note">작품별 요약은 설명문을 읽은 AI의 해석입니다. 작품을 선택하면 분류 근거와 출처를 볼 수 있습니다.</p>'+sections)
}
function validity(){
 return validationOverview()+'<div><div class="report prose"><h3>초기 검증에서 확인한 차이</h3><p>15개 지표는 설명문에 어떤 어휘가 등장하는지 보여줍니다. 건축물의 용도, 설계 수법, 사회적 의제가 섞여 있어 이 수치만으로 작품의 주장을 판정하기 어렵습니다.</p><p>초기 5개 기관에서 연도별 두 편씩 뽑은 58편을 별도 AI가 주·부논지로 읽었습니다. 학습과 문화는 어휘 25편 중 10편에서만 판독과 일치했습니다. 생태는 양쪽 모두 6편을 골랐지만 공통 작품은 2편이었습니다.</p></div></div>'+
 '<div class="report"><h3>58편의 지표별 대조</h3><p class="note">κ는 우연에 의한 일치를 보정합니다. 드문 주제는 한두 편의 차이에도 값이 크게 움직입니다. 같은 계열의 AI 판독이며 외부 전문가 검증은 거치지 않았습니다. 주제명을 누르면 두 판정이 달랐던 사례를 볼 수 있습니다.</p><div class="wide"><table><thead><tr><th>담론</th><th>어휘 탐지</th><th>논지 판독</th><th>양쪽 공통</th><th>κ</th></tr></thead><tbody>'+join(D.checks,o=>'<tr><td><button data-dispute="'+o.code+'">'+sw(o.code)+T[o.code][0]+'</button></td><td>'+o.auto+'</td><td>'+o.review+'</td><td>'+o.both+'</td><td>'+o.kappa+'</td></tr>')+'</tbody></table></div></div>'+
 '<div class="report prose"><h3>초기 검증 당시의 제안</h3><p>도시 연결은 보행·교통망, 도시 조직 복구, 여러 건물의 상호 의존으로 구분합니다. 공동 이용은 물리적 출입, 프로그램 공유, 운영 권한을 각각 묻습니다. 전용은 기존 건물의 용도 전환, 구조의 보강·증축, 부재의 이동·재사용으로 구별합니다.</p><p>학습과 문화에서는 교육시설과 전시·공연 용도를 구분하고, 지역과 생산은 농업·생산 기반과 공방·교육 프로그램을 분리합니다. 생태는 일반적 환경 서술과 특정 종·서식지를 위한 공간 개입을 구분합니다. 이 세부 항목들은 다음 검증을 위한 제안입니다.</p></div>'
}
document.addEventListener('click',e=>{
 let d=e.target.closest('button')?.dataset;if(!d)return;
 if(d.probes){closeDrawer();let back=tab=='list'&&D.audit?.probes[f.pool];sub='probes';go('trend');if(back){let b=document.querySelector('#other [data-readset="'+f.pool+'"]');if(b?.closest('details'))b.closest('details').open=true;window.scrollTo(0,probeY);b?.focus({preventScroll:true})}}if(d.checks){sub='check';go('trend')}
 if(d.readset){closeDrawer();if(tab=='trend')probeY=scrollY;if(D.audit?.probes[d.readset]){focusArea='';mode='land';focus3=lock=null;d3.select(cv).interrupt().call(zoom.transform,d3.zoomIdentity)}f=defaults();f.pool=d.readset;listQuery='';limit=50;filtered();go('list')}
 if(d.auditkey){showTestCases(d.auditkey);return}
 if(d.dispute){
 let k=d.dispute,g=Object.values(D.hold).map(o=>by[o.id]),a=g.filter(r=>D.audit.historical[r.uid]?.includes(k)&&!has(D.hold[r.uid],k)),b=g.filter(r=>!D.audit.historical[r.uid]?.includes(k)&&has(D.hold[r.uid],k))
 drawer('검증 표본','<h2>'+T[k][0]+'</h2><h3>어휘에서만 발견 · '+a.length+'편</h3>'+list(a)+'<h3>논지 판독에서만 발견 · '+b.length+'편</h3>'+list(b))
 }
})

function about(){
 drawer('연구 정보','<h2>졸업설계 2021–2026</h2><p>30개 출처의 공개 기록 11,715건을 대조해 11,446편을 색인했습니다. 설명·요약을 확인한 10,738편을 분석했고 대범주를 확인한 10,610편에 평면·PCA 좌표를 부여했습니다.</p>'+join(Object.entries(S),([k,t])=>infoRow(t,fmt(all.filter(d=>d.source==k).length)+'건'))+'<p>선정 단계는 30개 출처의 공개 기록을 기준으로 구분했습니다. S는 최고상·메달, A는 우수상·특별상·설계 우등, B는 심사 후보·학교 추천, C는 공식 졸업전·졸업작품집·학교 저장소에서 확인한 작품입니다. C에는 수상 이력을 확인하지 못한 경우도 있습니다. 기관마다 심사 기준과 공개 범위가 달라 단계별로 작품의 완성도를 비교할 수 없습니다. 전체에서는 같은 작품의 가장 높은 단계를 적용합니다. 기관을 선택하면 그 기관의 기록을 따릅니다. 일부 작품의 전시 연도와 수상 연도가 다릅니다. 2026년을 비롯한 일부 연도는 부분 수집입니다. 영어·한국어·독일어·이탈리아어·프랑스어·일본어 표현에 문맥 규칙을 적용했습니다. 언어별 탐지 범위에는 차이가 있습니다. 소개글이 없는 작품은 담론 통계에서 제외합니다.</p><p>BauNetz의 2021년 공백은 변화량으로 읽지 않습니다. 신영문화재단의 수상 명단만 있는 23건은 별도로 두었습니다. 학위 비교에서는 RIBA Part 1과 Part 2를 각각 학부와 대학원에 대응시켰습니다.</p><h3>무엇을 셌나요?</h3><p>설명문의 문맥 규칙과 다국어 E5 모델의 의미 유사도를 결합해 여러 담론을 부여했습니다. 분류된 항목이 설계의 핵심인지, 실제 공간으로 구현됐을지는 원문과 도면을 대조해야 합니다.</p><div class="actions"><a class="primary" href="guide.html">지도 소개와 설치</a><button class="secondary" data-guide="1">읽는 법</button></div><h3>인터랙션 참고</h3><button class="secondary" data-inspire="1">레퍼런스 10개 살펴보기</button><p>'+link('https://galaxy.opensyllabus.org/','Open Syllabus Galaxy')+'의 줌 탐색, '+link('https://atlas.hks.harvard.edu/explore/productspace/?exporter=country-232&year=2016','Harvard Growth Lab')+'의 관계 강조, '+link('https://pudding.cool/2018/10/city_3d/','The Pudding')+'의 시기 비교를 참고했습니다.</p><small>'+link('RobotoMono-LICENSE.txt','Roboto Mono')+'　/　'+link('d3-license.txt','D3.js')+'　/　'+link('pretendard-license.txt','Pretendard')+'</small>')
}
function find(){
 let q=id('search').value.trim(),a=q?base(searchIn(D.rows,q)):yearlist.flatMap(y=>Object.keys(S).map(source=>all.find(r=>r.main&&r.year==y&&r.source===source&&r.codes)).filter(Boolean));
 html('found','<div class="meta">'+(q?'전체 색인에서 '+fmt(a.length)+'편'+(a.length>60?' · 상위 60편 표시':''):'연도별·기관별 작품 예시')+'</div>'+list(a,60));id('found').scrollTop=0
}
function search(){if(!zoom)return;stop();closeDrawer();id('search').value='';id('finder').showModal();find();id('search').focus()}
id('close').onclick=id('shade').onclick=closeDrawer;id('about').onclick=()=>zoom&&about();id('read').onclick=guide;id('pickall').onclick=sample;
id('searchOpen').onclick=search;id('esc').onclick=()=>id('finder').close();id('search').oninput=find;
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&!id('drawer').hidden){e.preventDefault();closeDrawer();filters(false)}if(e.key=='/'&&!e.target.matches('input,select,textarea')){e.preventDefault();search()}if(e.key=='Enter'&&e.target==id('search')){e.preventDefault();$('#found .result')?.click()}});
document.addEventListener('change',e=>{let k=e.target.dataset.select;if(k=='study'){study=e.target.value;if(study=='USI')noUsi=false;trend()}if(k=='degreeStudy'){degree=e.target.value;trend()}});
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-line],button');if(!b||!zoom)return;let d=b.dataset;
 if(d.guide)guide();if(d.lens){if(tab!='map')go('map');curve=d.lens;setMode('xy','axis');readVolume()}if('bits'in d)whichGroup(d.bits);if(d.returnscene){closeDrawer();cv.focus({preventScroll:true})}if(d.viewareas){closeDrawer();if(!regions)control3('areas');id('regionSelect').focus()}if(d.focus)focusPoint(by[d.focus]);
 if(d.only){closeDrawer();filters(false);openMap();if(surveys())mode='land';setFilter('topic',d.only);mode=='xy'?reset3():zoomTo(1)}
 if(d.lineage)openFamily(by[d.lineage]);if(d.driftwith){driftAnchor=d.driftwith;driftPick='';driftPanel=false;sub='drift';study=degree='';noUsi=false;go('trend')}
 if(d.series){sub='time';trendKey=d.series;study='';degree='';noUsi=false;go('trend')}
 if(d.line){trendKey=d.line;trend()}
 if(d.sub){sub=d.sub;degree=study='';noUsi=false;trend()}
 if(d.exclude){noUsi=!noUsi;if(study=='USI')study='';trend()}
 if('stage' in d){
  setFilter('pool',d.stage);
  document.querySelector('#other [data-stage="'+d.stage+'"]')?.focus({preventScroll:true});
  return
 }
 if(d.layout)switchArchive(d.layout);
 if(d.csv)csv();if(d.more){limit+=50;results()}

 if(d.combo){mode='land';focus3=null;lock=null;f=defaults();f.topic=d.combo;show.mine=true;go('map');mode=='xy'?reset3():zoomTo(1)}
 if('pool'in d||'period'in d||d.omit){closeDrawer();if('pool'in d)f.pool=d.pool;if('period'in d)f.year=d.period;if(d.omit){f.omit=!f.omit;if(f.source=='USI')f.source=f.school=''}filtered();filters(false)}
})



// 3D camera: look at a point in model space, yaw around Y, then pitch.
// Depth increases toward the eye. Perspective, labels and hit tests use the same projected coordinates.
const palette3={USI:'#83afff',BauNetz:'#f7b25e',RIBA:'#5be7d9',AIK:'#f094c9',Shinyoung:'#c6a0ff',
 GSAPP:'#86cddd',ETH:'#ff795d',EPFL:'#fac6b8',SIA:'#c95e88',AA:'#c9e478',RCA:'#6bd698',Bartlett:'#cef6cd',
 GSD:'#ffd15c',SCIArc:'#e1a374',Archiprix:'#7292df',Delft:'#8ae2ff',Tamayouz:'#bbac84',
 JIA:'#e279fa',Sendai:'#c5c2ff',Tokyo:'#a89cde',
 KIA:'#fa9082',EUmies:'#a8ccfc',MIT:'#ef597d',Waterloo:'#fff097',Canadian:'#f6a9ed',
 HKU:'#a7f3b3',RMIT:'#e0a5ff',Kyoto:'#ff9961',Correa:'#72dfeb',NZIA:'#79c69d',target:'#fff'};
const rad3=()=>({yaw:-.61,pitch:.34,k:1,x:curve=='PCA'?.30:0,y:0,z:curve=='PCA'?.12:0});
let cam=rad3(),motion=null,fly=null,orbiting=!reduce,mouse3=new Map(),last3,drag3=false,skipClick=0,showSpace=true,focus3=null,
 list3=[],pins3=[],bounds3=[],axes3=[],lastFrame=0,screen3=new Map(),delay3=0;
const clamp3=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// Year changes only select from the fixed 3D layout. Leave the orbit and controls intact.
let catalog3=null;
function selectYear3(){
 const visible=curve=='PCA'?pts:valid;
 places=list3=visible.map(r=>catalog3.get(r.uid)).filter(Boolean);
 if(focus3&&focus3.source!='target'&&!list3.some(p=>p.r===focus3))focus3=null
}
function build3(){
 localMarker=null;if(spaceMode()){buildSpace();return}
 let pc=curve=='PCA';
 axes3=pc?D.pca.map((p,i)=>'PC'+(i+1)+' · '+p+'%'):axes.map((k,i)=>'XYZ'[i]+' · '+T[k][0]);
 bounds3=pc?[[-1.1,2.3],[-1.45,1.35],[-1.45,1.95]]:[[-1.4,1.4],[-1.4,1.4],[-1.4,1.4]];
 const vec=r=>pc?r.pc:axes.map(k=>r.codes.includes(k)?.89:-.89);
 let groups=d3.group(pc?all.filter(d=>d.pc):all.filter(d=>d.words),r=>vec(r).join('/'));catalog3=new Map();
 for(let g of groups.values()){
 let radius=showSpace?(pc?Math.min(.177,.021*Math.cbrt(g.length)*1.57):Math.min(.42,.134*Math.cbrt(g.length))):0;
 g.forEach((r,i)=>{
 let v=vec(r),seed=parseInt(r.uid,16)>>>0,t=(i+.5)/g.length,phi=i*2.39996322973,u=2*t-1,s=Math.sqrt(1-u*u),dr=g.length<2?0:radius*Math.cbrt(.09+.91*((seed%1021)/1021));
 catalog3.set(r.uid,{r,raw:v,v:[v[0]+dr*s*Math.cos(phi),v[1]+dr*u,v[2]+dr*s*Math.sin(phi)]})})
 }
 selectYear3();
 pins3=targets.map(r=>({r,v:vec(r),raw:vec(r)}));
 if(mine3?.codes){
  const raw=pc?designPCA(mine3.codes):vec(mine3);
  localMarker={r:mine3,v:raw,raw}
 }

 tools3()
}

function glide3(end,duration=750){camGoal=null;
 fly={a:{...cam},b:{...cam,...end},t:performance.now(),duration:reduce?0:duration};requestPaint()
}
const idle3=3000,ramp3=1200;
function deferOrbit3(ms=idle3){
 delay3=performance.now()+ms;lastFrame=0;
}
function halt3(wait=idle3){
 camGoal=null;fly=null;deferOrbit3(wait)
}
function reset3(){halt3();focus3=null;glide3(rad3(),620)}
function aim3(r){
 halt3();if(r.source=='target'){show.mine=true;panel()}
 let point=list3.concat(pins3).find(p=>p.r==r);if(!point)return;
 focus3=r;
 let [x,y,z]=point.v;glide3({x,y,z,yaw:cam.yaw+.38,pitch:.24,k:curve=='PCA'?2.65:2.22},970)
}
function camera3(t){frameCamera(t);
 let dt=lastFrame?Math.min(42,t-lastFrame):0;lastFrame=t;
 if(fly){
 let u=fly.duration?Math.min(1,(t-fly.t)/fly.duration):1,s=d3.easeCubicInOut(u);
 for(let k in cam)cam[k]=fly.a[k]+s*(fly.b[k]-fly.a[k]);if(u>=1)fly=null
 }else if(orbiting&&!camGoal&&!mouse3.size&&!branchHot){
   if(!id('drawer').hidden||id('finder').open)delay3=Math.max(delay3,t);
   else if(t>=delay3){
    if(hover?.r)cleanHover();
    cam.yaw+=dt*.00019*d3.easeCubicInOut(clamp3((t-delay3)/ramp3))
   }
 }
 let mix=1;
 if(motion){mix=d3.easeCubicInOut(Math.min(1,(t-motion.t)/980));if(mix==1)motion=null}
 if(motion||fly||orbiting)requestPaint();
 return mix
}

function zoom3(factor){
 let goal=(camGoal||cam).k;halt3();cameraTarget(90).k=clamp3(goal*factor,.38,13)
}
function input3(){
 cv.setAttribute('tabindex','0');cv.setAttribute('aria-label','담론 지도. 3D에서는 방향키 또는 드래그로 회전, 휠로 확대, 홈 키로 전체 보기');
 cv.addEventListener('keydown',e=>{if(mode!='xy')return;let a={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.15],ArrowDown:[0,-.15]}[e.key];if(a){halt3();glide3({yaw:cam.yaw+a[0],pitch:clamp3(cam.pitch+a[1],-1.54,1.54)},230);e.preventDefault()}if(e.key=='Home')reset3();if(e.key==='+')zoom3(1.3);if(e.key==='-')zoom3(.77)});
 cv.addEventListener('wheel',e=>{
 if(mode!='xy')return;
 e.preventDefault();const last=camGoal;halt3();cleanHover();camGoal=last;
 const g=cameraTarget(76),delta=clamp3(e.deltaY*(e.deltaMode?22:1),-280,280);
 focusZoom(g,g.k*Math.exp(-(e.ctrlKey?.007:.00145)*delta),e.clientX,e.clientY)
 },{passive:false});
 cv.addEventListener('pointerdown',e=>{
 if(mode!='xy'){if(mode!='split')stopFlat();return}
 if(!mouse3.size)halt3();cleanHover();drag3=mouse3.size>0;skipClick=0;
 cv.setPointerCapture(e.pointerId);let v=[e.clientX,e.clientY];mouse3.set(e.pointerId,v);last3=v
 });
 cv.addEventListener('pointermove',e=>{
 if(mode!='xy'||!mouse3.has(e.pointerId))return;
 let a=mouse3.get(e.pointerId),b=[e.clientX,e.clientY],dx=b[0]-a[0],dy=b[1]-a[1];
 if(!drag3&&Math.hypot(b[0]-last3[0],b[1]-last3[1])<3)return;
 drag3=true;mouse3.set(e.pointerId,b);motion=null;
 let g=cameraTarget(mouse3.size>1?19:27);
 if(mouse3.size>1){
  let other=Array.from(mouse3.values()).find(l=>l!==b),dist=v=>Math.hypot(v[0]-other[0],v[1]-other[1]);
  focusZoom(g,g.k*dist(b)/Math.max(1,dist(a)),(other[0]+a[0])/2,(other[1]+a[1])/2);
  dx*=.5;dy*=.5
 }
 if(e.shiftKey||e.buttons==2||mouse3.size>1){
  let u=cameraUnits(g);shiftView(g,dx/u,dy/u)
 }else{
  g.yaw+=dx*.0065;g.pitch=clamp3(g.pitch-dy*.0058,-1.54,1.54)
 }
 });
 function done(e){
 if(!mouse3.has(e.pointerId))return;
 mouse3.delete(e.pointerId);if(!mouse3.size){deferOrbit3();requestPaint()}
 if(drag3){
  skipClick=performance.now()+250;
  if(!mouse3.size&&camGoal){
   let g=camGoal;
   if(!reduce&&e.type=='pointerup'){
    g.yaw+=clamp3((g.yaw-cam.yaw)*.46,-.098,.098);
    g.pitch=clamp3(g.pitch+clamp3((g.pitch-cam.pitch)*.42,-.078,.078),-1.54,1.54)
   }
   camTau=60;requestPaint()
  }
 }
 }

 for(let event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,done);
 cv.addEventListener('contextmenu',e=>{if(mode=='xy')e.preventDefault()});
 document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.camera)control3(b.dataset.camera);if(b.dataset.src3){let k=b.dataset.src3;setFilter('source',k==f.source?'':k)}})
}

const webExamples=[
 ['Landing Love · 3D',[
 ['Shopify BFCM','https://bfcm.shopify.com/','실시간 판매량과 지구본을 한 화면에 놓습니다. 시점이 바뀌어도 전체 수치를 고정하는 방식에 주목하세요.'],
 ['Continuance','https://continuance.ai/','소설을 소개하는 3D 장치가 펼쳐지며 장면을 바꿉니다. 한 대상을 선택할 때 카메라와 정보가 등장하는 순서를 볼 수 있습니다.']
 ]],
 ['Hoverstat.es',[
 ['HFBK Graduates 2025','https://www.graduates.hfbk.net/25/','미술대학 졸업전 아카이브입니다. 마우스가 움직이는 여러 방향을 작품 탐색에 사용합니다.'],
 ['LIDO Map','https://siteplan.lidofestival.co.uk/','축제장 배치도가 시간에 따라 완성됩니다. 하나의 장소에서 시간의 차이를 읽는 방식입니다.'],
 ['Andrew Trousdale','https://andrewtrousdale.com/','연결된 점과 텍스트 색인을 오가며 연구 이력을 탐색합니다. 같은 자료를 두 가지 경로로 찾을 수 있습니다.']
 ]],
 ['Information is Beautiful Awards',[
 ['A Female Constellation','https://susiesyli.com/a-female-constellation/','MoMA 여성 작가의 전시 이력을 별자리로 풀어냅니다. 시대와 투영 방식을 전환하며 개별 작가를 따라가 보세요.'],
 ['All the Buildings in Manhattan','https://tbaldw.in/nyc-buildings/','맨해튼의 건물을 연식·높이·용도에 따라 살펴보는 3D 도시 모델입니다. 데스크톱 Chrome을 권장합니다.'],
 ['Spain Lives in Flats','https://especiales.eldiario.es/spain-lives-in-flats/','스페인 건물의 층수와 주거 방식을 도시별로 비교합니다. 스크롤의 속도와 축척의 변화를 관찰해 보세요.'],
 ['Thunder Roads','https://f1.obumbratta.com/','2021년 F1 레이스를 여러 시각화로 풀어냈습니다. 시간의 흐름과 순위 변화를 함께 읽을 수 있습니다.'],
 ['The Atlas of Economic Complexity','https://atlas.hks.harvard.edu/explore/productspace/?exporter=country-232&year=2016','Product Space에서 특정 품목을 고르면 전체 네트워크에서 그 품목의 관계를 살펴볼 수 있습니다.']
 ]]
];
function inspiration3(){drawer('인터랙티브 웹 레퍼런스','<h2>공간과 데이터를 탐색하는 열 가지 방법</h2>'+join(webExamples,([title,a])=>'<h3>'+title+'</h3>'+join(a,([name,url,note])=>'<div class="ref3">'+link(url,name)+'<p>'+note+'</p></div>')))}
document.addEventListener('click',e=>{if(e.target.closest('[data-inspire]'))inspiration3()});
function nearby3(selected,q,usable,used){
 const pin=pins3.find(a=>a.r===selected);
 if(!pin)return;
 let center=screen3.get(selected.uid);if(!center)return;
 let [x,y]=center,candidates=q.map(a=>({a,dist:d3.sum(a.raw,(v,i)=>(v-pin.raw[i])**2)})).sort((a,b)=>a.dist-b.dist||a.a.r.id.localeCompare(b.a.r.id));
 let labels=0;
 for(let {a,dist} of candidates.slice(0,12)){
 let {x:u,y:v,r}=a;
 if(Math.hypot(u-x,v-y)>Math.min(W,H)*.40||Math.hypot(u-x,v-y)<13||used.slice(1,5).some(([a,b,w,h])=>Math.abs(a-u)<w/2&&Math.abs(b-v)<h/2))continue;
 line(x,y,u,v,'#f7f7fb65',.8,[2,3]);circle(u,v,4.3,palette3[r.source],'white',1);
 if(!show.label||labels>=(W<600?3:6))continue;
 let nm=r.title.length>22?r.title.slice(0,21)+'…':r.title;
 ctx.font=font(13,570);let w=ctx.measureText(nm).width+16;
 for(let s of [u>x?1:-1,u>x?-1:1]){
 let xx=u+s*(w/2+(W<610?19:44)),yy=v+(v>y?1:-1)*(17+labels*7);
 if(!usable(xx,yy,w,24))continue;
 line(u,v,xx-s*w/2,yy,'#dde3edbd',.8);
 ctx.fillStyle='#152130f7';ctx.beginPath();ctx.roundRect(xx-w/2,yy-12,w,24,5);ctx.fill();txt(nm,xx,yy,13,570,'white');used.push([xx,yy,w,24]);hits.unshift({x:xx,y:yy,w,r});labels++;break
 }
 }
}






// A work has two primary destinations. Keep provenance and sharing separate.
function organizeWork(r){
 const actions=$('#detail .actions'),meta=$('#detail > .meta');
 if(!actions||!meta)return;
 const head=document.createElement('section'),dest=document.createElement('div'),refs=document.createElement('div');
 head.className='workHeading';dest.className='workDest';refs.className='workRefs';
 meta.before(head);
 for(const selector of ['h2','p','.badges']){
  const item=meta.nextElementSibling;
  if(item?.matches(selector))head.append(item)
 }
 for(const b of [...actions.children])(b.matches('[data-focus],[data-lineage]')?dest:refs).append(b);
 head.append(dest,refs);
 actions.remove();meta.remove();
 const values=mode==='xy'&&tab==='map'&&spaceMode()?catalog3?.get(r.uid)?.raw:null;
 id('peerSlot').insertAdjacentHTML('afterend',(values?infoRow(lensNames[curve],spaceValue(values)):'')+infoRow('분류 자료',r.kind));
}
let constellation=null,designLinked=true,designRanking=null;
function unthread(reset=false){
 if(!constellation)return;
 if(reset&&constellation.root.localDesign)designLinked=false;
 constellation=null;id('linkedWorks')?.remove();document.body.classList.remove('hasLinks');
 cleanHover();lock=null;
 if(reset&&tab==='map'&&mode==='land')zoomTo(1)
}
function showConstellation(r,lens){
 if(!peerIndex)peerIndex=createPeerIndex();
 stop();endDawn();halt3();focus3=lock=null;focusArea=branchHot='';f=defaults();mode='land';
 go('map');
 if(r.localDesign){
  designLinked=true;personalDraft.lens=lens;refreshDesignLinks()
 }else{
  const plotted=new Map(pts.map(d=>[d.id,d])),root=plotted.get(r.id);
  if(!root){details(r,lens);return}
  const links=scorePeers(r,lens).top.map(m=>({...m,point:plotted.get(m.d.id)}));
  mountThreads(r,root,lens,links)
 }
 if(!constellation)return;
 const points=[constellation.root,...constellation.visible.map(m=>m.point)];
 const [x0,x1]=d3.extent(points,p=>p.mx),[y0,y1]=d3.extent(points,p=>p.my);
 zoomTo(clamp3(1.75/Math.max(.1,x1-x0,y1-y0),.84,3.8),cx+rx*(x0+x1)/2,cy+ry*(y0+y1)/2)
}
// Use the same scores as the design page. Changing the 3D projection changes
// where an endpoint is drawn, never the meaning or rank of a match.
function refreshDesignLinks(){
 if(!mine3||!mineVisible||!designLinked||!['land','xy'].includes(mode)||designUnavailable()){
  if(constellation?.root.localDesign)unthread();
  return
 }
 const requested=personalDraft.lens;
 const lens=peerProfile(mine3,requested).length?requested:peerTags(mine3).length?'all':'base';
 if(!peerIndex)peerIndex=createPeerIndex();
 if(designRanking?.r!==mine3||designRanking.lens!==lens){
  designRanking={r:mine3,lens,matches:scorePeers(mine3,lens).results}
 }
 const candidates=new Map(valid.map(r=>[r.id,r]));
 const plotted=new Map(mode==='xy'?list3.map(({r})=>[r.id,r]):pts.map(r=>[r.id,r]));
 const links=[];
 for(const m of designRanking.matches){
  if(!candidates.has(m.d.id))continue;
  links.push({...m,d:candidates.get(m.d.id),point:plotted.get(m.d.id)});
  if(links.length===12)break
 }
 mountThreads(mine3,mine3,lens,links)
}
function mountThreads(r,root,lens,links){
 const visible=links.filter(m=>m.point);
 const points=[root,...visible.map(m=>m.point)];
 const previous=constellation?.root===root?constellation:null,now=performance.now();
 const starts=new Map(visible.map(({point},i)=>[point.uid,previous?.starts.get(point.uid)??now+45*i]));
 constellation={root,r,lens,links,visible,set:new Set(points),starts,selected:null,markers:[]};
 const rail=id('linkedWorks')||document.createElement('section');
 rail.id='linkedWorks';rail.setAttribute('aria-label','건축적 근접성');
 document.body.classList.add('hasLinks');if(!rail.isConnected)id('controls').prepend(rail);
 const year=f.year?yearsText()+' · ':'';
 rail.innerHTML='<button class="anchorWork" title="'+esc(r.title)+'">'+esc(r.title)+'</button>'+
 '<div class="linkStatus"><span>'+year+peerAxes.find(a=>a[0]===lens)[1]+' · '+visible.length+'편 연결</span><button id="linkList">목록'+(links.length!==visible.length?' '+links.length+'편':'')+'</button><button id="unlink">연결 해제</button></div>'+
 '<div class="threadRail">'+join(visible,(m,i)=>'<button data-rank="'+i+'" data-work="'+m.d.uid+'"><span>'+esc(m.d.title)+'</span><small>'+Math.round(m.score*100)+'점</small></button>')+'</div>';
 $('.anchorWork').onclick=()=>r.localDesign?go('personal'):details(r,lens);
 id('unlink').onclick=()=>unthread(true);
 id('linkList').onclick=threadList;
 for(const el of rail.querySelectorAll('[data-rank]')){
  el.onmouseenter=el.onfocus=()=>{if(constellation){constellation.selected=visible[+el.dataset.rank].point;requestPaint()}};
  el.onmouseleave=el.onblur=()=>{if(constellation){constellation.selected=null;requestPaint()}}
 }
 requestPaint()
}
function threadList(){
 const {r,lens,links,visible}=constellation;
 drawer('건축적 근접성','<h2>'+esc(r.title)+'</h2><p>'+peerAxes.find(a=>a[0]===lens)[1]+' 기준 · '+links.length+'편 중 '+visible.length+'편 연결</p>'+
 '<p>현재 탐색 조건에서 근접도가 높은 최대 12편을 고릅니다. 선의 길이는 근접도와 무관합니다.'+(visible.length<links.length?' 현재 지도에 좌표가 없는 작품은 이 목록에만 표시합니다.':'')+'</p>'+peerRows(links))
}
function peerRows(links){
 return '<div class="matchList">'+join(links,m=>'<button data-work="'+m.d.uid+'"><span>'+esc(m.d.title)+'<small>'+esc(S[m.d.source])+' · '+m.d.year+('point' in m&&!m.point?' · 현재 좌표 없음':'')+'<br>'+esc(m.shared.map(peerName).join(' · '))+'</small></span><b>'+Math.round(m.score*100)+'점</b></button>')+'</div>'
}
function threadTip(r){
 if(!constellation||!r)return '';
 const m=constellation.visible.find(a=>a.point===r);
 return m?'<small class="peerNumber">근접도 '+Math.round(m.score*100)+'점 · '+esc(m.shared.map(peerName).join(' · '))+'</small>':''
}
function drawThreads(now,designXY){
 const {root,visible,selected,starts}=constellation;
 const origin=root.localDesign?designXY:screen.get(root.uid);
 if(!origin){constellation.markers=[];return}
 const {x,y}=origin,focus=selected||hover?.r;
 const nodes=root.localDesign?[]:[{r:root,x,y}],parts=[];
 ctx.save();
 visible.forEach(({point:r,score},i)=>{
  // Use the exact frame after camera projection, axis morph and collision offsets.
  const star=screen.get(r.uid);
  if(!star||star.leaving)return;
  const {x:a,y:b,raw,opacity}=star,active=r===focus;
  const t=reduce?1:clamp3((now-starts.get(r.uid))/560);
  if(t<1)requestPaint();
  const u=1-(1-t)**3;
  ctx.globalAlpha=opacity;
  line(x,y,x+(a-x)*u,y+(b-y)*u,active?'#ff926f':'rgba(221,234,255,'+(.32+score*.43)+')',active?1.3:.8);
  if(t>.5&&opacity>.05&&inside(a,b))nodes.push({r,x:a,y:b,raw,active,opacity:opacity*(2*t-1)});
  parts[i]=active
 });
 const labels=id('linkedWorks').querySelectorAll('[data-rank]');
 labels.forEach((b,i)=>{if(!!parts[i]!==b.classList.contains('lit'))b.classList.toggle('lit',!!parts[i])});
 constellation.markers=nodes;
 nodes.slice().reverse().forEach(({r,x,y,active,opacity=1})=>{
  const base=r===root,c=base||active?flare:'#f6faff';
  ctx.globalAlpha=opacity;
  circle(x,y,base?8:active?6:4,'#060910',c,base?1.2:.8);circle(x,y,base?3.5:2,c)
 });
 ctx.restore()
}
function threadHit(x,y){
 let best=14,hit=null;
 for(const p of constellation.markers||[]){
  const d=Math.hypot(x-p.x,y-p.y);
  if(d<best){best=d;hit=p}
 }
 return hit
}



// Isolated draft. Neither the text nor the resulting point enters the public corpus.
const localKey='diploma-atlas.design.v1';
// The same evidence rules are used by the offline indexer and the local design form.
const discourseRules={"G":["(?:adaptive transformation|(?:restore|preserve|protect|save|keep|retain|adapt) (?:the |an? )?(?:existing |old |historic )?(?:building|structure|fabric)\\b|(?:기존\\s*(?:건물|건축물|구조물|건축|시설|공간)|빈집|폐교)[^.!?\\n]{0,20}(?:살리|유지|보존|재구성|남겨)|재생\\s*건축|bestandserhalt|umgang mit dem bestand|weiterbauen im bestand|patrimonio edilizio esistente)|(?:\\bre[- ]?us(?:e[ds]?|ing)\\b|retrofit|renovat|repurpos|refurbish|reappropriat|rehabilitat(?:ion|ing) of .{0,28}(?:building|factory|warehouse)|conver(?:t|sion).{0,32}(?:existing|former|abandoned)|(?:existing|former|abandoned).{0,28}(?:into |transfor|adapt|conver)|umnutz|weiternutz|umbau|weiterbau|nachnutz|sanier|revitalisier|bestandsgebäude|nutzung des bestands|riuso|riutilizz|recupero di|재사용|재활용|재이용|리노베|리모델|용도\\s*변경|전용하|전환하.{0,6}기존|(?:폐교|폐공장|기존\\s*건|유휴\\s*시설|빈집|옛\\s*건).{0,35}(?:활용|재생|전환|보존|유지|살리)|증축)",""],"H":["(?:cultural preservation|historic preservation|politics of memory|politics of remembrance|mnemonic architecture|culture of remembrance|장소의\\s*기억|기억의\\s*(?:공간|장소)|역사(?:를|와)\\s*(?:보존|기억|재해석|기록|복원)|memoria dei luoghi)|(?:mémoire du lieu|記憶)|(?:\\bmemor(?:y|ies|ial)|commemorat|\\bheritage|cultural identity|collective identity|historical (?:trace|layer|narrative)|denkmal|erinnerung|gedächtnis|kulturerbe|baugeschichte|identität|memoria|patrimonio|기억|추모|유산|기념비|역사적|정체성|장소성|흔적)",""],"E":["(?:arts? and culture|education(?:al)? (?:program|space)|public art|literary (?:work|culture)|kulturelle nutzung|문화\\s*체험|문화적\\s*교류|문화\\s*콘텐츠|예술\\s*활동|文学)|(?:\\blearning\\b|educati|\\bschools?\\b|librar(?:y|ies)|museum|theat(?:re|er)|cultural (?:cent|space|hub|institution|production|facility)|\\bartists?\\b|\\bexhibition|bibliothek|schule|bildung|kulturzentrum|ausstellung|kunsthalle|universität|scuola|biblioteca|museo|도서관|열람실|교육|학교|학습|전시[실공장회]|미술관|박물관|극장|공연|문화\\s*(?:시설|공간|센터|예술)|예술가)","machine learning|deep learning|reinforcement learning|abbildung|ausbildung von (?:rissen|formen)|schattenbildung"],"F":["(?:digitisation|digitization|numérisation|technologies numériques|cybernetics|online public|인터넷\\s*(?:기반|공간)|정보\\s*통신\\s*기술)|(?:\\bdigital|\\bvirtual|\\balgorith|artificial intelligence|data cent|\\bAI\\b|robotic|metaverse|datenzentr|künstliche intelligenz|algorithm|virtuell|디지털|가상\\s*(?:공간|세계|현실)|인공지능|데이터\\s*센터|로봇|메타버스|알고리즘)","digital studio due to|디지털\\s*산업\\s*단지|디지털단지"],"N":["(?:architectural expression|formal (?:experiment|exploration|composition|language)|spatial composition|formale sprache|formes architecturales|형태(?:적|의)?\\s*(?:실험|변형|구성|조작)|조형성|조형적|공간의\\s*분위기)|(?:\\bsensor(?:y|ial)|embodied experience|phenomenolog|spatial perception|perception of|tectonic expression|spatial sequence|haptic|choreograph|\\bacoustic|wahrnehmung|raumfolge|sinnlich|räumliche sequenz|raumgefühl|akustik|percezione|감각|지각적|공간\\s*경험|시퀀스|촉각|청각|음향|공간의\\s*연속)",""],"T":["(?:\\btypolog|\\btipolog|gebäudetyp|bautyp|building types?\\b|typification|유형학|(?:건물|건축|공간|시설|프로그램)(?:의)?\\s*유형|유형화|類型)|(?:typologie|類型)|(?:typolog|archetyp|standardis(?:ed|ation)|standardiz(?:ed|ation)|prototyp|grundtyp|표준화|유형학|원형적|프로토타입|건축\\s*유형|주거\\s*유형|공간\\s*유형)",""],"M":["(?:construction materials?|building materials?|material research|materials? (?:testing|innovation)|construction detail|material systems?|baumaterial|baustoff|materiali da costruzione|건축\\s*(?:재료|자재)|건축자재|구조\\s*설계|構造設計)|(?:matériaux|構法)|(?:\\btimber|rammed earth|\\bbrick|\\bwooden|materiality|tectonic|modular|structural system|construction method|prefabric|demountable|disassembly|load[- ]bearing|reversible construction|holz|lehm|tragwerk|vorfertigung|bauweise|modular|konstruktion|materialität|ziegel|legno|struttura portante|목재|목조|(?<!구)조적(?:조|벽|식|을|의|으로|\\s)|벽돌|구법|구조체|구조\\s*시스템|(?<!도)시공(?!간)|모듈|재료|재질|프리패브|가변형|가변적)",""],"K":["(?:energy[- ]conscious|low[- ]emission|environmental performance of (?:the )?building|기후형|냉난방\\s*부하)|(?:climatique|気候)|(?:climat|carbon|flood|decarbon|thermal comfort|passive cooling|sea.level|heat island|energy efficien|renewable energy|klima|hochwasser|co2|energieeffizien|wärmeschutz|überflutung|기후|탄소|침수|홍수|해수면|단열|에너지\\s*(?:전환|절감|자립|효율)|폭염|열섬|온난화)","salt and carbon pollution|(?:social|political|economic|cultural) climate|climate of (?:fear|uncertainty)|기후동행"],"L":["(?:ecossistem|ecosistem|écologi|écosystème|biotic (?:community|system)|symbiosis (?:with|between) (?:nature|humans|plants)|botanical garden|jardin botanique|식물원|생물권|자연\\s*생태계|숲\\s*복원)|(?:écosystème|écologique|生態系)|(?:ecolog|biodivers|ecosystem|wetland|habitat[s]?\\b|non.human|multispecies|re[w-]ild|renaturier|ökolog|artenvielfalt|lebensraum|naturraum|biodiversità|생태|서식|습지|비인간|생물\\s*다양|갯벌|동식물|자연\\s*복원)","(?:business|innovation|start[- ]?up|entrepreneurial|creative|digital|산업|창업|기업)\\s*(?:ecosystem|생태계)|d.habitat(?:ion)?\\b"],"J":["(?:resource (?:depletion|extraction|recovery|scarcity|consumption)|finite resources|raw material extraction|ressourcenverbrauch|risorse naturali|자원\\s*(?:고갈|채취|절약|소비))|(?:circular (?:econom|material|construction)|recycl|upcycl|waste|resource (?:flow|loop)|water (?:system|infrastructure|management|treatment|cycle)|rainwater|biomass|material cycle|kreislauf|wiederverwend|baustoff|abfall|regenwasser|riciclo|자원|재활용|폐기물|쓰레기|소각장|물\\s*순환|빗물|자재\\s*순환|(?<!지)하수|업사이클)",""],"B":["(?:productive (?:city|infrastructure|territory)|local (?:producers?|crafts?)|lokales gewerbe|activité productive|지역\\s*특산|산업\\s*생태계)|(?:food production|agricultur|manufactur|\\bworkshop|productive landscape|\\bcraft(?:s|ing)?\\b|cooperativ|co-operativ|local (?:econom|production|industr)|\\bfarming|handwerk|werkstatt|werkstätten|landwirtschaft|produktion|genossenschaft|artigian|produzione|공방|제작|작업장|생산|농업|경작|수공업|협동조합|지역\\s*경제|제조)",""],"D":["(?:living quarters|(?:workers?|family|guest|sheltered) accommodation|living arrangements|new homes|(?:homes?|houses?) for (?:families|the elderly|workers|students)|wohnraum|résidentiel|logements?|allogg[io]|abitativ|residenzial|살림집|가구의\\s*삶|주생활|住居|住宅|居住)|(?:\\blogements?\\b|\\bhabitat\\b|住居|住宅|住まい)|(?:\\bhousing|co[- ]?living|collective living|domestic(?:ity| space| life)|dwelling|residential|apartments?|affordable homes|cohousing|wohn|habitação|abita(?:re|zion)|주거|주택|공동생활|아파트|거주|집합주|가사\\s*노동)","gewohnheit|gewöhnlich|ungewohnt|gewohnt|bewohner(?:innen)? (?:der stadt|des dorfes)"],"C":["(?:wellness (?:cent|facilit|space)|personal wellbeing|caregiving|caregivers?|access to care|patient care|salute pubblica|benessere fisico|건강관리|간병|웰니스|돌보는|ケア施設)|(?:soins|santé|福祉|医療)|(?:\\bcare\\b|health|hospital\\b|well.?being|elderly|ageing|aging population|dementia|healing|mental illness|therapeutic|hospice|pflege|gesundheit|senioren|krankenhaus|therapie|cura degli|돌봄|노인|고령|재활(?!용|성)|치유|의료|병원|건강|복지|요양|치매)","take[s]? care of|care(?:s)? (?:for|of) (?:the )?(?:soil|land|forest|environment|materials?|building)|health of (?:the )?(?:forest|soil|ecosystem|river)|healthy ecosystem|건강한\\s*(?:생태|자연|하천)"],"A":["(?:spatial justice|civic (?:engagement|action|gathering)|social cohesion|community building|civil society|democratic (?:space|process|participation)|social (?:equity|injustice)|공동체\\s*(?:활성|회복|형성)|공공의\\s*이익|시민사회|공동체성|共生社会)|(?:public (?:access|space|realm|square|route|ground|life)|accessible to|open to (?:the )?public|shared (?:space|facilit|use|courtyard)|\\bcommons\\b|social justice|inclusiv|inequalit|participatory|civic (?:space|life|centre)|öffentlich\\w* (?:raum|platz|nutzung|zugang|bereich|weg|freiraum)|zugänglich|teilhabe|gemeinschaftlich|spazio pubblico|공공\\s*(?:성|공간|보행|영역|광장|동선|접근)|공유\\s*(?:공간|마당|시설)|공동\\s*(?:이용|사용|공간)|개방|접근권|시민.{0,12}(?:이용|접근|공유)|소외|불평등)",""],"I":["(?:urban connectivity|transport infrastructure|traffic (?:flow|infrastructure|system)|city connections|street connections|network of (?:paths|roads|routes)|verkehrsnetz|erschliessungskonzept|mobilità urbana|교통\\s*(?:체계|인프라)|도시\\s*(?:인프라|네트워크)|가로\\s*활성화)|(?:mobilité|交通網)|(?:reconnect|connect(?:ing|s)? (?:the |two |different |both )(?:city|district|neighbou?rhood|building|site|park|river|bank|urban|public|station|campus)|urban (?:fabric|connection|fragment|stitch|continuity|network)|pedestrian|mobility|master\\s?plan|public transport|railway|urban barrier|architectural ensemble|fußgänger|fussgänger|mobilität|städtebaul|wegenetz|vernetzung|verbindung zwischen|bahnhof|durchwegung|ricucir|pedonale|도시\\s*조직|도시\\s*연결|보행|동서축|단절|연결로|철도|대중교통|마스터플랜|건축적\\s*집합|건축군|가로망|도시.{0,12}잇는|동선.{0,12}연결)",""],"G0":["(?:new (?:life|use|purpose|function|program(?:me)?) (?:for|to|into|within)|second life (?:as|for|of)|(?:is|be|are|being|was|been) converted into|re.?purpos(?:es?|ing|ed) (?:obsolete|existing|former|abandoned)|(?:brownfield|disused|vacant|derelict|abandoned|underutili[sz]ed) (?:sites?|land|plots?|properties|premises)|(?:건물|상가|공장|시설|주차장|학교|창고|빈집|폐교|공간)(?:을|를|이|가)[^.!?\\n]{1,25}(?:으로|로)\\s*(?:변경|전환|개조|바꾸|바꿔|탈바꿈)|유휴\\s*(?:부지|공간|시설).{0,15}(?:활용|이용|전환)|用途変更|利活用|再利用|neue[nsr]? nutzung|umnutz|umgenutzt|umfunktioniert|nachnutzung|wiederbelebung|riattivazion|rifunzionalizz|cambio di destinazione|réhabilitation de (?:la|l’|l\\x27|ce)|reconversion|réutilisation|reutilización|(?:(?:former|disused|old|existing|vacant|redundant|abandoned|derelict|decommissioned|original|obsolete) (?:[a-z-]+ ){0,2}(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument|structure|complex|site|facility|infrastructure))[^.!?。！？;\\n]{0,50}(?:retrofit|refurbish|renovat|remodel|rehabilitat|re.?use|repurpos|re.?activat|re.?program|convert|conversion|transform|adapt(?:s|ed|ing|ation)?\\b|reconfigur|reimagin|preserv|revitali[sz]|restor|insert|extend|becomes?|new use|now houses?|new program)|(?:retrofit|refurbish|renovat|remodel|rehabilitat|re.?use|repurpos|re.?activat|re.?program|convert|conversion|transform|adapt(?:s|ed|ing|ation)?\\b|reconfigur|reimagin|preserv|revitali[sz]|restor|insert|extend|becomes?|new use|now houses?|new program)[^.!?。！？;\\n]{0,50}(?:(?:former|disused|old|existing|vacant|redundant|abandoned|derelict|decommissioned|original|obsolete) (?:[a-z-]+ ){0,2}(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument|structure|complex|site|facility|infrastructure))|(?:(?:기존|버려진|유휴|비어\\s*있|방치|폐쇄|노후|쓰이지|가동을\\s*멈|폐허|기능을\\s*잃|기능을\\s*다한)[^.!?。\\n]{0,14}(?:건물|시설|건축|학교|공장|주택|아파트|상가|공간|구조|부지|창고|시장|주차장|사육장))[^.!?。！？;\\n]{0,32}(?:활용|[재개]조|바꾸|바꿔|재생|전환|리모델|리노베|확장|새로운\\s*(?:기능|용도|가치|프로그램)|재구성|재편|재해석|삽입|증축)|utilis(?:e|es|ing) (?:an? |the )?(?:former|abandoned|disused|underused)|using an abandoned|transformation (?:du|de la|de l.) [^.!?\\n]{2,22} en |fell into disuse|underused (?:land|sites?|rail|buildings?)|has now become (?:the |an? )?(?:market|museum|library)|réhabilités? en|低未利用地|有休地|未利用地)|(?:changement d.usage|reconversion|用途転換|用途変更)|(?:adaptive re-?use|repurpos\\w* (?:an? |the )?(?:old |existing |former |abandoned |derelict |disused |vacant )?(?:build|site|factory|industr|warehouse|church|school|mill|structure)|conversion of (?:an?|the) (?:former |existing |old )?(?:build|factory|church|warehouse|mill|office|industr)|umnutzung|riuso|riconversion|réaffectation|용도\\s*변경|용도\\s*전환|전용하|재가동)",""],"G1":["(?:energy upgrade|thermal upgrade|energetische[snr]? (?:ertüchtigung|modernisierung)|instandsetzung|risanamento|riqualificazione energetica|rénov[ée]|mise aux normes|改修|보강\\s*공사|수선하|재단장|재정비\\s*공사|(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument|facade|façade|envelope)[^.!?。！？;\\n]{0,30}(?:upgrad(?:e|ing)|remodell?ing|reinsulat|thermal improvement|rehabilitat|restoration)|(?:upgrad(?:e|ing)|remodell?ing|reinsulat|thermal improvement|rehabilitat|restoration)[^.!?。！？;\\n]{0,30}(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument|facade|façade|envelope))|(?:rénovation|réhabilitation|改修|リノベーション)|(?:retrofit|renovat|refurbish|sanierung|sanieren|ristrutturazion|rénovation|리모델|리노베|개보수|성능\\s*개선|그린\\s*리모델링)",""],"G2":["(?:extended vertically|vertical (?:addition|expansion)|new (?:annex|wing|storey)|(?:built|added|construct\\w{0,4}|placed)[^.!?\\n]{0,24}on top of (?:the |an? )?existing|extension (?:of|to) (?:the |an? )?(?:[a-z\\x27-]+ ){0,4}(?:market|theatre|campus|gallery|university|house|hall|church)|aufgestockt|zubau|anbau(?:ten)?\\b|dachausbau|surélév|agrandissement|ampliat[oa]|増築|별동을\\s*(?:추가|더)|수직\\s*확장|(?:(?:기존|버려진|유휴|비어\\s*있|방치|폐쇄|노후|쓰이지|가동을\\s*멈|폐허|기능을\\s*잃|기능을\\s*다한)[^.!?。\\n]{0,14}(?:건물|시설|건축|학교|공장|주택|아파트|상가|공간|구조|부지|창고|시장|주차장|사육장)|공장|옥상|기존\\s*건물)[^.!?。！？;\\n]{0,20}(?:덧붙|확장하|덧대|얹|층을\\s*추가)|(?:(?:former|disused|old|existing|vacant|redundant|abandoned|derelict|decommissioned|original|obsolete) (?:[a-z-]+ ){0,2}(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument|structure|complex|site|facility|infrastructure))[^.!?。！？;\\n]{0,35}(?:addition|insertion|extension|expansion|expanded)|(?:addition|insertion|extension|expansion|expanded)[^.!?。！？;\\n]{0,35}(?:(?:former|disused|old|existing|vacant|redundant|abandoned|derelict|decommissioned|original|obsolete) (?:[a-z-]+ ){0,2}(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument|structure|complex|site|facility|infrastructure))|added roof|roof addition|extension of [^.!?\\n]{0,24}school|erweiterungsbau|anbau an den bestand)|(?:surélévation|増築)|(?:(?:building|rooftop|vertical|horizontal|school|museum|roof|lateral|storey|library) extension|extension (?:of|to) (?:the |an? )?(?:existing|building|old|school|museum|historic|library)|additional (?:storeys?|floors?)|aufstockung|anbau an|erweiterung (?:des|der|eines)|ampliamento|sopraelevazion|surélévation|증축|증설)",""],"G3":["(?:(?:벽|기둥|바닥|슬래브|슬라브|지붕|건물|건축물)[^.!?\\n]{0,16}(?:철거|걷어내|허물|헐어|제거한)|일부를\\s*(?:해체|덜어)|rückgebaut|teilweise abgerissen|déconstruction partielle|demolizioni selettive|一部解体|(?:dismantl|remov(?:e[ds]?|ing|al)|demolish|cut (?:out|away)|deconstruct(?:ing|ed))[^.!?。！？;\\n]{0,24}(?:concrete slab|existing (?:wall|floor|roof|building)|part of the building|interior wall|partitions?|façade|monument)|(?:concrete slab|existing (?:wall|floor|roof|building)|part of the building|interior wall|partitions?|façade|monument)[^.!?。！？;\\n]{0,24}(?:dismantl|remov(?:e[ds]?|ing|al)|demolish|cut (?:out|away)|deconstruct(?:ing|ed)))|(?:partial (?:demolition|removal|dismantl)|selective (?:demolition|deconstruction|removal)|remov(?:e|al of|ing) (?:the |existing )?(?:slabs?|floors?|walls?|roofs?|facades?)|teilrückbau|teilabriss|rückbau|demolizione parziale|부분\\s*철거|일부.{0,10}철거|선택적.{0,6}해체)",""],"G4":["(?:(?:기존|남겨진)[^.!?\\n]{0,16}(?:기둥|슬라브|슬래브|벽식\\s*구조|구조체|콘크리트\\s*구조|골조|뼈대|구조를\\s*그대로)|retained (?:frame|facade|façade|shell)|structure existante|struktur des bestands|bestehende[nsr]? trag|既存躯体|(?:existing (?:structure|frame|building|fabric|roof)|(?:concrete|steel) skeleton|original (?:frame|walls)|existing shell|tragstruktur|tragwerk)[^.!?。！？;\\n]{0,36}(?:within|insert|reinforc|emerges|support|incorporat|integrat|extend|addition|erhalten|bestehend|weiterverwend)|(?:within|insert|reinforc|emerges|support|incorporat|integrat|extend|addition|erhalten|bestehend|weiterverwend)[^.!?。！？;\\n]{0,36}(?:existing (?:structure|frame|building|fabric|roof)|(?:concrete|steel) skeleton|original (?:frame|walls)|existing shell|tragstruktur|tragwerk))|(?:(?:retai[n]\\w*|preserv\\w*|reus\\w*|keep\\w*).{0,40}(?:existing structure|structural frame|original structure|existing fabric|concrete frame|building shell|load.bearing)|(?:existing (?:shell|structure|frame)|concrete frame).{0,36}(?:retain|preserv|insert|kept|reus)|insert\\w* (?:a |an |the )?new.{0,30}(?:existing|historic)|bestandstragwerk|erhalt.{0,22}tragstruktur|struttura esistente|기존.{0,18}(?:골조|구조체|뼈대|외벽).{0,18}(?:유지|살리|남기|활용|보존|삽입))",""],"G5":["(?:(?:industrial|textile|factories|factory|warehouse|mill\\b|brewery|quarr(?:y|ies)|mine\\b|mining|shipyard|slaughterhouse|power plant|silo|foundry|dockyard)[^.!?。！？;\\n]{0,32}(?:abandon|re.?use|conversion|reconversion|former|rehabilitation|re.?activation|re.?purpos|disused|obsolete|derelict|revitaliz|closed down|defunct|decommissioned|postindustrial|brownfield)|(?:abandon|re.?use|conversion|reconversion|former|rehabilitation|re.?activation|re.?purpos|disused|obsolete|derelict|revitaliz|closed down|defunct|decommissioned|postindustrial|brownfield)[^.!?。！？;\\n]{0,32}(?:industrial|textile|factories|factory|warehouse|mill\\b|brewery|quarr(?:y|ies)|mine\\b|mining|shipyard|slaughterhouse|power plant|silo|foundry|dockyard)|halle de fret|friche industrielle|industrieareal|stillgelegt\\w{0,3} (?:fabrik|werk)|area industriale dismessa|(?:옛|유휴|과거의|폐쇄된|버려진|가동을 멈춘)\\s*(?:방직|제분|시멘트|석탄|화학)?\\s*(?:공장|산업시설|탄광|채석장|조선소)|공장[^.!?\\n]{0,18}(?:리모델|재생|개조|문화\\s*공간)|ehemalige[nsr]? (?:[a-zäöüß-]{0,15}fabrik|werk|spinnerei)|industrielle brache|site industriel|old industrial)|(?:friche industrielle|工場跡)|(?:(?:abandoned|former|disused|derelict|vacant|obsolete) (?:industrial|factor|warehouse|steelwork|power station|shipyard|mill|brewery)|industrial heritage|post.industrial|industriebrach|ehemalige\\w* (?:fabrik|industrie)|archeologia industriale|ex fabbrica|산업\\s*유산|폐\\s*(?:공장|산업시설|창고|발전소)|유휴\\s*산업)",""],"G6":["(?:(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument)[^.!?。！？;\\n]{0,25}(?:retrofit|refurbish|renovat|remodel|rehabilitat|re.?use|repurpos|re.?activat|re.?program|convert|conversion|transform|adapt(?:s|ed|ing|ation)?\\b|reconfigur|reimagin|preserv|revitali[sz]|restor)|(?:retrofit|refurbish|renovat|remodel|rehabilitat|re.?use|repurpos|re.?activat|re.?program|convert|conversion|transform|adapt(?:s|ed|ing|ation)?\\b|reconfigur|reimagin|preserv|revitali[sz]|restor)[^.!?。！？;\\n]{0,25}(?:building|warehouse|factory|mill\\b|tower|market|church|school|depot|garage|stadium|silo|office|barracks|hangar|station|workshop|museum|theatre|prison|monument)|(?:(?:기존|버려진|유휴|비어\\s*있|방치|폐쇄|노후|쓰이지|가동을\\s*멈|폐허|기능을\\s*잃|기능을\\s*다한)[^.!?。\\n]{0,14}(?:건물|시설|건축|학교|공장|주택|아파트|상가|공간|구조|부지|창고|시장|주차장|사육장))[^.!?。！？;\\n]{0,30}(?:활용|[재개]조|바꾸|바꿔|재생|전환|리모델|리노베|확장|새로운\\s*(?:기능|용도|가치|프로그램)|재구성|재편|재해석|삽입|증축)|within (?:the |an? )?existing (?:building|structure|garage)|vacant churches|building stock|umgebaut|bestandsbau|bauen im bestand|gebäudebestand|bestandsstruktur|recupero (?:di|del)[^.!?\\n]{0,15}(?:edificio|fabbrica)|trasformazione dell.edificio|transformation (?:de|d’)[^.!?\\n]{0,18}(?:halle|bâtiment|usine|école)|(?:공장|학교|건물|건축물|상가|주택|폐교|빈집|아파트|창고|시설)[^.!?\\n]{0,15}(?:리모델|리노베|개조|재활용|재사용)|폐교를|빈집을\\s*(?:활용|재생)|既存建築|空き家活用|transformation der wohnform|historische[nsr]? gebäude[^.!?\\n]{0,35}(?:dienen|erhalten|genutzt)|utilis(?:e|es|ing) (?:an? |the )?former (?:school|church|warehouse|building)|warehouse[^.!?\\n]{0,50}(?:become|now houses)|建築[^。！？\\n]{0,9}改造|集合住宅の更新|재생\\s*(?:건축|리모델링))|(?:réaffectation|réutilisation du bâti|再利用|コンバージョン)|(?:(?:reus(?:e[ds]?|ing)|re.use|repurpos\\w*|re.program\\w*|reactivat\\w*).{0,42}\\b(?:buildings?|structures?|warehouses?|factories|church|roofs?|factory|school|hall|apartments?|tower|offices?)\\b|(?:buildings?|warehouses?|church|factory|towers?|offices?) (?:can be |is |are |to be |being )?(?:reused|repurposed|reprogrammed)|umbau\\b|bestandsgebäude|weiterbauen|edifici[oi] esistent|(?:기존|유휴|비어).{0,12}(?:건물|건축물|시설|공장|창고).{0,19}(?:활용|재생|변경|개조))",""],"G7":["(?:(?:parking (?:lot|garage|structure)|car park|railway|rail line|railroad|viaduct|highway|motorway|bridge|aqueduct|reservoir|treatment plant|airport|infrastructure|train station|elevated road)[^.!?。！？;\\n]{0,26}(?:former|obsolete|abandoned|unused|redundant|vacant|disused|leftover|repurpos|re.?use|reclaim|convert|reimagin|decommission|reactivat|existing|underutili[sz]ed)|(?:former|obsolete|abandoned|unused|redundant|vacant|disused|leftover|repurpos|re.?use|reclaim|convert|reimagin|decommission|reactivat|existing|underutili[sz]ed)[^.!?。！？;\\n]{0,26}(?:parking (?:lot|garage|structure)|car park|railway|rail line|railroad|viaduct|highway|motorway|bridge|aqueduct|reservoir|treatment plant|airport|infrastructure|train station|elevated road)|(?:고가하부|고가\\s*하부|교량\\s*하부|차고지|폐정수장|주차장|폐도로)[^.!?\\n]{0,20}(?:활용|재생|개조|전환)|bahnbrache|ehemalige[nsr]? bahn|ferrovia dismessa|voie ferrée désaffectée|廃線|underused rail|gare de marchandises|halle de fret)|(?:(?:reuse|repurpos|reclaim|abandoned|disused|former|decommissioned|obsolete).{0,38}\\b(?:railway|viaduct|bridge|train line|rail line|station|car parks?|motorway|highway|airport|railroad)|stillgelegt\\w* (?:bahn|gleis)|폐선|폐철도|폐역|폐교량|고가도로.{0,24}(?:활용|재생))",""],"G8":["(?:(?:\\b(?:materials?|timber|wood|bricks?|stone|building elements?|components?|concrete|slabs?|beams?|panels?|windows?|steel|interiors?)\\b)[^.!?。！？;\\n]{0,22}(?:salvag|reclaim|\\bre-?us(?:ed|e|ing)|second.hand|recovered|repurposed|recuperated)|(?:salvag|reclaim|\\bre-?us(?:ed|e|ing)|second.hand|recovered|repurposed|recuperated)[^.!?。！？;\\n]{0,22}(?:\\b(?:materials?|timber|wood|bricks?|stone|building elements?|components?|concrete|slabs?|beams?|panels?|windows?|steel|interiors?)\\b)|réemploi|réutilisation des matériaux|materiale di recupero|recupero dei materiali|wiederverwendung von bauteilen|wiederverwendete[nsr]?|gebrauchte bauteile|(?:해체|폐|회수|잉여)\\s*(?:자재|부재|건축재)|(?:재활용|재사용|회수한)\\s*(?:벽돌|목재|자재|부재)|古材)|(?:réemploi des matériaux|部材の再利用)|(?:(?:reus(?:e[ds]?|ing)|re.use|repurpos\\w*|reclaim\\w*).{0,32}\\b(?:materials?|bricks?|fibres?|timber|components?|elements?|concrete|steel|wood)\\b|(?:material|component|brick|timber|steel|wood) re.?use|wiederverwend\\w*.{0,20}(?:material|bauteil)|bauteilwiederverwendung|(?:재료|자재|부재|벽돌|목재).{0,12}(?:재사용|재활용))",""],"H0":["(?:listed building|historic (?:monument|landmark|building|site|structure)|archaeological (?:site|ruin|remains)|monument[si]?\\b|unesco|denkmalgeschützt|baudenkm|beni culturali|sito archeologico|monument historique|유적지|문화유적|기념비|기념물|근대\\s*건축물|사적지|역사적\\s*(?:건물|건축물|장소)|文化財|遺跡|historische[nsr]? gebäude|bâtiments? historiques?|héritage|historical landmark|cultural relic)|(?:patrimoine|monument historique|文化財|歴史的建造物|遺産)|(?:heritage|denkmal|patrimonio|유산|patrimon|kulturerbe|문화재)",""],"H1":["(?:in memory of|act of remembrance|place of remembrance|memoriali[sz]|erinnerungsort|gedenk|mahnmal|commémoration|commemorazion|기념하|기리기|기리는|위령|慰霊)|(?:commémora|慰霊|追悼)|(?:\\bmemorial|commemorat|추모|기념관)",""],"H2":["(?:\\bmemories\\b|memory of (?:the |a |an )?(?:place|city|site|past|people|land|town|local|community|neighbourhood)|testimonies|lived (?:histories|memories)|memoria (?:collettiva|storica|del luogo)|mémoire (?:collective|du lieu)|erinnerungen|erinnerungskultur|zeitzeugen|구술|기억들|기억을\\s*(?:공유|보존|모아|더듬|담|되살|잇)|記憶|(?:memory\\b|stories of|narratives of)[^.!?。！？;\\n]{0,28}(?:residents?|villagers?|inhabitants?|communities|locals?|ancestors?|generations?|neighbou?rhood|shared|people|families|past)|(?:residents?|villagers?|inhabitants?|communities|locals?|ancestors?|generations?|neighbou?rhood|shared|people|families|past)[^.!?。！？;\\n]{0,28}(?:memory\\b|stories of|narratives of)|(?:주민|사람들|시민|마을|우리|도시|장소|과거|지역|역사)[^.!?。！？;\\n]{0,20}(?:기억)|(?:기억)[^.!?。！？;\\n]{0,20}(?:주민|사람들|시민|마을|우리|도시|장소|과거|지역|역사)|stories of lived experience|stories (?:of|from) (?:the )?(?:locals|community|residents|neighbou?rs)|oral testimon|personal accounts|life stories|lebensgeschichten|récits collectifs)|(?:mémoire collective|集団的記憶|地域の記憶)|(?:(?:social|collective|shared|community|cultural|historical) memor(?:y|ies)|oral histor|kollektive[nsr]? (?:erinnerung|gedächtnis)|(?:집단|공동체|공유|사회적|역사적|공통의)\\s*(?:의\\s*)?기억|구술사)",""],"H3":["(?:sense of (?:belonging|place)|genius loci|spirit of (?:the )?place|vernacular|cultural (?:tradition|practice|roots|significance|continuity|landscape|expression|custom|memory|legacy|heritage|values)|\\bindigenous (?:people|practice|knowledge|culture|identity|tradition|communities|community|ways|tribes|population)|local (?:culture|tradition|character|custom|craftsmanship|distinctiveness)|traditional (?:market|craft|architecture|housing|house|settlement|building|way of life|knowledge|culture|practice)|identit(?:ät|à|é) (?:locale|cultur|du lieu|des ortes)|ortsbild|baukultur|heimat|정체성|지역성|향토성|장소의\\s*(?:특성|가치|맥락)|(?:지역|마을|동네|도시)(?:의|만의)?\\s*(?:문화|고유|역사|특색|전통)|고유한\\s*(?:문화|역사)|전통\\s*(?:시장|가옥|마을|양식|건축|문화|공예)|風土|地域性|伝統|(?:\\bidentity\\b)[^.!?。！？;\\n]{0,34}(?:culture|community|city|place|landscape|local|town|ethnic|heritage|district|region|village|people|belonging|nation|neighbou?rhood)|(?:culture|community|city|place|landscape|local|town|ethnic|heritage|district|region|village|people|belonging|nation|neighbou?rhood)[^.!?。！？;\\n]{0,34}(?:\\bidentity\\b)|(?:living|cherished|cultural|craft) traditions?|passing of tradition|traditional (?:regional|urban|village|way|life|communities)|cultural (?:image|history|ritual|extinction)|extinction of a culture|intangible culture|cross.cultural understanding|traditional (?:[a-z-]+ )?(?:city|home|dwelling|villa)|historic(?:al)? (?:city centre|town centre)|(?:지역|도시|장소)만의)|(?:(?:cultural|local|national|collective|regional|community|urban) identit|(?:kulturelle|lokale|städtische|regionale) identität|(?:지역|문화|공동체|도시|장소)(?:의|적)?\\s*정체성|장소성)",""],"H4":["(?:historical (?:context|significance|past|value|legacy|identity|memory|dimension|background)|(?:layers?|fragment|remnants?|vestiges?|echoes|remains) of (?:the )?(?:past|histor|time)|histor(?:y|ies) of (?:the |this |a )?(?:site|place|building|city|land|town|area|district|neighbou?rhood|region)|(?:site|place|building|city|town|region).s history|historic fabric|over time[^.!?\\n]{0,12}layers|past and (?:the )?present|forgotten (?:past|history|stories)|geschicht(?:e des|e der|liche)|historische[nsr]? (?:schicht|bestand|substanz|kontext)|stratificazion|tracce del|storia del luogo|histoire du lieu|vestiges|과거와\\s*현재|역사(?:적|의)?\\s*(?:배경|층|의미|시간|장소|유적|서사|이야기|흐름|맥락)|잔재|시간의\\s*(?:흐름|축적)|歴史的|かつて存在|(?:과거|역사|옛\\s*(?:길|모습)|시간의)[^.!?。！？;\\n]{0,18}(?:기억|축적|쌓|기록|남아|간직|되살|보존|이어|담긴|복원)|(?:기억|축적|쌓|기록|남아|간직|되살|보존|이어|담긴|복원)[^.!?。！？;\\n]{0,18}(?:과거|역사|옛\\s*(?:길|모습)|시간의)|historical (?:buildings?|narratives?|events?)|(?:built|constructed|built in|dates back to) (?:the )?(?:18|19)\\d\\d\\b|strates de bâti|construite? en (?:18|19)\\d\\d|jahrhundert erbaut)|(?:traces du passé|歴史の痕跡)|(?:historic(?:al)? (?:trace|layer|fabric|narrative)|layers of (?:history|time)|palimpsest|traces of|spuren der|baugeschichte|zeitschicht|흔적|시간의\\s*(?:층|켜)|역사적\\s*(?:맥락|층위|기억|가치))",""],"H5":["(?:archiving|archivio|archives? (?:de|du)|archivierung|oral histories|photographic (?:record|collection|documentation)|documenting the history|기록물|기록\\s*보관소|기록을\\s*(?:모|전시|수집|보존)|(?:사진|문서|기록)[^.!?\\n]{0,12}(?:수집|보관|아카이빙)|資料館|アーカイブ|photographic inventory|fotografische inventur|i documented|資料室|文書館)|(?:\\barchiv(?:e|es|al)\\b|stadtarchiv|아카이브|기록관|기록보관)",""],"H6":["(?:\\bgrief\\b|grieving|bereavement|columbarium|graveyard|necropolis|rituals? of death|trauer|sepoltura|deuil|애도|매장지|납골|묘역|葬儀)|(?:cimetière|funéraire|墓地|葬儀)|(?:\\b(?:cemeter|crematori|funer(?:al|ary)|burial|mourning|mortuar)|friedhof|krematorium|bestattung|cimiter|crematorio|장례|장묘|봉안|묘지|화장장|추모공원)",""],"H7":["(?:\\bcolonial\\b|colonization|colonisation|settler colonial|imperialism|indigeni[sz]ation|kolonial|colonial[ei]|식민|일제\\s*(?:강점|시대)|제국주의|植民地)|(?:\\b(?:post[- ]?colonial|decoloni[zs]|coloniali[sz]m|colonial (?:past|history|legacy|rule|violence|heritage))|kolonialismus|dekolon|colonialismo|식민지|탈식민)",""],"H8":["(?:(?:industrial|textile|factories|factory|warehouse|mill\\b|brewery|quarr(?:y|ies)|mine\\b|mining|shipyard|slaughterhouse|power plant|silo|foundry|dockyard)[^.!?。！？;\\n]{0,35}(?:heritage|legacy|memory|past\\b|history|historic|remains|former|once\\b|traces|ruins|remnants|tradition)|(?:heritage|legacy|memory|past\\b|history|historic|remains|former|once\\b|traces|ruins|remnants|tradition)[^.!?。！？;\\n]{0,35}(?:industrial|textile|factories|factory|warehouse|mill\\b|brewery|quarr(?:y|ies)|mine\\b|mining|shipyard|slaughterhouse|power plant|silo|foundry|dockyard)|industrial archaeology|industrial relic|industriegeschichte|industrieerbe|patrimonio industriale|patrimoine industriel|산업(?:화|의|적)?\\s*(?:기억|역사|시대|흔적|유적|유산)|(?:공장|공단|탄광|조선소|채석장|광산|산업단지)[^.!?\\n]{0,20}(?:과거|역사|기억|흔적|자리했|이전)|産業遺産|textilfabrik|historische[nsr]? [a-zäöü]{0,10}fabrik|héritage du site industriel|industrial history|old warehouse|industrial remains)|(?:産業遺産)|(?:industrial heritage|industriekultur|industriedenkmal|archeologia industriale|산업\\s*유산)",""],"E0":["(?:classrooms?|pedagog|teaching|pupils?|kindergarten|knowledge (?:exchange|transfer|sharing|centre|center|hub)|(?:share|pass on|transmit) (?:their )?knowledge|schul(?:haus|gebäude|anlage|hof)|klassenzimmer|unterricht|pädagog|scuol[ae]|insegnamento|scolastico|enseignement\\b|교실|교정에서|배움|유치원|學校|学校|教育|学習)|(?:école|scolaire|éducation|学校|教育)|(?:educati\\w*|learning|\\bschools?\\b|schule\\b|schulen\\b|scuola|(?<!대)학교|학습|교육|istruzione|scuol[ae]\\b|didattica|bildungseinrichtung|école\\b)","machine learning|deep learning|reinforcement learning"],"E1":["(?:exhibit(?:ed|ing)\\b|art (?:galler|installation)|(?:performing arts|concert hall|cinema|auditorium|amphitheat|opera house)|performance (?:hall|space|venue|stage|art|area)|live music|stage for|dance performances?|konzerthaus|konzertsaal|bühne|galerie|ausstell|mostr[ae] (?:di|d.ar)|spazi[oi] espositiv|spettacolo|expositions?|spectacles?|musée|전시(?:하|되|관|를|와|하는|물|로|가|의|에)|갤러리|영화관|음악당|콘서트|무대\\s*(?:공간|시설)|展示|美術館|博物館|劇場)|(?:musée|théâtre|salle d.exposition|博物館|美術館|劇場|展示室)|(?:museum|museo|exhibition|theat(?:re|er)|ausstellung|kunsthalle|미술관|박물관|전시[실공장회]|극장|공연|ausstellungs|teatro|galleria d.arte|esposizion|공연장|공연\\s*공간|전시\\s*공간)",""],"E2":["(?:reading (?:hall|room|space)|book (?:collection|lending)|media librar|lesesaal|leseraum|sala di lettura|자료실|독서\\s*(?:실|공간)|서재|문고|図書館|閲覧)|(?:bibliothèque|図書館)|(?:\\blibrar(?:y|ies)\\b|bibliothek|bibliotec[ah]|도서관|열람실|médiathèque|bibliothèque)",""],"E3":["(?:(?:artistic|creative|music|recording|dance|youth|rehearsal|painting|sculpture) (?:studio|workshop|space|arcade|room)|studio (?:space|corridor)|arts? residency|artist[aei]s?\\b|kunstatelier|künstler|atelier[s]?\\b|예술인|작가\\s*(?:레지던시|작업실)|창작\\s*(?:활동|시설)|예술\\s*창작|アトリエ|芸術家)|(?:\\bartists?\\b|art studios?|artist.in.residence|künstleratelier|예술가|창작\\s*(?:실|공간|스튜디오))",""],"E4":["(?:文化・芸術|市民会館|cultural (?:venue|building|complex|activit|program|production|infrastructure|destination|uses?|centre|platform)|arts? (?:cent(?:re|er)|complex|institution|hub)|kultur(?:haus|räume|raum|ort|einrichtung)|centro culturale|spazi[oi] cultural|centre culturel|usages culturels|문화\\s*(?:복합|회관|예술|프로그램|활동|거점)|복합\\s*문화|文化施設|文化センター)|(?:centre culturel|文化施設)|(?:cultural (?:cent(?:re|er)|space|hub|institution|facilit)|kulturzentrum|문화\\s*(?:시설|공간|센터))",""],"E5":["(?:\\bcampus (?:building|plan|life|design|development)|university campus|(?:vocational|professional|skill[s]?|job) training|training cent(?:re|er)|higher education|academic (?:institution|building)|school of (?:dramatic arts|architecture|arts?|design|medicine)|architecture school|apprenticeship|hochschule|berufsschule|universitäts|politecnico|formazione professionale|université|캠퍼스|대학(?:생|의|에서|을|부지|건물)|직업\\s*훈련|전문\\s*교육|大学|職業訓練)|(?:université|大学施設)|(?:\\buniversit(?:y|ies|ät|à)\\b|berufsausbildung|ausbildungs(?:zentrum|stätte)|weiterbildung|직업\\s*교육|대학교|대학원)",""],"F0":["(?:data[- ]?(?:cent(?:er|re)|farm|warehouse)|server (?:farm|room|hall)|cloud computing|rechenzentr|serverfarm|centro (?:dati|di elaborazione dati)|centre de données|서버\\s*(?:실|팜)|데이터\\s*저장\\s*시설)|(?:centre de données|データセンター)|(?:data cent|datenzentr|데이터\\s*센터)",""],"F1":["(?:machine learning|deep learning|neural network|generative (?:ai|model|adversarial)|large language model|text[- ]to[- ]image|computer vision|\\brobots?\\b|robotik|maschinelles lernen|intelligenza artificiale|intelligence artificielle|생성형\\s*(?:ai|모델)|딥러닝|머신러닝|기계\\s*학습|신경망)|(?:intelligence artificielle|robotique|人工知能|ロボット)|(?:algorith\\w*|artificial intelligence|\\bAI\\b|robotic\\w*|künstliche intelligenz|알고리즘|인공지능|로봇)",""],"F2":["(?:mixed reality|extended reality|immersive (?:digital|simulation|environment)|cyberspace|digital (?:twin|void|realm|world|environment)|game (?:world|engine)|erweiterte realität|realtà (?:aumentata|virtuale)|réalité (?:virtuelle|augmentée)|확장\\s*현실|혼합\\s*현실|디지털\\s*트윈|사이버\\s*공간)|(?:réalité virtuelle|仮想空間)|(?:\\bvirtual\\b|augmented reality|\\b(?:VR|AR|XR)\\b(?= (?:headset|experience|technology|space|environment))|metaverse|virtuell|가상\\s*(?:공간|세계|현실)|증강\\s*현실|메타버스)",""],"F3":["(?:\\bbim\\b|building information model|3[- ]?d (?:scan|model|print)|digital (?:\\w+ )?(?:mapping|map\\b|modelling|simulation|prototyp|workflow)|computational (?:tool|method|model|process)|cnc[- ](?:cut|mill|machine)|photogrammetr|motion capture|point cloud|generative design|additive manufactur|digitale[rsn]? (?:entwurf|modell|planung)|parametrisch|progettazione digitale|stampa 3d|maquette numérique|impression 3d|전산\\s*설계|파라메트릭|3d\\s*(?:스캔|모델링)|디지털\\s*(?:지도|시뮬레이션)|생성형\\s*설계)|(?:digital (?:fabricat|manufactur|design|model|tool)|3[dD][ -]print|computational design|parametric design|digitale (?:fertigung|produktion)|3d.druck|디지털\\s*(?:제작|설계|모델)|3d\\s*프린)",""],"F4":["(?:work(?:ing)? remotely|work(?:ing)? from home|platform (?:labou?r|work)|gig economy|digital (?:labou?r|access|work|exclusion)|internet access|homeoffice|telearbeit|digitaler graben|lavoro a distanza|télétravail|재택\\s*근무|플랫폼\\s*노동|정보\\s*격차|디지털\\s*(?:노동|접근성|문해))|(?:digital (?:nomad|divide|gaps?|inclusion|exclusion|literacy)|remote work|telework|digitale (?:nomaden|kluft|teilhabe)|디지털\\s*(?:노마드|격차|소외)|원격\\s*근무)",""],"F5":["(?:social (?:media|networking|networks?\\b)|online (?:platform|campaign|network|community|map|world|space|interaction|commerce)|virtual (?:neighbou?rhood|community|communication)|data infrastructure|digital landscape|communicate bodi|digital (?:technolog|connectivity|space|images?|archive|culture|interaction|world|age)|network of devices|information overload|e[- ]?commerce|internet of things|digitale[rsn]? (?:plattform|kommunikation|welt)|soziale medien|piattaform[ae] digital|reti digitali|transition numérique|réseaux sociaux|온라인\\s*(?:커뮤니티|공간|플랫폼|소통|활동|네트워크|전시)|소셜\\s*미디어|전자\\s*상거래|디지털\\s*(?:추모|문화|소통|이미지|기술)|가상\\s*(?:마을|커뮤니티))|(?:numérique|デジタル)|(?:digital (?:media|networks?|platform|archives?|infrastructure|communication)|digitale[nr]? (?:medien|infrastruktur|netzwerk)|디지털\\s*(?:미디어|매체|네트워크|플랫폼|아카이브|인프라))",""],"F6":["(?:sensor networks?|\\bsensors\\b|biometric|motion capture|(?:capture|record)\\w*[^.!?\\n]{0,22}(?:movement digitally|body movements?|gestures)|real[- ]time monitoring|facial recognition|tracking (?:devices?|systems?)|mise en données|datenerfassung|datensammlung|sensorik|sorveglianza|raccolta dati|collecte de données|실시간\\s*(?:감시|모니터링|추적|데이터)|생체\\s*(?:신호|정보)|동작\\s*인식|센서\\s*(?:기반|네트워크))|(?:surveillance|data collection|real.time data|smart cit|überwachung|감시\\s*(?:사회|체계)|데이터\\s*수집|스마트\\s*(?:도시|시티))",""],"N0":["(?:\\bsonic (?:environment|experience|landscape|space|architecture)|reverberation|resonance chamber|sound (?:and space|of water|waves|reflections|absorption)|listening (?:room|space)|klanglandschaft|paesaggio sonoro|소리(?:를|가|와|로)|잔향|울림을|음환경|音響)|(?:acoustique|sonore|音響|聴覚)|(?:\\bacoustic|soundscape|auditory|aural experience|sound installation|akustik|akustisch|klangraum|acustic|sonoro|청각|음향|소리의|사운드스케이프)",""],"N1":["(?:sense of touch|touch and (?:smell|feel|sight)|textures? of (?:materials?|the surface)|smell of|olfaction|fragrance|olfattiv|tastsinn|피부에|촉감|손끝|만지는|触覚|嗅覚)|(?:tactile|olfactif|触覚|嗅覚)|(?:\\btactile|\\bhaptic|\\bolfactory|sense of smell|olfatto|tattile|haptisch|촉각|후각|냄새|향기)",""],"N2":["(?:sequence of (?:spatial|different|interior|open|thresholds|experiences|courts)|architectural promenade|spatial journey|journey through (?:the |a )?(?:space|building|museum|exhibition|landscape|memorial)|walking through|wayfinding|processional|as (?:one|you|the visitor) (?:moves?|enters?|walks?|passes?)|abfolge von räumen|rundgang|percorso (?:espositivo|spaziale|sensoriale)|parcours (?:muséal|architectural|de visite)|공간의\\s*경험|공간(?:의)?\\s*전개|동선을\\s*(?:따라|교차|유도|연출)|動線|空間体験|(?:visitors?|viewer|observer|spectator)[^.!?。！？;\\n]{0,30}(?:guided|journey|ramp|path\\b|walk|move through|pass through|descend|ascend|enters?|sequence|progression)|(?:guided|journey|ramp|path\\b|walk|move through|pass through|descend|ascend|enters?|sequence|progression)[^.!?。！？;\\n]{0,30}(?:visitors?|viewer|observer|spectator)|(?:동선|계단|복도|경사로|통로|회랑|산책로)[^.!?。！？;\\n]{0,18}(?:경험|체험|유도|이어|시선|따라|순차|지나|통과|통해|연속|흐름)|(?:경험|체험|유도|이어|시선|따라|순차|지나|통과|통해|연속|흐름)[^.!?。！？;\\n]{0,18}(?:동선|계단|복도|경사로|통로|회랑|산책로)|circulation (?:route|path|system|pattern)|series of (?:rooms|spaces|courtyards|thresholds)|journey (?:begins|ends|from)|path through the (?:building|site|landscape)|(?:architectural|therapeutic|emotional) journey|(?:이끌|유도하)[^.!?\\n]{0,16}동선|복도[^.!?\\n]{0,14}(?:층마다|발코니|위치)|廻遊|回遊|空間構成)|(?:spatial sequence|sequence of (?:spaces|rooms|courtyards)|choreograph|raumfolge|raumsequenz|sequenza (?:di spazi|spaziale)|시퀀스|공간의 연속)",""],"N3":["(?:sunlight|qualities of light|light and (?:space|darkness)|light filters|light enters|filtered light|diffused light|play of light|chiaroscuro|lichtführung|lichthof|oberlicht|belichtung|lumière naturelle|luce zenitale|빛(?:을|이|의|과)\\s*(?:끌|조절|통해|들어|쏟|변화|연출|비치|차단|강도|유입|어둠)|빛이\\s*스며|빛과\\s*어둠|採光|光と影|(?:\\blight\\b)[^.!?。！？;\\n]{0,18}(?:filter|reflect|penetrat|illuminat|shadow|shade|diffus|darkness)|(?:filter|reflect|penetrat|illuminat|shadow|shade|diffus|darkness)[^.!?。！？;\\n]{0,18}(?:\\blight\\b))|(?:lumière naturelle|ombre et lumière|自然光|光と影)|(?:daylight|natural light|light and shadow|light and shade|lightwell|skylight|tageslicht|licht und schatten|luce naturale|luce e ombra|자연광|채광|빛과 그림자|천창)",""],"N4":["(?:\\bpercept(?:ual|ion)\\b|spatial (?:experience|sensation|atmosphere|perception)|embodied experience|experience of space|senses\\b|bodily experience|immersive (?:experience|environment|space|installation)|experience (?:of |the )?(?:moving|walking|touching)|atmospheric (?:quality|qualities|experience)|raumerlebnis|räumliche[nsr]? erfahrung|sinnliche|esperienza spaziale|expérience spatiale|감성적\\s*경험|공간(?:의|을|적)?\\s*(?:경험|체험)|시지각|신체적\\s*경험|시각(?:적)?\\s*(?:경험|효과|자극)|身体感覚|没入|知覚|body.s perspective|tangible world|body and space|experience through the body|the human senses|physical sensation|sensuality|視覚|感情を呼び覚|体験する)|(?:sensoriel|知覚|身体感覚)|(?:sensory|sensorial|perception of|phenomenolog|wahrnehmung|percezione|sensoriale|감각|지각적|공간\\s*경험)",""],"T0":["(?:prototypical form|historical model|traditional (?:house|dwelling|typology|building type|form)|vernacular (?:architecture|form|type|building)|urform|grundtyp|bautypus|tipo edilizio|modello tradizionale|전통\\s*(?:가옥|주거|주택|공간|건축|양식)|(?:건축|공간|주거|집|마을)(?:의)?\\s*원형(?:을|이|적)|전형적\\s*(?:공간|건축|형태|주거)|原型|new vernacular|traditional (?:[a-z-]+ )?(?:city|home|dwelling|villa)|ancient (?:[a-z-]+ ){0,2}houses?|architectural (?:precedents?|influences)|vernacular as|traditional building forms|vernacular typ)|(?:archétype|建築の原型)|(?:archetyp|archetip|archetypus|원형적|건축의 원형)",""],"T1":["(?:proof of concept|pilot (?:project|scheme|building)|demonstrator|experimental (?:model|house|structure|building)|full.scale (?:model|experiment|test|mock)|replicable model|modellprojekt|versuchsbau|modello sperimentale|실험\\s*(?:모델|주택|건축)|시범\\s*(?:모델|사업|단지)|시험\\s*제작|試作|(?:replicable|future.oriented|experimental|working|transferable|alternative) model|demonstration (?:project|unit)|デザイン実験)|(?:プロトタイプ)|(?:prototyp|prototip|프로토타입|시제품)",""],"T2":["(?:\\bstandard (?:unit|component|module|kit|size|dimension|system|grid)|repeatable|replicable (?:unit|system|module)|repetition of (?:a |the )?(?:unit|module|element|wall)|kit of parts|repeating (?:units?|modules?|elements?)|seriell\\w{0,3} (?:bauen|produktion)|rastermaß|sistema seriale|표준\\s*(?:모듈|유닛|규격|시스템|치수|평면)|(?:유닛|모듈|단위|평면|벽체)[^.!?\\n]{0,18}(?:쌓|반복|적층|조합)|반복(?:되는|적|된)?\\s*(?:유닛|단위|모듈|부재)|規格化|pre.engineered|standardised kit|off.the.shelf|catalogue of components|uniform (?:grid|system)|同質化|répétition de|trame régulière)|(?:standardisation|標準化)|(?:standardi[sz]|serial (?:housing|construction|production)|normierung|standardisier|standardizz|표준화|규격화)",""],"T3":["(?:(?:housing|dwelling|residential|apartment|house|living) (?:types?|model|unit|form|layout|prototype|pattern|configuration)s?\\b|(?:model|form|type|mode|typologies) of (?:[a-z-]+ ){0,2}(?:housing|living|dwelling|habitation)|co.?housing|co.?living|terraced hous|row hous|courtyard hous|single.family (?:house|home)|residential tower|wohnform|wohnmodell|wohngrundriss|wohnungsmix|einfamilienhaus|reihenhaus|grundrissvarianten|tipi abitativi|modello abitativo|forme d.habitat|(?:주거|주택|아파트|세대|가구)\\s*(?:유닛|타입|모델|평면|형태|형식|방식|단위)|(?:유형|타입)의\\s*(?:주거|주택|세대)|단독주택|다세대주택|연립주택|중정형\\s*주택|住戸|住宅形式|(?:typolog)[^.!?。！？;\\n]{0,35}(?:housing|residential|dwelling|apartment|houses?\\b)|(?:housing|residential|dwelling|apartment|houses?\\b)[^.!?。！？;\\n]{0,35}(?:typolog)|alternative housing|housing alternatives|housing (?:options|strategies)|(?:tower|vertical).{0,3} residential buildings|housing configuration|集合住宅|habitat (?:collectif|minimal)|wohnbebauung)|(?:typologies? de logements?|住居類型)|(?:(?:housing|dwelling|residential|apartment|house|living) typolog|typolog\\w* of (?:housing|dwelling|homes)|wohntyp|wohnungstyp|tipologie? abitativ|주거\\s*유형|주택\\s*유형)",""],"T4":["(?:hybrid (?:between|building|architecture|program|use|type|space|model)|hybridi[sz]ation|mixed.use (?:building|typology|complex|block)|new (?:kind|type|form) of (?:[a-z-]+ ){0,2}(?:building|living|housing|school|market|library|architecture)|mix of [^.!?\\n]{0,35}uses|reinterpreting the traditional|nutzungsmischung|hybride[nsr]? (?:nutzung|gebäude)|tipologia ibrida|유형(?:을|의)?\\s*(?:비틀|변형|조합|결합|전환|재해석|혼합)|(?:용도|프로그램|기능|유형)(?:의|을|을 서로)?\\s*(?:혼합|복합|결합|융합)|복합\\s*용도|複合用途|(?:typolog|building type|traditional (?:house|form))[^.!?。！？;\\n]{0,38}(?:hybrid|combin|redefin|revisit|reconsider|challenge|rethink|reinterpret|adapt|transform|mix|reinvent|reimag|explor|neue|neuinterpret)|(?:hybrid|combin|redefin|revisit|reconsider|challenge|rethink|reinterpret|adapt|transform|mix|reinvent|reimag|explor|neue|neuinterpret)[^.!?。！？;\\n]{0,38}(?:typolog|building type|traditional (?:house|form))|mixité|multifunctional community spaces|(?:uses|programs|functions) (?:are )?(?:combined|mixed|overlap)|(?:combination|mix|mixing|hybrid) of (?:different |multiple |diverse )?(?:uses|programs|functions)|new vernacular|(?:new|alternative|hybrid|emerging) typologies|(?:reimagined|reinterpreted) (?:as|for) (?:a |an )?(?:new|mix|hybrid)|nutzungsüberlagerung)|(?:(?:hybrid|new|alternative|different|emerging|novel|mixed|combined|reinterpret\\w*|rethink\\w*|reimagin\\w*).{0,23}typolog|typolog\\w*.{0,30}(?:hybrid|rethink|reimagin|reinterpret|transform)|neue\\w* typolog|nuova tipologia|(?:혼합|복합|새로운|재해석).{0,12}(?:건축|공간|주거)\\s*유형)",""],"T5":["(?:(?:library|school|hotel|hospital|museum|prison|factory|industrial|office|market|theat(?:re|er)|station|infrastructure|farm|greenhouse|bathhouse|public building)[^.!?。！？;\\n]{0,36}(?:typolog|building type|new (?:kind|type|model|form|version) of|prototype|rethink|reinvent|reinterpret)|(?:typolog|building type|new (?:kind|type|model|form|version) of|prototype|rethink|reinvent|reinterpret)[^.!?。！？;\\n]{0,36}(?:library|school|hotel|hospital|museum|prison|factory|industrial|office|market|theat(?:re|er)|station|infrastructure|farm|greenhouse|bathhouse|public building)|schultyp|schulhaustyp|(?:학교|도서관|시장|병원|공장|공공시설|공공건축|미술관|박물관|역사|오피스)\\s*(?:유형|모델|타입|형식)|(?:새로운|미래형)\\s*(?:학교|도서관|시장|공공시설|병원|공장)|agriculture typolog|(?:mobile|itinerant|travelling|traveling) (?:library|market|museum|school)|public building types?|公共施設の類型)|(?:(?:library|institutional|museum|school|industrial|office|factory|market|civic|educational|cultural|infrastructural|hospital|prison) typolog|typology of (?:the |an? )?(?:library|museum|school|hospital|office|factory|market|prison))",""],"T6":["(?:urban (?:morphology|form|pattern|model|block)|(?:city|perimeter|courtyard|residential|super)[ -]?block|street grid|block (?:pattern|structure|layout|form|perimeter|configuration)|siedlungsstruktur|blockrand|stadtstruktur|dorfstruktur|isolato urbano|morfologia urbana|îlot urbain|(?:가구|블록|도시|가로|필지)\\s*(?:조직|형태|구조|패턴|유형|모델)|가로주택|街区|(?:old|new) block (?:elements|layout)|urban hierarchies|urban thresholds|tissu bâti|échelle de l.îlot|building (?:blocks|patterns)|도시\\s*그리드)|(?:urban typolog|block typolog|courtyard typolog|tower typolog|typolog\\w* of (?:an? |the )?(?:urban block|city block|courtyard|tower)|stadttypolog|blocktypolog|도시\\s*유형|블록\\s*유형)",""],"M0":["(?:\\bclt\\b|glulam|cross.laminated|earthen (?:wall|building|construction)|\\badobe (?:brick|construction|wall)|\\bclay\\b|terracotta|terra cruda|laterizi|bois massif|terre crue|brique|황토|다짐흙|흙다짐|점토|집성목|판축|木造|木材)|(?:terre crue|en bois|en brique|木造|木材|煉瓦)|(?:timber|rammed earth|\\bbrick|wooden|holz|lehm|벽돌|목구조|목재|목조|흙벽|\\bwood\\b|legno|terra battuta|mattoni|stampflehm)",""],"M1":["(?:\\bmodules?\\b|scaffolding|kit of parts|flat.pack|disassembl|reassembl(?:e[ds]?|ing|y) (?:the |a )?(?:building|material|component|element|structure)|dry assembly|plug.and.play|bolted joints|dismantlable|reversible (?:structure|assembly|construction|joint)|baukasten|modulbau|modulare|fertigteil|elementbau|montaggio a secco|assemblaggio|préfabric|가조립|부재의\\s*조립|조립과|조립하|재조립|분해와\\s*조립|유닛을\\s*조합|組立|préfabriqu|modulaire|kit.of.parts|pre.fabricated|knock.down system)|(?:préfabrication|modulaire|プレファブ|モジュール)|(?:modular|prefabric|demountable|disassembly|vorfertig|모듈|조립식|프리패브|해체|vorgefertigt|prefabbricat|smontabile|조립형)",""],"M2":["(?:\\b(?:trusses|truss|cantilever|structural (?:design|element|support|principle|strategy|integrity|component)|space frame|portal frame|tensile structure|long.span|post.and.beam|columns and beams|beams and columns|floor slab|shell structure|retaining wall|load transfer|compression ring|scaffolding|lightweight structure)|tragstruktur|stützen|fachwerk|trägerrost|struttura reticolare|pilastri|structure porteuse|캔틸레버|트러스|기둥[과· -]+\\s*보|기둥식|구조적\\s*(?:안정|지지|역할)|하중|내진|벽식\\s*구조|라멘\\s*구조|가구식|장스팬|지지\\s*구조|옹벽|擁壁|架構|mega.frame|floating structure|pneumatic (?:structure|system)|timber frame|frame system)|(?:structure porteuse|架構|構造体)|(?:tragwerk|tragkonstruktion|skelettkonstruktion|tragend(?:e|er|en) (?:wand|struktur)|structural (?:system|frame|grid)|load[- ]bearing|struttura portante|구조체|내력벽|구조\\s*시스템|struttura in|struttura di)",""],"M3":["(?:beton(?:bau|decke|stütze|wand|platte)|béton|acier\\b|maçonnerie|stonework|stone (?:wall|construction|masonry)|reinforced cement|철재|석조|석재|석축|조적\\s*구조|鉄骨|コンクリート)|(?:béton|acier|鉄骨|コンクリート)|(?:\\bsteel\\b|\\bconcrete\\b|\\bmasonry\\b|stahl(?:beton|konstruktion|tragwerk|skelett)|sichtbeton|mauerwerk|ziegel|철골|철근|콘크리트|조적(?:조|벽|식)|calcestruzzo|acciaio|cemento armato|muratura)",""],"M4":["(?:material (?:properties|expression|qualities|experiments?|exploration|character|palette|behavio[u]?r)|properties of (?:the )?materials|surface texture|materialisation|materialization|materialeigenschaften|materialwahl|materialità|matérialité|(?:구조|기둥|재료)(?:를|가|의)?\\s*(?:그대로\\s*)?드러|노출\\s*콘크리트|재료성|질감|재료적|재료의\\s*(?:표현|감각|특징|가능성)|구축적|物質性|(?:material[s]?|fabric\\b|clay\\b|stone\\b|timber\\b)[^.!?。！？;\\n]{0,24}(?:properties|texture|expressive|qualities|tactile|translucen|eigenschaften|plasticity|roughness)|(?:properties|texture|expressive|qualities|tactile|translucen|eigenschaften|plasticity|roughness)[^.!?。！？;\\n]{0,24}(?:material[s]?|fabric\\b|clay\\b|stone\\b|timber\\b))|(?:matérialité|構築性)|(?:\\bmateriality|\\btectonics?(?! plate)\\b|materialität|물성|재질|재료의\\s*(?:성질|특성|질감))",""],"M5":["(?:building (?:methods?|system|technique|process|tradition)|construction (?:process|system|practice|principle|detail|technology|sequence|strategy)|assembly (?:method|process|sequence|technique)|joinery|self.build|self.construction|digital fabrication|additive manufacturing|3d.print|traditional craftsmanship|building with (?:earth|wood|timber)|bautechnik|baukonstruktion|bauprozess|fügetechnik|bausystem|selbstbau|technik des bauens|tecnic[hae]+ (?:costruttiv|di costruzione)|sistema costruttivo|technique constructive|autoconstruction|공법|시공법|시공\\s*(?:과정|순서)|건축\\s*(?:방식|기법|기술)|접합(?:부|방식)|자력\\s*건축|직접\\s*시공|工法|(?:construction|building) (?:skills|craft|tradition|knowledge)|techniques de construction|건축\\s*과정|주민이\\s*직접\\s*(?:고친|짓)|building by hand)|(?:construction (?:method|technique)|bauweise|konstruktions(?:weise|detail|prinzip)|구법|시공\\s*(?:방식|방법|기술))",""],"K0":["(?:(?:ris(?:e|ing)|fluctuat\\w*|chang\\w*|seasonal) (?:in )?(?:sea|water|river) levels?|water levels? (?:ris|fluctuat)|sturmflut|überflut|pegelanstieg|inondab|allagabil|alluvion|innalzamento del mare|crues? (?:du|de|des)|범람|해일|수위\\s*(?:변|상승)|우기와\\s*건기|coastal inundation|storm surge|coastal submersion|침수|수해|홍수터)|(?:inondation|洪水|浸水)|(?:flood|sea.level|hochwasser|홍수|침수|해수면|inondazion|allagament|überschwemm|überflutung|meeresspiegel)",""],"K1":["(?:photovoltaic|\\b(?:bipv|pv[ -](?:panel|module|cell))\\b|solar (?:panels?|power|farm|cells?)|wind (?:turbine|farm|power)|photovoltaik|solaranlage|windkraft|fotovoltaic|éolien|태양광\\s*(?:발전|패널|모듈|설비)|풍력\\s*발전|energy[- ](?:saving|efficient|demand|consumption|performance|standard|positive|neutral|burden|cost|transition|autonom|use|self.sufficien)|(?:low|zero|clean|green|renewable|produc\\w*|generat\\w*)[- ]energy|decarboni|greenhouse gas|fossil fuels?|\\bco₂|net[- ]zero|energiewende|energie(?:bedarf|einspar|autark|standard)|energetische[nrs]? sanierung|efficienza energetica|energie rinnovabili|énergétique|에너지\\s*(?:소비|전환|사용량|절약|저감|절감|생산|제로|자급)|신재생\\s*에너지|온실가스|화석\\s*연료)|(?:énergétique|bas carbone|エネルギー|脱炭素)|(?:\\bcarbon\\b|carbon[- ](?:neutral|footprint|emission|storage)|\\bco2|renewable energy|energy efficien|energieeffizi|탄소|에너지\\s*효율|재생에너지|emissioni|erneuerbare energ|energieverbrauch|에너지 자립)","carbon (?:fib[er]|copy|paper)|salt and carbon pollution|태양광\\s*발전소를[^.!?\\n]{0,12}오인|탄소\\s*섬유"],"K2":["(?:heat[- ]?wave|urban (?:over)?heat|extreme heat|rising temperatures|cooling (?:of|the) (?:urban|city)|heat stress|hitze(?:stress|periode|welle|insel|belastung)|überhitzung|ansteigende[nr]? temperaturen|isola di calore|îlot de chaleur|도시\\s*(?:열환경|열\\s*환경|열기|냉각)|열대야|열\\s*스트레스)|(?:îlot de chaleur|microclimat|微気候)|(?:micro.?climat|urban climate|heat island|mikroklima|stadtklima|미기후|도시\\s*기후|열섬|폭염)",""],"K3":["(?:passive (?:thermal|strateg|house|performance)|thermal (?:mass|envelope|buffer|insulation|performance|regulation|cooling)|cross[- ]ventilation|stack effect|solar (?:gain|shading)|(?:natural|passive|night|evaporative) cooling|greenhouse envelope|double[- ]skin|climatically (?:controlled|and spatially|a perfect)|climate-sensitive architecture|climatic (?:considerations|variations)|energy efficient glazing|energy[- ]efficient (?:glazing|envelope)|sonnenschutz|querlüftung|lüftungskonzept|passivhaus|wärmedämm|behaglichkeit|ventilazione naturale|comfort termico|ventilation naturelle|confort thermique|이중\\s*외피|맞통풍|일사\\s*(?:차단|조절)|(?:자연|교차)\\s*통풍|채광과\\s*(?:환기|통풍)|자연\\s*냉방|열\\s*(?:완충|성능|환경))|(?:thermal comfort|passive (?:cool|heat|solar|design|ventilat)|natural ventilation|bioclimat|indoor climate|raumklima|wärmeschutz|natürliche belüftung|sommerlicher hitzeschutz|단열|패시브|자연\\s*환기|열\\s*쾌적)",""],"K4":["(?:water (?:stress|deficit|depletion|insecurity|crisis)|too little water|lack of (?:fresh |drinking )?water|desertification|drying (?:up|out)|trockenheit|wassermangel|abnehmende bodenfeuchtigkeit|siccità|scarsità (?:di acqua|d.acqua)|sécheresse|식수\\s*난|갈수기|수자원\\s*부족|사막화)|(?:\\bdrought|water (?:scarcity|shortage)|dürre|wasserknappheit|가뭄|물\\s*부족)",""],"K5":["(?:(?:flood|heat|drought|wildfire|storm|disaster|climatic|climate)[- ](?:proof|risk|resistan|respon|resilien|mitigation|protect|defen|control|prevention|management|sensitive|adaptive)|(?:adapt\\w*|respond\\w*|mitigat\\w*|protect\\w*|embrac\\w*|accommodat\\w*|resilien\\w*|prepar\\w*)[^.!?\\n]{0,31}(?:flood|rising (?:water|sea|temperatures)|extreme (?:weather|heat)|climate change|climate risks|wildfire|landslide)|(?:floodable|inondabile|allagabil)|(?:flood|landslide|disaster|wildfire)[- ](?:relief|preparedness|mitigation|shelter)|(?:cooling|mitigat\\w*)[^.!?\\n]{0,25}(?:heat island|urban heat|local climate)|(?:capture|store|retain) and filter floodwater|hochwasserschutz|hitzeschutz|löschwasser|anpassung an den klimawandel|adattamento climatico|adaptation au changement|(?:범람|수해|홍수|수위|침수|산불|산사태|폭염|기후)[^.!?\\n]{0,18}(?:대응|적응|대비|완화|조절|방지|저감|회복력)|방재\\s*(?:도시|공원|시설))|(?:adaptation climatique|気候適応)|(?:climate[- ](?:change )?(?:resilien|adapt)|adapt(?:ing|ation)? to (?:a changing climate|climate change)|klima(?:anpassung|resilien)|klimaangepasst|기후\\s*(?:변화\\s*)?(?:적응|회복력))",""],"K6":["(?:wildfires?|forest fires?|bushfires?|waldbr[äa]nd|brand (?:einer|der) wald|incendi boschivi|산불|natural disasters?|(?:climate|climatic) (?:breakdown|catastroph|crisis)|cataclysmic|extreme weather|earthquake|landslide|tsunami|naturkatastroph|extremwetter|crisi climatica|catastrofe naturale|urgence climatique|자연\\s*재해|이상\\s*기후|기상이변|지진\\s*(?:피해|이후|대응)|산사태|기후\\s*비상)|(?:climate (?:crisis|emergency|catastrophe|disaster)|klima(?:krise|katastrophe|notstand)|기후\\s*(?:위기|재난))",""],"K7":["(?:whole[- ]life (?:carbon|emissions)|life[- ]cycle (?:impact|emission|energy)|life[- ]cycle of (?:construction|building) materials|cradle[- ]to[- ](?:grave|gate)|embodied (?:co2|co₂|impact)|\\blca\\b|lebenszyklus(?:analyse|bilanz)|grau(?:e|en|er) emission|energia grigia|énergie grise|내포\\s*에너지|전\\s*생애\\s*주기|전과정\\s*(?:탄소|환경)|생애\\s*주기\\s*평가)|(?:embodied (?:carbon|energy|emissions)|life.cycle (?:assessment|analysis|carbon)|graue energie|grauer energie|ökobilanz|내재\\s*(?:탄소|에너지)|전과정\\s*평가)",""],"K8":["(?:changing (?:global )?climate|climatic (?:change|shift)|warming (?:world|planet)|global temperature rise|klimatische[nr]? veränderung|erderwärmung|erwärmung der erde|riscaldamento globale|changement climatique|réchauffement climatique|기후\\s*변동|지구\\s*가열)|(?:changement climatique|réchauffement climatique|気候変動)|(?:climate change|global warming|klimawandel|cambiament\\w* climatic|기후\\s*변화|지구\\s*온난화)",""],"L0":["(?:wildlife|animal[- ]aided|fish (?:passage|hatchery|ladder|spawning|hiders?|shelters?)|nesting (?:ground|site|box)|pollinators?|endangered (?:animals?|species)|animal habi\\s?tats?|arten(?:schutz|sterben)|biotop|fauna selvatica|야생\\s*(?:동물|생물)|멸종\\s*위기|산란장|조류\\s*보호|flora and fauna|plant collection|native (?:plants|species|vegetation)|species (?:diversity|richness|loss)|ecological niche|baumsterben|tierwelt|fauna e flora|생물종|동식물|자생\\s*(?:식물|종)|종\\s*다양성)|(?:biodiversité|生物多様性)|(?:\\bhabitats?(?! for (?:people|humans|humanity))\\b|biodivers|lebensr(?:aum|äume)|artenvielfalt|서식|생물\\s*다양|생태\\s*통로)","human habitats?|habitat(?:ion|s? for (?:residents|humans|people))|lebensraum für menschen|서식지?를 작성"],"L1":["(?:peat(?:lands?|\\s+(?:bog|marsh|landscape))|marshlands?|\\bmarshes\\b|rewetting|wiedervernäss|moorlandschaft|torbier|이탄지|재습지화|estuari|tidal (?:flat|marsh|zone)|saltmarsh|riverine|riverbank (?:ecosystem|restoration|erosion)|(?:river|lake|aquatic|coastal|marine|freshwater) (?:ecolog|ecosystem|habitat|restoration)|fish (?:hatchery|passage|ladder|spawning|hiders?|shelters?)|river (?:pollution|contamination)|river,? polluting|river and city|수질[^.!?\\n]{0,10}지역 공동체|floodable park|parco urbano inondabile|flussauen|auwald|ufervegetation|zone umide|ecosistema fluviale|zones? humides?|수변\\s*생태|하천\\s*(?:복원|정화|생태)|기수역|수생\\s*(?:식물|생물)|염습지|수질[^.!?\\n]{0,16}(?:개선|회복|정화|어업))|(?:zones? humides?|湿地)|(?:wetland|salt marsh|mangrove|riparian|intertidal|floodplain|feuchtgebiet|auenland|zona umida|습지|갯벌|생태\\s*하천)",""],"L2":["(?:human[- ](?:wildlife|animal)|animal[- ]aided|post[- ]?human (?:architecture|ecolog|design)|coexist\\w* (?:of |with )?(?:humans|animals|other species|wildlife)|(?:people|human[s]?)[^.!?\\n]{0,24}(?:animals?|insects?|other species|plants and|wildlife)|fish and (?:the )?people|(?:mensch und tier|mehr.als.mensch|multispezies)|multispecie|non[- ]umani|animali e umani|인간\\s*(?:이외|너머)|(?:사람|인간|도시)[^.!?\\n]{0,12}(?:동물|생물종|동식물)|(?:동물|동식물|야생생물)[^.!?\\n]{0,15}(?:공존|회복|돌봄)|다종\\s*(?:관계|도시))|(?:non-humain|非人間)|(?:non[- ]?human|more.than.human|multi[- ]?species|interspecies|beyond human|nichtmensch|nicht.mensch|non umano|비인간|다종\\s*공|동물과|인간과 동물)",""],"L3":["(?:re[- ]?naturali[sz]|rewetting|wiedervernäss|afforestation|forest regrow|spontaneous garden|restorative (?:ecolog|landscape|modes of posthuman)|habitat (?:creation|restoration|regeneration)|(?:restore\\w*|reviv\\w*|regenerat\\w*|repair\\w*|recover\\w*)[^.!?\\n]{0,28}(?:ecolog|biodivers|river|forest|wetland|peat|habitat|marsh|mangrove)|(?:forest|river|wetland|ecosystem|peatland|coastal|landscape|wildlife|ecology) (?:restoration|regeneration|recovery)|wiederaufforstung|ripristino (?:ambientale|ecologico)|riattivazione del corridoio ecologico|renaturation|(?:숲|산림|하천|습지|자연|식생|생태계?)\\s*(?:을|를|의)?\\s*(?:복원|회복|재생)|(?:혼합림|자생림)\\s*조성)|(?:renaturation|自然再生)|(?:rewild|reforestation|ecological (?:restoration|regeneration|rehabilitation|recovery)|restore.{0,22}ecosystem|renaturier|rinaturalizza|생태.{0,5}복원|재야생)",""],"L4":["(?:decontaminat|(?:polluted|toxic|contaminated) (?:terrain|ground|river|water|sediment|brownfield)|(?:water|groundwater|river|salt|heavy metal|sediment) (?:and carbon )?(?:pollution|contamination)|oil (?:spill|slick)|(?:brownfield|land|environmental|site) remediation|boden(?:verschmutzung|kontamination)|schadstoffbelast|suoli contaminati|dépollution|오염\\s*(?:부지|정화|토지|토양|하천)|수질\\s*오염|기름\\s*유출|중금속\\s*오염|토양\\s*복구)|(?:phytoremediation|bioremediation|soil (?:remediation|pollution|contamination)|contaminated (?:soil|land|sites?)|altlasten|bodensanierung|bonifica|토양\\s*(?:정화|오염)|오염된\\s*토양)",""],"L5":["(?:(?:green[- ]blue|blue[- ]green|ecological|biodiversity|habitat|vegetated) (?:grid|belt|network|corridor|link|infrastructure)|green (?:spine|link|belt)|wildlife (?:crossing|bridge)|biotopverbund|grün(?:gürtel|korridor|netz)|rete ecologica|trame verte|녹지\\s*(?:망|체계|연계)|생태\\s*(?:연결|통로|다리)|녹색\\s*회랑)|(?:green (?:corridors?|networks?|infrastructure)|ecological (?:corridors?|networks?|connectivity)|wildlife corridor|grünzug|grünverbindung|corridoio ecologico|생태\\s*(?:축|네트워크|회랑)|녹지\\s*(?:연결|축|네트워크))",""],"L6":["(?:urban (?:ecosystem|biodiversity|wildlife|nature|green[- ]blue|forest)|(?:river and city|nature and the people|nature in the city)|ecological (?:urbanism|knowledge|edge|transformation|justice|integrity|network)|(?:ecolog\\w*|wildlife)[^.!?\\n]{0,28}(?:social|community|urban|city)|(?:urban|city|social|human)[^.!?\\n]{0,29}(?:ecolog|wildlife|ecosystem)|green infrastructure|anthropocene|stadtnatur|sozial.ökolog|ökologischer stadt|écologie urbaine|생태\\s*관리|자연과\\s*도시의\\s*(?:관계|경계)|도시\\s*(?:숲|자연|생물)|인간과\\s*자연의\\s*공존|생태\\s*(?:도시|수용력|공동체|환경\\s*조성))|(?:écologie urbaine|都市生態)|(?:urban ecolog|social ecolog|socio.ecolog|political ecolog|stadtökolog|ecologia urbana|도시\\s*생태|사회\\s*생태)",""],"J0":["(?:rain[- ]water|storm[- ]?water|gr[ae]y[- ]?water|(?:surface|urban|roadway) run[- ]?off|sewage|water (?:purification|filtration|retention|recycling|reuse)|(?:filter\\w*|purify\\w*|collect\\w*|harvest\\w*) (?:the )?(?:flood)?water|drainage (?:system|channel)|排水(?:施設|溝|路|機能)|wasseraufbereitung|regenrückhalt|grauwasser|schwammstadt|entwässerung|defluss[oi]|acque reflue|eaux (?:pluviales|usées)|우수\\s*(?:처리|집수|활용|관리)|중수도|오수\\s*처리|정수\\s*시설|물\\s*(?:정화|재이용|재활용)|배수\\s*(?:시설|시스템))|(?:eaux pluviales|eaux usées|雨水|排水処理)|(?:rainwater|water (?:management|treatment|cycle)|regenwasser|abwasser|빗물|하수|우수\\s*저류|acqua piovana|acque piovane)","지하수(?:위|층|면)?"],"J1":["(?:landfill|garbage|refuse (?:collection|disposal)|scrap (?:yard|metal)|discarded materials|reprocessing|mülldeponie|müllentsorgung|wertstoff|riciclo|scarti|discarica|déchets|매립지|매립장|폐자원|업사이클|재자원화|분리수거|폐플라스틱)|(?:recyclage|déchets|廃棄物|リサイクル)|(?:recycl\\w*|upcycl\\w*|\\bwaste\\b|wiederverwend\\w*|재활용|폐기물|쓰레기|riciclaggio|riciclat|rifiuti|abfall|recycling)","waste (?:of )?(?:time|space|potential)|laid to waste"],"J2":["(?:(?:reus(?:e[ds]?|ing)|reclaim\\w*|salvag\\w*|recover\\w*|harvest\\w*|repurpos\\w*|recycl\\w*) (?:of |the |existing |old |building |construction |demolition |structural |concrete |steel ){0,3}(?:materials?|components?|elements?|bricks?|beams?|slabs?|timber|debris|rubble|waste)\\b|(?:slabs?|components?|bricks?|beams?|rubble|timber|building elements?|demolition waste|construction waste|structural steel)\\b[^.!?\\n]{0,38}\\b(?:reus|recycl|recover|reclaim|rehabilitat|salvag)|(?:material|component|bauteil) (?:recovery|re[- ]?use|salvage|reclamation|storage)|(?:steel|timber|brick) (?:taken |salvaged )?from (?:a |the )?(?:disused|decommissioned|demolished|dismantled)|bauteil(?:ernte|wiederverwendung|gewinnung)|wiederverwendung von (?:bau|material)|rückbau(?:material|teile)|matériaux de (?:réemploi|récupération)|réemploi (?:de|des) (?:matériaux|éléments)|recupero (?:dei |di )?(?:materiali|inerti)|(?:폐자재|폐콘크리트|해체재|철거재|고재|골재|부재|건자재|자재|철골|벽돌|건축\\s*재료)[^.!?\\n]{0,15}(?:재\\s*사용|회수|재활용|수거|재이용|재가공|다시\\s*사용)|(?:회수|수거|재활용|재사용|재생)\\s*(?:한|된|가능한|하여\\s*만든)?\\s*(?:부재|건자재|골재|건축\\s*재료|자재|벽돌|철골)|circularity|(?:closed|closing)[- ](?:the )?(?:resource |material )?loop|(?:material|resource) (?:circulation|reuse|efficiency|flow|loop)|materially circular|circular (?:building|design|architecture|approach)|kreislauf(?:fähig|gerecht)|ressourcenkreislauf|economia circolare|économie circulaire|자원\\s*(?:순환|재생|회수)|순환\\s*(?:건축|구조|체계|자원)|재료\\s*순환)|(?:économie circulaire|資源循環)|(?:circular (?:econom|material|construction)|material (?:cycle|loop|passport)|kreislaufwirtschaft|materialkreislauf|baustoffkreislauf|zirkulär|순환\\s*경제|자재\\s*순환|업사이클)","zirkulär(?:e|en|er|es)? (?:bewegung|form|weg|erschließung)"],"J3":["(?:water (?:storage|network|distribution|security|shortage|rights|collection|tower|tank|reservoir|management system)|(?:drinking|potable|fresh) water|(?:irrigation|canal) (?:system|network)|aqueduct|desalination|(?:water|treatment|storage) reservoirs?|filter floodwater|wasserspeicher|wasser(?:verteilung|bezugsquelle|aufbereitung|infrastruktur)|löschwasser|trinkwasser|acquedotto|(?:una |la )diga\\b|système hydraulique|eau potable|저수지|저류조|취수\\s*(?:시설|장|원)|상수도|댐\\s*(?:건설|방류)|수질\\s*관리|용수\\s*공급|물\\s*관리)|(?:water (?:infrastructure|systems?|supply|resources?)|wastewater|waterworks|wasserversorgung|wasserkreislauf|수자원|물\\s*순환|정수장)",""],"J4":["(?:waste[- ]to[- ]energy|anaerobic digestion|biofuel|biomasse|müllheizkraft|termovalorizzatore|inceneritore|biomasse|폐기물\\s*에너지|바이오\\s*(?:가스|연료)|소각\\s*시설)|(?:\\bbiomass|biogas|incinerat|müllverbrennung|소각장|바이오매스)",""],"J5":["(?:(?:reus(?:e[ds]?|ing)|reclaim\\w*|salvag\\w*|recover\\w*|harvest\\w*|repurpos\\w*|recycl\\w*) (?:of |the |existing |old |building |construction |demolition |structural |concrete |steel ){0,3}(?:materials?|components?|elements?|bricks?|beams?|slabs?|timber|debris|rubble|waste)\\b|(?:slabs?|components?|bricks?|beams?|rubble|timber|building elements?|demolition waste|construction waste|structural steel)\\b[^.!?\\n]{0,38}\\b(?:reus|recycl|recover|reclaim|rehabilitat|salvag)|(?:material|component|bauteil) (?:recovery|re[- ]?use|salvage|reclamation|storage)|(?:steel|timber|brick) (?:taken |salvaged )?from (?:a |the )?(?:disused|decommissioned|demolished|dismantled)|bauteil(?:ernte|wiederverwendung|gewinnung)|wiederverwendung von (?:bau|material)|rückbau(?:material|teile)|matériaux de (?:réemploi|récupération)|réemploi (?:de|des) (?:matériaux|éléments)|recupero (?:dei |di )?(?:materiali|inerti)|(?:폐자재|폐콘크리트|해체재|철거재|고재|골재|부재|건자재|자재|철골|벽돌|건축\\s*재료)[^.!?\\n]{0,15}(?:재\\s*사용|회수|재활용|수거|재이용|재가공|다시\\s*사용)|(?:회수|수거|재활용|재사용|재생)\\s*(?:한|된|가능한|하여\\s*만든)?\\s*(?:부재|건자재|골재|건축\\s*재료|자재|벽돌|철골)|(?:construction|building|demolition|discarded|found|second[- ]hand|reused|surplus|reusable|locally sourced)[- ](?:materials?|waste|debris)|reclaimed (?:wood|steel|stone)|(?:demolition|construction|building) rubble|rubble, (?:metal|timber|brick)|bauschutt|baumaterial|materiali da costruzione|matériaux de construction|건축\\s*재료|건자재|해체재|철거\\s*(?:잔재|자재|폐기물)|잉여\\s*자재|폐자재|재생\\s*골재)|(?:matériaux de construction|建設資材)|(?:baustoff|salvaged material|reclaimed (?:materials?|timber|brick)|건축\\s*자재|건설\\s*폐기물|해체\\s*자재)",""],"J6":["(?:(?:reus(?:e[ds]?|ing)|reclaim\\w*|salvag\\w*|recover\\w*|harvest\\w*|repurpos\\w*|recycl\\w*) (?:of |the |existing |old |building |construction |demolition |structural |concrete |steel ){0,3}(?:materials?|components?|elements?|bricks?|beams?|slabs?|timber|debris|rubble|waste)\\b|(?:slabs?|components?|bricks?|beams?|rubble|timber|building elements?|demolition waste|construction waste|structural steel)\\b[^.!?\\n]{0,38}\\b(?:reus|recycl|recover|reclaim|rehabilitat|salvag)|(?:material|component|bauteil) (?:recovery|re[- ]?use|salvage|reclamation|storage)|(?:steel|timber|brick) (?:taken |salvaged )?from (?:a |the )?(?:disused|decommissioned|demolished|dismantled)|bauteil(?:ernte|wiederverwendung|gewinnung)|wiederverwendung von (?:bau|material)|rückbau(?:material|teile)|matériaux de (?:réemploi|récupération)|réemploi (?:de|des) (?:matériaux|éléments)|recupero (?:dei |di )?(?:materiali|inerti)|(?:폐자재|폐콘크리트|해체재|철거재|고재|골재|부재|건자재|자재|철골|벽돌|건축\\s*재료)[^.!?\\n]{0,15}(?:재\\s*사용|회수|재활용|수거|재이용|재가공|다시\\s*사용)|(?:회수|수거|재활용|재사용|재생)\\s*(?:한|된|가능한|하여\\s*만든)?\\s*(?:부재|건자재|골재|건축\\s*재료|자재|벽돌|철골)|materials? (?:library|warehouse|exchange|repository|salvage|stockpile)|reclamation (?:yard|cent)|reusable components?|bauteilkatalog|materiallager|urbanes bergwerk|miniera urbana|재료\\s*(?:은행|회수)|도시\\s*채굴|자재\\s*(?:회수|저장소|창고))|(?:urban mining|material bank|building as (?:a )?material|material depot|bauteilbörse|bauteillager|도시\\s*광산|자재\\s*은행)",""],"B0":["(?:\\bfarms?\\b|\\bfarmers?\\b|food (?:security|sovereignty|supply|system|processing)|fisher(?:y|ies)|fishing (?:village|industry|community)|aquaculture|crop production|horticultur|bauernhof|landwirt|lebensmittelproduktion|fischerei|pesca artigianale|alimentare|agriculture|agricole|農業|어업|어촌|양식장|축산업|영농|농민|농가\\s*(?:소득|생산)|식량\\s*(?:안보|자급)|먹거리\\s*생산)|(?:agriculture|agricole|alimentaire|農業|食料生産)|(?:agricultur|food production|\\bfarming|landwirtschaft|농업|농사|식량\\s*생산|agricol|coltivazione|allevamento|landbau|urban farming)",""],"B1":["(?:artisans?|crafts(?:man|men|people)|makers?[- ]?space|fab[- ]?lab|woodwork\\w*|carpentry|ceramic studio|metal fabrication|(?:machinery|bicycle|bike) repair|working yard|construction hall|scenography laboratory|schreinerei|tischlerei|manufaktur|botteg(?:a|he) artigian|artisanat|atelier de fabrication|수공업|수작업\\s*공간|목공|작업장|제작\\s*(?:실|소|공간|시설)|장인\\s*(?:의|들|정신|기술)|메이커\\s*스페이스)|(?:artisanat|artisanal|工房|工芸)|(?:\\bworkshops?\\b|\\bcraft(?:s|ing|smanship)?\\b|werkstatt|werkstätten|handwerk|공방|공예|laboratorio artigian|artigianat|ateliergemeinschaft)","(?:participatory|design|consultation|student|stakeholder|community engagement) workshops?|workshops? (?:with|held|conducted)|crafting (?:a|the|an|new) |주민\\s*참여\\s*워크숍"],"B2":["(?:(?:paper|textile|steel|local|modular|industrial|goods|clothing) production|production (?:facility|facilities|line|hall|space|plant)|industrial plant|metal fabrication|textile mill|(?:fashion|textile|garment|wool) industr|gewerbehof|industrieproduktion|fertigungshalle|fabbric(?:a|he)\\b|produzione industriale|usine\\b|가공\\s*(?:시설|산업|공장)|방직소|산업\\s*생산|생산\\s*공정)|(?:usine|manufacture|工場|製造業)|(?:\\bmanufactur|\\bfactor(?:y|ies)\\b|industrial production|produktions(?:ort|halle|gebäude|stätte|anlage)|fabrik(?:en|gebäude|halle)?\\b|제조|공장|생산\\s*(?:시설|공간|단지|라인))","(?:former|abandoned|derelict|disused|defunct|old) (?:\\w+ )?factor(?:y|ies)|(?:폐|옛\\s*|유휴\\s*)공장|decommissioned industrial plant|공장\\s*(?:터|부지)|공장으로\\s*쓰이던"],"B3":["(?:local (?:business|industr|enterprise|producer|trade|livelihood|employment)|regional econom|(?:rural|agricultural|farming|community|informal|village|island.s) econom|economic (?:development|regeneration|revitali[sz]ation|empowerment)|economic, and cultural regeneration|market traders|small[- ]scale (?:business|industr)|co[- ]op\\b|kooperative\\b|lokale wirtschaft|regional(?:wirtschaft|e wertschöpfung)|coopérati|cooperativ[ae]|economia locale|économie locale|지역\\s*(?:상권|산업|상인|생산자|일자리)|골목\\s*상권|소상공인|마을\\s*기업|어업과\\s*관광)|(?:coopérative|協同組合)|(?:\\bco-?operatives?\\b|local econom|genossenschaft|협동조합|지역\\s*경제)","cooperative material reuse|cooperative (?:approach|process|design)"],"B4":["(?:photovoltaic|\\b(?:bipv|pv[ -](?:panel|module|cell))\\b|solar (?:panels?|power|farm|cells?)|wind (?:turbine|farm|power)|photovoltaik|solaranlage|windkraft|fotovoltaic|éolien|태양광\\s*(?:발전|패널|모듈|설비)|풍력\\s*발전|(?:generat\\w*|produc\\w*|harvest\\w*) (?:renewable |clean |its own |solar )?(?:power|electricity|energy)|hydroelectric|stromerzeugung|produzione di energia|centrale (?:électrique|elettrica)|발전\\s*(?:시설|설비)|전력\\s*공급)|(?:(?:energy|electricity|power) (?:production|generation)|energie(?:gewinnung|produktion|erzeugung)|(?:전력|에너지|전기)\\s*(?:를\\s*)?생산|발전소)",""],"B5":["(?:cultivated (?:land|for|fields)|arable land|farmland|food growing|growing (?:their |one.s )?own food|orchards?|vineyards?|allotment gardens?|crop(?:s| fields?)\\b|growing (?:plants|food|vegetables)|(?:vegetable|community|rooftop) gardens?|ackerfläch|ackerland|kleingarten|weinbau|gemüseanbau|terreni agricoli|orti urbani|potager|텃밭|과수원|논밭|농경지|식물\\s*공장|도시\\s*농업)|(?:terres agricoles|農地)|(?:\\bcultivation|greenhouses?\\b|aquaponic|hydroponic|urban gardens?|gewächshaus|anbau von gemüse|수경\\s*재배|온실|경작|농지|농장|재배)","ocean[- ]farmland|greenhouse (?:gas|effect|envelope)|온실\\s*가스|cultivation of (?:knowledge|skills|memory|culture)"],"B6":["(?:(?:public|local|community|indoor|outdoor|open[- ]air|covered|wholesale|flea|fish|floating|mobile|traditional|central) markets?\\b|market (?:square|stalls?|vendors?|traders?|building|district)|(?:food|street) (?:truck|vendor|pod)|mobile food unit|import and export|a market, (?:park|library|shops)|commercial street|supply chains?|distribution (?:hub|network|cent)|logistics (?:hub|cent|network|facilit)|e[- ]?commerce|marktplatz|wochenmarkt|marktstände|warenverkehr|mercato (?:rionale|urbano)|marché couvert|lieux du commerce|장터|시장\\s*(?:상인|광장|골목|점포)|상가[^.!?\\n]{0,20}(?:점포|상인)|물류\\s*(?:시설|센터|거점|창고)|유통\\s*(?:망|센터|시설|되)|판매\\s*(?:장|공간|시설))|(?:market hall|food market|farmers.? market|street market|marketplace|markthalle|mercato coperto|전통\\s*시장|재래\\s*시장|도매\\s*시장)",""],"D0":["(?:(?:low[- ]cost|subsidized|subsidised|municipal|rental|low[- ]income|non[- ]profit|council) (?:homes?|housing|flats?|apartments?|accommodation)|(?:housing|rental) (?:prices?|costs?)|rising rents|rent control|council estate|mietpreise|kostenmiete|günstig\\w{0,3} wohn|wohnkosten|case popolari|logement social|사회\\s*주택|임대료|저렴한\\s*(?:주거|주택)|공공\\s*주택|전세난|주택\\s*가격)|(?:logements? sociaux|logements? abordables?|公営住宅)|(?:affordab|social housing|public housing|sozialer wohnungsbau|bezahlbar|공공임대|임대주택|주거비|edilizia sociale|alloggi sociali|sozialwohn)","affordable (?:energy|materials?|transport|health|education)|energy (?:easily )?affordable"],"D1":["(?:\\bliv(?:ing|e) together|communal (?:housing|dwelling)|cooperative (?:housing|living|dwelling)|shared living|cluster (?:flat|apartment)|community living|cohabitation (?:of families|with)|wohngenossenschaft|genossenschaftlich\\w{0,3} wohn|zusammenwohnen|clusterwohnung|abitare (?:insieme|collettivo|condiviso)|habitat (?:participatif|collectif)|공동\\s*(?:주거|생활)|함께\\s*(?:사는|거주)|셰어\\s*하우스|공유\\s*주거|共同生活)|(?:habitat participatif|コレクティブハウス|共同居住)|(?:co[- ]?living|collective living|co[- ]?housing|gemeinschaftliches wohnen|공동생활|공유주거|코하우징|셰어하우스|wohngemeinschaft|wohnkollektiv|gemeinschaftswohn|collective housing|shared housing|communal living|housing co-?operative|공동\\s*거주|공유\\s*주택|공동체\\s*주택)",""],"D2":["(?:\\bflats\\b|tower blocks?|residential buildings?|multi[- ](?:unit|family) (?:building|residence|dwelling)|blocks? of (?:flats|housing)|wohn(?:bauten|bau\\b|bebauung|gebäude|häuser|riegel)|mehrfamilienhäuser|case a schiera|complesso residenziale|immeuble de logements|주거\\s*(?:동\\b|단지|타워)|주택\\s*단지|다세대|다층\\s*주택|集合住宅|住宅団地|団地)|(?:logements? collectifs?|immeuble d.habitation|appartement|集合住宅|団地)|(?:\\bapartments?\\b|housing (?:estates?|blocks?|complexes|complex|towers?)\\b|residential (?:tower|block|complex|high.rise)|multi[- ]?family (?:housing|homes?)|wohn(?:hochhaus|block|blöcke|siedlung|anlage|komplex)|mehrfamilienhaus|geschosswohnungsbau|아파트|공동\\s*주택|집합\\s*주[거택]|다세대\\s*주택|연립\\s*주택|appartament|edilizia residenziale|condominio)",""],"D3":["(?:living patterns|habitat (?:minimal|modulaire)|(?:living|family|domestic|modular|accommodation|habitable|habitation) units?|(?:adaptable|flexible|expandable|modular|incremental|prefabricated|alternative) (?:home|dwelling|housing|living)|(?:forms?|ways?|models?) of (?:living|inhabiting)|family (?:size|structure)|household (?:size|structure|type)|unit (?:layout|plan|type)|wohnung(?:sgröße|sgrössen|smix|sform|szuschnitt)|grundriss(?:typ|vari)|flexibilität im grundriss|modul[oi] abitativ|tipologi[ae] residenzial|세대\\s*(?:별|내부|당|수|배치|면적|분리)|(?:1인|2인|한부모|소형|독신)\\s*가구|주거\\s*(?:방식|유닛|모듈|평면)|주택\\s*(?:유형|모듈)|주호\\s*(?:배치|구성|유형|계획)|住戸|間取り)|(?:unités? d.habitation|住戸)|(?:(?:housing|dwelling|apartment|residential) (?:typolog|types?|units?|mix|models?)|types? of (?:housing|dwelling)|wohn(?:formen?|ungstyp|typolog|typen?|einheit|ungsgrundriss)|주거\\s*(?:유형|형태|모델|단위)|단위\\s*세대|세대\\s*(?:구성|유형|평면)|주호\\s*(?:유형|평면)|tipologie abitative|unità abitative)",""],"D4":["(?:student (?:home|village|living|hall|flat|hostel|quarter)|halls? of residence|studentenheim|studierendenheim|residenza universitaria|청년\\s*(?:임대|가구|셰어)|대학\\s*생활관|学生寮)|(?:logements? étudiants?|学生寮)|(?:student (?:apartments?|housing|accommodation|residenc|dormitor)|\\bdormitor|housing for (?:students|young people)|student(?:en|innen|isches)?wohn|studierendenwohn|기숙사|청년\\s*(?:주거|주택)|학생\\s*주거|studentato|alloggi per studenti)",""],"D5":["(?:(?:temporary|emergency|transitional|interim|short[- ](?:term|stay)|post.disaster|temporary worker) (?:homes?|dwellings?|living|stay|lodging|residen)|emergency shelters?|lack of housing|shortage of (?:homes|housing)|housing precarity|cannot (?:yet )?find accommodation|notunterkunft|notwohnung|wohnungs?krise|alloggi temporanei|emergenza abitativa|sans.abri|임시\\s*(?:거주|숙소|거처|점유|대피소)|주거\\s*(?:취약|불안정)|가설\\s*주택|仮設住宅)|(?:(?:temporary|emergency|transitional|refugee|precarious) (?:housing|shelter|accommodation)|homeless|housing (?:crisis|shortage|insecurity)|wohnungs(?:not|mangel|los)|obdachlos|zwischennutzung als wohn|임시\\s*(?:주거|주택)|노숙|주거\\s*(?:빈곤|불안|위기)|주택\\s*(?:난|부족))",""],"D6":["(?:aging in place|ageing in place|assisted living|retirement (?:home|village)|senior (?:residence|apartments)|multi[- ]generational famil|intergenerational (?:housing|cohabitation)|alterswohn|wohnen im alter|residenz[ae] per anziani|세대\\s*(?:공존|혼합|융합)|고령자\\s*(?:복지|거주)|실버타운|노인\\s*아파트|高齢者住宅)|(?:intergénérationnel|多世代居住)|(?:(?:intergenerational|multi.generational|senior|elderly) (?:living|homes?|housing)|housing for (?:the )?(?:elderly|older)|mehrgenerationen|seniorenwohn|노인\\s*(?:주거|주택)|고령자\\s*(?:주거|주택)|세대\\s*통합|alloggi per anziani)",""],"D8":["(?:(?:family|semi.detached|suburban|terrace) (?:houses?|homes?)\\b|\\b(?:townhouses?|bungalows?|rowhouses?)\\b|doppelhaus|kleinwohnhaus|casa unifamiliare|maison individuelle|다가구\\s*주택|저층\\s*주택|전원\\s*주택|戸建)|(?:maison individuelle|戸建住宅)|(?:\\bsingle[- ]family (?:house|home|housing)|\\b(?:terraced|detached|row|courtyard) houses?|low[- ]rise housing|reihenh(?:aus|äuser)|einfamilienh(?:aus|äuser)|단독\\s*주택|저층\\s*주거|타운하우스)",""],"D9":["(?:on.site living|live, learn, and work|live (?:and|where they) work|work and live|working and living|mixed[- ]use (?:development|building) with housing|wohnen (?:mit|und) gewerbe|wohnen und arbeiten|casa.bottega|abitare e lavorare|상가\\s*주택|직주|점포\\s*주택|職住|(?:\\b(?:housing|residential|dwellings?|apartments?|living spaces?)\\b|주거(?!지역))[^.!?。！？\\n;]{0,36}?(?:workspaces?|workshops?|commercial|retail|offices?|production|studios?|일자리|작업실|상업|업무|공방|일터)|(?:workspaces?|workshops?|commercial|retail|offices?|production|studios?|일자리|작업실|상업|업무|공방|일터)[^.!?。！？\\n;]{0,36}?(?:\\b(?:housing|residential|dwellings?|apartments?|living spaces?)\\b|주거(?!지역)))|(?:live[- /]work|living and working|housing and work(?:ing|spaces)|mixed[- ]use (?:housing|residential)|wohnen und arbeiten|wohn[- ]+und (?:geschäft|gewerbe|arbeit)|직주\\s*(?:근접|혼합|일체)|주상\\s*복합|복합\\s*주거)",""],"D10":["(?:housing (?:district|area|quarter|development|neighbou?rhood)|residential (?:context|environment|street|community|settlement)|\\bsuburbs\\b|suburban (?:landscape|context|development)|council estate|wohnumfeld|wohnsiedlung|siedlungsstruktur|quartier d.habitation|quartier résidentiel|quartier[ei] residenzial|주거\\s*(?:지역|단지|구역)|주택\\s*밀집|住宅地|住環境)|(?:residential (?:area|district|neighbou?rhood|quarter|zone)|housing estate|wohngebiet|wohnquartier|quartiere residenziale|주거지|주거\\s*환경|주택가)",""],"D11":["(?:needs? (?:new|more) residential|housing (?:needs?|provision|market|development|construction|production|capacity)|(?:additional|more|new|dense|compact) housing|demand for housing|(?:residential|housing) (?:intensification|densification)|nachverdichtung|wohnraum (?:schaffen|für)|wohndichte|densità abitativa|주거\\s*(?:공급|수요|고밀)|고밀\\s*(?:주거|개발)|주택\\s*(?:보급|확충)|세대\\s*수|住宅不足)|(?:(?:high|low|medium)[ -]density (?:housing|residential)|housing (?:supply|demand|density|stock)|residential density|wohnraumbedarf|wohnungsbau|wohnungsbestand|주택\\s*(?:공급|부족|수요)|주거\\s*밀도)",""],"C0":["(?:older (?:adults?|people|residents|persons|generations)|senior (?:citizens?|residents?|community|immigrants?)|alzheimer|ältere menschen|alternde gesellschaft|invecchiamento|personnes âgées|어르신|노년|노화|高齢|認知症)|(?:personnes âgées|vieillissement|高齢|認知症)|(?:elderly|ageing|aging population|dementia|senioren|demenz|노인|고령|치매|anziani|altersheim|고령화)",""],"C1":["(?:psychological (?:support|trauma|care|therapy)|post.traumatic|traumati[sz]ed|mental (?:disorder|distress)|addiction (?:treatment|recovery)|psychische gesundheit|salute mentale|우울증|트라우마|정신과|심리\\s*상담|정신보건)|(?:santé mentale|精神医療)|(?:mental (?:health|illness)|psychotherap|psychiatr|정신\\s*(?:건강|질환)|심리\\s*치료)",""],"C2":["(?:patients?\\b|(?:health|medical|birthing|maternity|treatment|rehabilitation) (?:clinic|cent(?:re|er)|facilit|services?|care|units?)|midwi(?:fe|ves)|spital\\b|arztpraxis|versorgung von patienten|ambulatorio|hôpital|환자|보건\\s*(?:시설|의료)|분만|산후조리|病院|医療)|(?:hôpital|hospitalier|病院|医療施設)|(?:\\bhospitals?\\b|\\bclinic(?:s|al)?\\b|\\bhealth[- ]?care\\b|medical (?:cent|facilit|care)|health cent|krankenhaus|klinik|gesundheitszentrum|병원|의료|진료|보건소|ospedale|sanitari|clinica)",""],"C3":["(?:(?:elderly|residential|long.term|dementia|aged|nursing) care|\\bcare (?:facilit|farm)|assisted living|altenheim|pflegezentrum|casa di riposo|임종|장기\\s*요양|간호\\s*시설|노인\\s*시설|介護)|(?:hospice|palliative|end.of.life care|approaching the end of life|nursing home|care home|pflegeheim|pflegeeinrichtung|hospiz|호스피스|요양|완화\\s*의료)",""],"C4":["(?:(?:아동|아이)[^.!?\\n]{0,20}돌[보봄볼]|돌봄[^.!?\\n]{0,20}아동|kindergarten|pre[- ]?school|early childhood|crèche|orphan(?:age|s\\b)|daycare|kinderkrippe|\\bkita\\b|asilo nido|유치원|유아\\s*(?:교육|시설)|육아|아동\\s*(?:센터|복지)|保育|幼稚園)|(?:crèche|保育所|保育園)|(?:\\bchild[- ]?care|day[- ]?care cent|nursery school|kindertagesstätte|kinderbetreuung|어린이집|보육|아동\\s*돌봄)",""],"C5":["(?:\\btherapy\\b|rehabilitation (?:facility|program|of patients|for children)|physiotherapy|rehabilitationszentrum|riabilitazione|힐링|치료\\s*(?:센터|공간|시설)|심신\\s*회복|療養)|(?:thérapeutique|リハビリ)|(?:\\bhealing\\b|therapeutic|rehabilitation (?:centre|center|clinic|hospital)|therapie|치유|재활(?!용|성))","healing (?:the )?(?:urban|landscape|city|soil|forest)|(?:도시|생태계|숲|자연)의?\\s*치유"],"C6":["(?:informal caregiver|cared for by (?:relatives|family)|caregivers for|social (?:welfare|services|support)|community (?:support|wellbeing)|mutual (?:aid|support)|care (?:program|system|services?|cent(?:re|er))|support (?:networks?|services?)|sozialzentrum|assistenza sociale|복지\\s*(?:시설|서비스|센터)|통합\\s*돌봄|돌봄\\s*(?:시설|공간|센터|서비스)|지역사회\\s*보호|福祉)|(?:福祉施設)|(?:collective care|community (?:health|care)|mutual care|social care|care (?:networks?|infrastructure)|복지관|사회\\s*복지|지역\\s*돌봄|공동\\s*돌봄)",""],"C7":["(?:pressure and stress|loneliness|social isolation|emotional (?:health|well.being|support)|psychological (?:stress|comfort|support)|stress reduction|mental wellness|seelische gesundheit|benessere psicologico|스트레스|심리적\\s*(?:회복|안녕)|외로움|사회적\\s*고립|고독사)|(?:mental well[- ]?being|psychological well[- ]?being|psychosocial support|stress relief|burnout|정신적\\s*건강|심리적\\s*안정|번아웃)",""],"C8":["(?:\\b(?:gyms?|gymnasium|skatepark|swimming pools?)\\b|sports? (?:area|complex|facilit|hall|equipment|cent(?:re|er)|park|fields?)|fitness (?:centre|center|facilit)|exercise (?:room|space)|hallenbad|freibad|sport(?:halle|platz|zentrum)|piscina|palestra|체육|수영장|운동\\s*(?:시설|공간|장소)|생활\\s*스포츠|건강한\\s*생활|体育館)|(?:physical (?:health|well.being|activity)|active living|public health|health promotion|healthy living|körperliche gesundheit|공중\\s*보건|신체\\s*활동|건강\\s*증진)",""],"A0":["(?:public hubs?|programmes publics|\\bplazas?\\b|(?:city|town|market|village|urban|central) squares?|public (?:courtyard|gathering|domain|ground|open|outdoor|green|waterfront|terrace|promenade|route|areas?|streets?|places?)|(?:urban|city|neighbou?rhood|municipal|community) parks?|park (?:is |will be )?(?:created|developed|designed)|öffentlich\\w{0,3} (?:räume|freiräume|plätze|bereich|park|platz)|dorfplatz|stadtplatz|platzsituation|parco (?:pubblico|urbano)|espaces? publics?|place publique|공공\\s*(?:영역|마당|공지|보행|동선)|열린\\s*(?:공간|마당)|도시\\s*공원|근린공원|수변\\s*공간|친수\\s*공간|공원(?:화|을|과|으로|이 |에 )|公共空間|広場|公園)|(?:espaces? publics?|place publique|公共空間|広場)|(?:public (?:spaces?|realm|square|plaza|park|garden|life)|civic (?:space|square|plaza)|öffentliche\\w* (?:raum|platz|freiraum)|spazi[oi] pubblic|piazz[ae]\\b|espace public|공공\\s*공간|광장)",""],"A1":["(?:civic infrastructure|public (?:hubs?|facilit|baths?)|공공\\s*시설|pavillons communautaires|(?:common|collective|communal|shared|community|joint|sharing) (?:rooms?|areas?|gardens?|courts?|facilit|amenit|terraces?|courtyards?|workshops?|spaces? for (?:the community|residents)|infrastructure for residents|services for|baths?|kitchens?|laundr|living spaces?|dining|halls?)|(?:common|collective|community|social|gathering|meeting) spaces?|(?:gathering|meeting) (?:point|place)|(?:civic|social|community|sports) cent(?:re|er)|gemeinschafts(?:haus|zentrum|garten|bereich)|begegnungs(?:ort|zentrum|raum)|quartiertreff|spazi[oi] (?:collettiv|condivis)|centro civico|(?:espaces?|locaux) (?:communs?|partagés?|collectifs?)|(?:주민|공동체?|공유|공용|커뮤니티)\\s*(?:시설|회관|센터|마당|부엌|주방|이용|사용|공간|거점|정원|텃밭|라운지)|(?:교류|모임|만남)의?\\s*(?:공간|장소)|共用空間|交流施設|市民会館|共同空間)|(?:espaces? (?:partagés|communs)|共有空間|共用空間)|(?:shared (?:space|kitchen|garden|facilit|courtyard)|communal (?:space|area|kitchen|garden)|community (?:cent|hub|hall)|gemeinschafts(?:raum|räume|fläche|küche)|gemeinschaftlich|spazi comuni|공유\\s*공간|공용\\s*(?:시설|공간)|커뮤니티\\s*(?:공간|시설|센터))",""],"A2":["(?:(?:accessib(?:le|ility)|open|available|welcoming) (?:up )?(?:for|to) (?:the )?(?:public|all|every|any|wider|community|city|citizen|people|local|neighbou?rhood|resident)|equitable (?:access|housing)|access rights|right to (?:the city|housing|access)|social (?:inclusion|exclusion)|marginali[sz]ed|wheelchair|disabled (?:people|persons|users)|diverse bodies|universal access|(?:queer|age|child)[- ]friendly|niederschwellig|hindernisfrei|inklusi(?:on|v)|offen für alle|apert[oa] (?:al pubblico|a tutti)|inclusione|accessib\\w{0,4} à tous|접근권|이용권|누구나|사회적\\s*약자|모두에게|베리어\\s*프리|차별\\s*없|バリアフリー)|(?:accessibilité universelle|バリアフリー)|(?:\\binclusiv|universal design|disabilit|barrier.free|access for all|publicly accessible|public access|barrierefrei|zugänglich|zugang für alle|accessibilità|무장애|장애인|포용|접근성|시민.{0,10}개방)",""],"A3":["(?:(?:collective|community|public|citizen|local|resident|collaborative|shared)[ -](?:action|ownership|management|governance|involvement|decision|participation|engagement|organi[sz](?:ing|ation)|driven|stewardship|initiative|run\\b|activism|control)|self[- ](?:organis|organiz|govern|build|management)|participation (?:of|in (?:the )?(?:planning|decision|design))|participatif|coopérative d.habitation|co[- ](?:creation|production|design)|cooperativ[e] model|(?:community|land) trust|\\bactivism\\b|grassroots|social movement|people.s parliament|selbstverwalt|selbstorganis|mitwirkungs|beteiligung der|gemeingut|beni comuni|autogestion|gestion collective|(?:시민|주민|사용자|이용자|지역민)(?:들)?(?:과|이|의|가|에 의한)?\\s*(?:직접|참여|주도|운영|관리|협력|자치|함께)|공동\\s*(?:운영|소유|결정|설계)|주민협의|市民が主体|住民参加|まちづくりへ参)|(?:participation citoyenne|住民参加)|(?:\\bcommons\\b|participatory|co.design\\b|community.led|self.managed|bottom.up|co.management|mitbestimmung|partizipati|bürgerbeteiligung|partecipazion|주민\\s*(?:참여|주도|자치)|공동\\s*관리|공유지|커먼즈)",""],"A4":["(?:(?:publicly|privately|collectively) owned|(?:property|land|public|private|community|collective) (?:rights|ownership|speculation|grabs?|restitution|expropriation)|\\bdispossession|(?:land|housing|property|estate) market|(?:land|property) (?:values?|prices?)|value of the land|right to remain|expropriat|enteignung|bodenspekulation|grundeigentum|proprietà (?:privata|pubblica|fondiaria)|esproprio|퇴거|토지\\s*(?:사유|공유|점유|수용|신탁)|지가\\s*상승|내몰림|둥지\\s*내몰)|(?:land (?:ownership|tenure|trust)|gentrification|eviction|real estate speculation|verdrängung|gentrifizierung|젠트리피케이션|토지\\s*소유|부동산\\s*투기|강제\\s*퇴거)",""],"A5":["(?:(?:internally|forcibly) displaced|(?:refuge|migrant|asylum) (?:camp|shelter|reception)|forced (?:relocation|resettlement)|mass displacement|ethnic cleansing|vertreibung|asylzentrum|fluchtmigration|profughi|sfollati|réfugié|이재민|피난민|강제\\s*(?:이동|철거|수용))|(?:réfugiés|難民)|(?:\\brefugee|\\basylum seeker|\\bforced (?:migration|displacement)|\\bdisplaced (?:people|persons|communities|families|population)|geflüchtet|flüchtling|asylsuch|rifugiat|난민|실향민|강제\\s*이주)",""],"A6":["(?:\\btransgender|\\bnon[- ]binary|\\bgender[- ](?:neutral|based|specific|divers|sensitive)|women(?:.s)? (?:movement|rights|safety|shelter|centre|center|empowerment|spaces?)|spaces? for women|domestic violence|frauenhaus|geschlechter|femminis|violenza di genere|성\\s*중립|성평등|여성\\s*(?:안전|운동|전용|쉼터)|트랜스젠더)|(?:\\bqueer|\\bfeminis|\\bgender(?:ed| inequality| equity| equality| roles| violence| identity| inclusi)|\\blgbt|젠더|퀴어|성소수자|페미니즘)",""],"I0":["(?:\\b(?:walkable|promenade|boardwalk|sidewalk|footpaths?|hiking|cyclists?|bikeways?)\\b|(?:bike|walking|car.free|hiking|urban|public|riverside|coastal|forest|park|mountain) (?:path|trail|route|lane|network|street|link|circuit)|minute walk|on foot|path (?:intersects|leads|connects|links|runs|through|along|across)|continuous pathway|pathway connectors?|pathway connects|wanderweg|fussverkehr|fußverkehr|veloweg|veloverkehr|weg(?:e)?netz|durchwegung|spaziergang|passeggiata|sentier[oi]|percors[oi] (?:ciclo|pedon)|piéton|cyclable|cheminement|산책|둘레길|등산로|도보|골목길|가로를\\s*따라|걷는|걸어서|걷다|통행로|동선(?:을|의)?\\s*(?:분리|연결)|歩行|遊歩道|歩道|自転車)|(?:piéton|cyclable|歩行者|自転車)|(?:pedestrian|cycle (?:route|path|lane)|cycling|bicycle|walkability|footpath|walkway|fußgänger|fussgänger|fußweg|fussweg|radweg|fahrrad|pedonal|ciclabile|보행|자전거|걷기)",""],"I1":["(?:\\brail (?:corridor|yard|network|bridge|transport)|\\btrains?\\b(?! (?:people|staff|students|teachers|workers))|train tracks?|station (?:platform|building|forecourt)|bahnhöfe|eisenbahn|bahnlinie|s-bahn|gleisfeld|\\bbinari\\b|gare (?:de |ferroviaire)|voies? ferrées?|chemin de fer|기차|폐선|선로|전철역|지하철|철교|(?:역사|역)의?\\s*(?:승강장|플랫폼|철로)|[가-힣]{2,6}역\\s*(?:일대|인근|상부|하부|주변|광장)|駅前|鉄道|線路)|(?:ferroviaire|gare de |鉄道|駅前)|(?:railway|railroad|train station|rail (?:line|track|station|infrastructure)|bahn(?:hof|gleis|trasse)|ferroviar|stazione|철도|기차역|역세권|철길|철로)","기차역사적|선로봇|train (?:staff|workers|people|students)"],"I2":["(?:(?:rail|urban|public|mass) transit|transit (?:station|hub|line|stop|centre|center)|commuter (?:train|rail)|(?:tram|subway|metro|bus|ferry) (?:line|network|route|station|terminal|stop)|transport(?:ation)? (?:network|interchange|hub|node)|mobility hub|verkehrsknoten|haltestelle|bahnhofsvorplatz|metropolitana|interscambio|transport[s]? (?:public|en commun)|services de mobilité|교통\\s*(?:망|거점|허브)|정류장|전철|트램|公共交通|乗換)|(?:transports? publics?|公共交通)|(?:transport hub|public transport|transit.oriented|metro station|bus (?:station|terminal|stop)|multimodal|intermodal|öffentliche\\w* (?:verkehr|nahverkehr)|öpnv|trasporto pubblico|환승|대중교통|버스\\s*(?:터미널|정류장)|지하철)",""],"I3":["(?:urban (?:divide|discontinuity|fragmentation|seam|rupture)|(?:divided|disconnected|separated|fragmented) (?:areas?|islands?|parts|neighbou?rhoods?|districts?|sites?)|(?:bridge|close|overcome) (?:the )?(?:divide|separation|barrier)|(?:verbinde|verknüpf|anbind|überwind)\\w{0,4} (?:die |der |das |den )?(?:stadt|quartier|beide|trennung|barriere)|riconnession|ricollega|reli(?:er|e) les deux|relié à un nouveau quai|끊어진|가로막|분리된\\s*(?:도시|지역|공간)|연계성|연속성\\s*회복|つなぐ|繋ぐ|(?:\\b(?:connects?|linking|link[s]?|connecting|uniting|weaving|stitching)\\b)[^.!?。！？\\n;]{0,36}?(?:\\b(?:district|city|park|neighbou?rhood|river|waterfront|station|two parts|street|harbou?r|port|campus|banks|site|urban fabric)\\b)|(?:\\b(?:district|city|park|neighbou?rhood|river|waterfront|station|two parts|street|harbou?r|port|campus|banks|site|urban fabric)\\b)[^.!?。！？\\n;]{0,36}?(?:\\b(?:connects?|linking|link[s]?|connecting|uniting|weaving|stitching)\\b)|(?:도심|마을|도로|가로|공원|바다|도시|지역|선로|역사와|부지)[^.!?。！？\\n;]{0,18}?(?:연결|잇는|이어주|잇고|연계)|(?:연결|잇는|이어주|잇고|연계)[^.!?。！？\\n;]{0,18}?(?:도심|마을|도로|가로|공원|바다|도시|지역|선로|역사와|부지))|(?:reconnexion|分断の解消)|(?:reconnect|stitch\\w*.{0,24}(?:urban|city|fabric|together)|urban barrier|physical barrier|fragmented (?:city|urban|fabric)|wiederverbind|barrierewirkung|ricucitur|단절|재연결|분절된)",""],"I4":["(?:urban (?:design|planning|structure|layout|grid|pattern|block|development|strategy|configuration|network|regeneration|landscape plan)|city (?:planning|plan\\b|grid|blocks?|structure)|street (?:network|grid|layout|pattern)|(?:village|district|neighbou?rhood) (?:plan|structure|development)|stadt(?:struktur|planung|grundriss|entwicklung|raum)|dorfstruktur|quartiersentwicklung|strassennetz|pianificazione urbana|struttura urbana|trame urbaine|plan directeur|projet urbain|schéma urbain|aménagement du territoire|urbanisme|tissu urbain|도시\\s*(?:계획|설계|가로|맥락|구획|재생|패턴)|가로망|도시블록|지구단위|필지\\s*구조|都市計画|街区|都市構造)|(?:tissu urbain|plan directeur|都市組織|都市構造)|(?:urban (?:fabric|morphology|grain)|master\\s*plan|städtebaul|stadtgefüge|tessuto urbano|piano urbanistico|도시\\s*(?:조직|구조)|마스터\\s*플랜)",""],"I5":["(?:(?:railway|covered|suspension|floating|wooden|timber|concrete|cycle|movable|elevated|river|landscape|steel|highway|canal) bridges?|\\bbridge (?:over|across|spans|crosses|connects|reaches)|grade[- ]separat|elevated (?:road|rail|track|walkway|highway)|überführung|passerelle|sottopassaggio|cavalcavia|ponte (?:sul|pedonale)|passage souterrain|고가\\s*(?:철|보행|선로|교)|지하\\s*(?:통로|상가|횡단)|구름다리|다리를\\s*(?:건너|놓|설치)|歩道橋|橋梁)|(?:passerelle|歩道橋)|(?:footbridge|(?:pedestrian|rail|road|new|existing) bridge|underpass|overpass|viaduct|viadukt|unterführung|brücke|passerella|육교|고가도로|보행교|교량|지하보도)",""]};
const roleLabels=['문제의식','건축적 조작','공간 구성','프로그램'];
const roleGroups=[
 'H1 H2 H3 H4 H7 H8 F4 F6 K0 K1 K2 K4 K5 K6 K7 K8 L0 L1 L2 L4 L6 J2 J4 J5 J6 B3 D0 D5 D10 D11 C0 C1 C7 A2 A3 A4 A5 A6',
 'G0 G1 G2 G3 G4 G5 G6 G7 G8 F1 F2 F3 F5 N0 N1 N3 N4 T1 T2 T4 M0 M1 M2 M3 M4 M5 K3 L3 J0 J1 B4 I3',
 'H0 N2 T0 T3 T5 T6 L5 J3 B5 D1 D2 D3 D6 D8 D9 A0 A1 I0 I1 I2 I4 I5',
 'H5 H6 E0 E1 E2 E3 E4 E5 F0 B0 B1 B2 B6 D4 C2 C3 C4 C5 C6 C8'
];
const roleOf=Object.fromEntries(roleGroups.flatMap((codes,i)=>codes.split(' ').map(k=>[k,i])));
const ruleIndex=Object.entries(discourseRules).map(([code,[expr,suppress]])=>[code,new RegExp(expr,'gi'),suppress?new RegExp(suppress,'i'):null]);
const projectAct=/\b(?:propos|creat|introduc|replac|adapti|transfor|reimagin|repurpos|interven|redesign|construct|insert|provid|retain|preserv|connect|integrat|operat|extend|rethin|conver[ts]|reuse|enabl|reclaim|program|entwurf|umwandl|umbau|projekt|progett|trasform|riuso|propos|réhabilit)|계획|제안|구성|배치|구현|설계|전환|연결|확장|활용|조성|도입|보존|재생|개조|증축|提案|計画|改修|設計/i;
const weakContext=/\b(?:previously|in the past|traditionally|once (?:was|a|the)|originally|background|in recent years|in the context of|one of the most|ehemalig|ursprünglich|damals|früher|storicamente|autrefois)|과거|한때|역사적으로|기존에는|본래|예전|かつて/i;
const lowSpecificity=/^(?:master\s?plan|urban fabric|ecolog\w*|cultur\w*|schools?|workshops?|house|housing|industry|industria\w*|factories|factory|learning|energy|care|health|access|material\w*|wood|steel|brick|community|shared|digital|production|typology|공장|생산|재료|주거|도시조직|기억|건강|교육|학교|도시|공동체|자연|역사|문화|지속가능|공공|工場|文化|学校)$/i;
function classifyText(text){
 const body=text.normalize('NFKC').replace(/[–‑]/g,'-').replace(/\s+/g,' ').trim();
 const hits={},scores={},cache=new Map();
 if(!body)return {hits,scores};
 const context=pos=>{
  if(cache.has(pos))return cache.get(pos);
  const left=body.slice(Math.max(0,pos-87),pos).split(/[。.!?]/).pop();
  const right=body.slice(pos,pos+100).split(/[。.!?]/)[0];
  const s=left+right;
  const value=[s,projectAct.test(s),weakContext.test(s)];
  cache.set(pos,value);return value
 };
 for(const [code,pat,veto] of ruleIndex){
  const terms=new Map();let best=0,freq=0;
  for(const m of body.matchAll(pat)){
   const word=m[0].trim();
   if(!word||word.length>85)continue;
   const prefix=body.slice(Math.max(0,m.index-12),m.index);
   if(code[0]==='I'&&/^cycl/i.test(word)&&/(?:re|up|down)[- ]?$/i.test(prefix))continue;
   if(code[0]==='I'&&/^mobility/i.test(word)&&/(?:social|upward) $/i.test(prefix))continue;
   if(/^(?:stone|timber|brick|steel|factory|mill|port|care|wood|farm|AI|craft|housing|market|sound|school|arts?|data|river|waste|water)$/i.test(word)&&/[a-z]$/i.test(prefix))continue;
   if(code[0]==='N'&&/^sequence of events/i.test(body.slice(m.index)))continue;
   if((code[0]==='J'||code[0]==='G')&&/stepping ?stone/i.test(word))continue;
   const [near,active,background]=context(m.index);
   if(veto&&veto.test(near))continue;
   if(/^ai$/i.test(word)&&word!=='AI')continue;
   if(code==='C2'&&/^hospitality/i.test(body.slice(m.index)))continue;
   if(code[0]==='E'&&/machine learning|deep learning|school of architecture|faculty of architecture|기계학습|인공지능 학습/i.test(near)&&/learn|school|educat|학습/i.test(word))continue;
   if(code[0]==='G'&&/reuse of (?:rain)?water|water re[- ]?use|wastewater reuse|빗물 재사용/i.test(near)&&/^re[- ]?use|재사용/i.test(word))continue;
   if(code[0]==='B'&&/production of (?:space|knowledge|images?)|crafting (?:a|the)|공간의 생산|공간 생산|재생산/i.test(near)&&/craft|produc|생산/i.test(word))continue;
   if(code[0]==='D'&&/^(?:wohn|abita)/i.test(word)&&/^(?:wohner|wohnheit|wohnlich|wohnte|abitat naturale)/i.test(body.slice(m.index)))continue;
   const weak=lowSpecificity.test(word);
   const weight=1+(active?.5:0)+(word.length>=13?.2:0)-(weak?.32:0)-(background&&!active?.44:0);
   best=Math.max(best,weight);freq++;
   terms.set(word,Math.max(terms.get(word)||0,weight));
   if(freq>=12)break
  }
  if(!freq)continue;
  const score=best+Math.min(.45,(freq-1)*.24);
  if(score<.64)continue;
  hits[code]=[...terms.keys()].sort((a,b)=>terms.get(b)-terms.get(a)||b.length-a.length).slice(0,3);
  scores[code]=score
 }
// Bridge a specific intervention and the object it acts on, even when named in adjacent sentences.
 const links=[
  ['G6',['G0','G4','G5'],/buildings?|warehouses?|factories|factory|structures?|block|hall|offices?|housing|school|hangar|gebäude|bauwerk|fabrik|edifici|fabbric|bâtiment|창고|건물|건축물|공장|교사동|폐교|建物|工場/i],
  ['G0',['G6','G5'],/new (?:life|function|use|purpose|program)|re-?program|repurpos|adaptive re-?use|convert|conversion|neue.{0,6}nutzung|umnutz|riuso adattivo|cambio di destinazione|reconversion|용도|쓰임|새로운 기능|탈바꿈|転用/i],
  ['H4',['G6','G4','H0'],/historic (?:fabric|traces?|layers?)|palimpsest|retained traces|layers? of (?:time|history)|zeitschicht|stratificaz|흔적|시간의 층|역사의 켜|痕跡/i],
  ['T3',['D2','D3','D6','D9'],/unit (?:plan|type|layout)|mixed typ|dwelling type|housing (?:types?|models?)|floor plans?|wohnungstyp|wohnform|alloggi|평면|가구 구성|주거 모델|주택 유형|住戸/i],
  ['T4',['G0','D9','T3','T5'],/reinvent|hybrid|re-?think|re-?interpret|mixed[- ]use|typological|neu gedacht|ibrid|ripensa|재해석|복합화|변용|혼합|複合/i],
  ['A1',['D1','D2','D6','C6','E4'],/(?:collective|shared|communal|common) (?:living|amenities|kitchen|spaces?|terraces?|gardens?|dining|rooms?)|gemeinschafts|spazi comuni|공용|공동 부엌|공유 공간|共用/i],
  ['J5',['G8','J6'],/bricks?|timber|beam|concrete|masonry|stone|steel|ziegel|beton|legno|calcestruzzo|벽돌|강재|목재|콘크리트/i],
  ['I3',['I0','I5'],/(?:two|both) (?:sides|banks)|linking|severed|disconnected|re-?connect|stitch|überwind|ricuc|단절|분리된|잇는|연결하|両岸/i]
 ];
 for(const [code,from,re] of links){
  if(hits[code])continue;
  const anchor=from.find(c=>hits[c]);if(!anchor)continue;
  for(const term of hits[anchor]){
   const pos=body.indexOf(term);
   const match=re.exec(body.slice(Math.max(0,pos-175),pos+term.length+175));
   if(!match)continue;
   hits[code]=[...new Set([term,match[0]])];scores[code]=1;break
  }
 }
 // A supported subtopic always carries its parent, with the original matching phrase.
 for(const [code,words] of Object.entries(hits)){
  if(code.length===1)continue;
  const k=code[0];
  if(!hits[k]||scores[code]>scores[k])hits[k]=[...new Set([...words,...(hits[k]||[])])].slice(0,3);
  scores[k]=Math.max(scores[k]||0,scores[code])
 }
 return {hits,scores}
}
function localEvidence(text){return classifyText(text).hits}

let personalDraft;
function designPoint(draft){
 const codes=K.filter(k=>draft.chosen.has(k)).join('');
 const subtags=Object.fromEntries([...draft.chosen].filter(t=>D.branches[t]).map(t=>[t,draft.words[t]||[]]));
 let x=0,y=0;
 for(const k of codes){
  const a=K.indexOf(k)*twopi/K.length;
  x+=Math.sin(a)/codes.length;y-=Math.cos(a)/codes.length
 }
 const norm=Math.hypot(x,y)**.35+1e-10;
 return {localDesign:true,title:draft.title.trim()||'내 설계',author:'내 설계 담론 찾기',codes,subtags,mx:x/norm,my:y/norm}
}
function restoreDesign(){
 if(!personalDraft){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(localKey))}catch{}
  const ok=typeof saved?.text==='string'&&typeof saved.title==='string'&&Array.isArray(saved.tags);
  personalDraft={title:ok?saved.title.slice(0,90):'',text:ok?saved.text.slice(0,5000):'',saved:ok,lens:'all'};
  if(ok){
   personalDraft.words=localEvidence(personalDraft.text);
   personalDraft.chosen=new Set(saved.tags.filter(t=>typeof t==='string'&&(K.includes(t)||Object.hasOwn(D.branches,t))))
   syncDesign(personalDraft)
  }
 }
}
function personalPage(){
 restoreDesign();
 const draft=personalDraft;
 html('other','<div class="personal"><h1>내 설계 담론 찾기</h1><div class="designGrid"><section class="designForm">'+
 '<p>설계 설명에서 담론을 찾고, 같은 관심사를 가진 작품과 지도 위에서 연결해 보세요.</p>'+
 '<label for="designTitle">작품명 <small>선택</small></label><input id="designTitle" maxlength="90" autocomplete="off" spellcheck="false" placeholder="내 설계">'+
 '<label for="designText">설계 설명</label><textarea id="designText" maxlength="5000" rows="8" spellcheck="false" autocomplete="off" placeholder="어떤 장소에서 무엇을 바꾸고 싶은가요? 건물의 용도, 재료, 동선과 주변의 관계를 구체적으로 적어 보세요."></textarea>'+
 '<div class="designButtons"><button class="primary" id="analyzeDesign">담론 찾기</button><button id="saveDesign">이 기기에 저장</button><button id="clearDesign">지우기</button></div>'+
 '<p role="status" id="designNotice"></p><small>입력한 글은 서버로 보내지 않습니다. 저장하면 이 브라우저에 설계 한 편이 남습니다. 다시 저장하면 이전 설계를 덮어씁니다. 공용 기기에서는 사용 후 지워 주세요.</small>'+
 '</section><section id="designResult" aria-label="설계 분석 결과"></section></div></div>');
 const title=id('designTitle'),body=id('designText'),notice=id('designNotice');
 title.value=draft.title;body.value=draft.text;
 if(draft.saved)notice.textContent='이 브라우저에 저장된 설계가 있습니다.';
 title.oninput=()=>{draft.title=title.value;if(mine3)mine3.title=draft.title.trim()||'내 설계';notice.textContent=''};
 body.oninput=()=>{syncDesign(null);draft.text=body.value;draft.words=null;notice.textContent='';render()};
 function render(){
  const ready=!!draft.words;
  id('saveDesign').disabled=!ready;
  if(!ready){
   html('designResult','<h2>담론 지도에 내 설계를 놓는 법</h2><p>공개 작품에 적용한 15개 대범주와 '+Object.keys(D.branches).length+'개 세부 항목의 어휘를 찾습니다. 입력한 글은 이 기기에서 문맥 규칙으로만 분석합니다. 공개 작품의 의미 모델은 적용하지 않습니다.</p><p>대범주가 지도 위의 위치를 정합니다. 건축적 근접성은 세부 항목을 비교하며, 드물게 등장하는 공통 항목일수록 비중이 커집니다.</p><p>개인 설계는 공개 지도와 통계에 포함되지 않습니다.</p>');return
  }
  html('designResult','<h2>내 설계의 담론</h2><p>입력한 글은 이 기기에서 문맥 규칙으로만 분석합니다. 대범주로 지도 위치를 정하고, 선택한 비교 기준으로 가까운 작품을 찾습니다. 잘못 잡힌 항목은 눌러서 빼세요.</p><div id="designActions"></div><div id="chosenTags"></div>'+
   '<details class="designEdit"><summary>전체 분류에서 수정</summary>'+join(K,k=>'<details><summary>'+sw(k)+esc(T[k][0])+'</summary>'+join([k,...branchCodes(k)],t=>'<label><input type="checkbox" value="'+t+'" '+(draft.chosen.has(t)?'checked':'')+'>'+esc(peerName(t))+(t===k?' · 대범주':'')+'</label>')+'</details>')+'</details><div id="designMatches"></div>');
  $('.designEdit').onchange=e=>{const {checked,value}=e.target;checked?draft.chosen.add(value):draft.chosen.delete(value);notice.textContent='';refresh()};
  refresh()
 }
 function refresh(){
  syncDesign(draft);
  html('chosenTags',join([...draft.chosen],t=>'<button data-remove-tag="'+t+'" title="선택 해제">'+sw(t[0])+esc(peerName(t))+'<span>×</span><small>'+(t.length===1?'대범주':'세부')+' · '+esc(draft.words[t]?.join(' · ')||'직접 선택')+'</small></button>')||'<p>선택된 담론이 없습니다. 아래에서 설계에 맞는 분류를 직접 골라 주세요.</p>');
  for(const b of id('chosenTags').children)if(b.dataset.removeTag)b.onclick=()=>$('.designEdit input[value="'+b.dataset.removeTag+'"]').click();
  const point=designPoint(draft),axes=peerAxes.filter(([k])=>peerProfile(point,k).length);
  if(!peerIndex)peerIndex=createPeerIndex();
  if(!axes.length){html('designActions','');html('designMatches','');return}
  const lens=axes.some(([k])=>k===draft.lens)?draft.lens:axes[0][0];
  const {top,results}=scorePeers(point,lens);
  html('designActions','<div class="designButtons"><label for="designLens">비교 기준</label><select id="designLens" aria-label="건축적 근접성 기준">'+join(axes,([k,l])=>choose(k,l,lens))+'</select>'+(point.codes?'<button class="primary" id="designMap">지도에서 보기</button>':'<small>지도에 표시하려면 대범주를 선택하세요.</small>')+'</div>');
  html('designMatches','<h2>건축적 근접성</h2><p>공통 항목이 있는 '+fmt(results.length)+'편 중 '+top.length+'편 · '+(lens==='base'?'대범주':'세부 항목')+' 기준</p>'+peerRows(top));
  id('designLens').onchange=e=>{draft.lens=e.target.value;refresh()};
  if(point.codes||peerTags(point).length){
   const launch=document.createElement('button');launch.textContent='입체에서 보기';launch.className='primary';launch.onclick=()=>openMySpace(lens);
   $('#designActions .designButtons').append(launch)
  }
  if(id('designMap'))id('designMap').onclick=()=>{syncDesign(draft,true);showConstellation(mine3,lens)}
 }
 id('analyzeDesign').onclick=()=>{
  if(!draft.text.trim()){notice.textContent='설계 설명을 입력해 주세요.';body.focus();return}
  draft.words=localEvidence(draft.text);draft.chosen=new Set(Object.keys(draft.words));draft.lens='all';
  notice.textContent='대범주 '+designPoint(draft).codes.length+'개 · 세부 항목 '+peerTags(designPoint(draft)).length+'개 검출';
  render();
  if(innerWidth<=800)id('designResult').scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'})
 };
 id('saveDesign').onclick=()=>{
  try{
   localStorage.setItem(localKey,JSON.stringify({title:draft.title,text:draft.text,tags:[...draft.chosen]}));
   draft.saved=true;notice.textContent='이 브라우저에 설계와 선택한 분류를 저장했습니다.'
  }catch{notice.textContent='브라우저 저장 공간을 사용할 수 없습니다.'}
 };
 id('clearDesign').onclick=()=>{
  if(!confirm('입력한 내용과 이 브라우저에 저장된 설계를 지울까요?'))return;
  try{localStorage.removeItem(localKey)}catch{if(draft.saved){notice.textContent='저장된 설계를 삭제할 수 없습니다.';return}}
  personalDraft=undefined;syncDesign(null);personalPage();id('designTitle').focus()
 };
 render()
}



// All four lenses use a stable reference population, independent of the timeline.
const spatialLenses=['cluster','method','refs','rare'];
// The detail list gives each code one primary role. Comparison lenses can overlap.
for(const axis of peerAxes){
 const i=roleLabels.indexOf(axis[1]);
 if(i!==-1)axis[2]=[...new Set((axis[2]+' '+roleGroups[i]).split(' '))].join(' ')
}
const methodKeys=['issue','action','space'];
const methodTitles=['문제의식','건축적 조작','공간 구성'];
const methodPool=i=>[...new Set(peerAxes.find(a=>a[0]===methodKeys[i])[2].split(' '))];
let selections3=methodKeys.map((_,i)=>methodPool(i)),yearsStart=2022;
let refs3=['5461149b','9a75cc37','ddd599f6'],mine3=null,mineVisible=false,localMarker=null;
const spaceMode=()=>spatialLenses.includes(curve);
let boxAxes=true;
const axesVisible=()=>cloudMode()?showGrid:boxAxes;
const cloudMode=()=>curve==='cluster'||curve==='PCA';
const vectorTitle=(r,n=18)=>r.title.length>n?r.title.slice(0,n-1)+'…':r.title;
const axisLabels=()=>curve==='method'?methodTitles:curve==='rare'?['담론 수','조합 희소성','연간 변화']:curve==='refs'?refs3.map(k=>by[k].title):['UMAP 1','UMAP 2','UMAP 3'];
function renderAxes(){
 const options=Object.entries(lensNames),active=curve;
 const extra={
  X:join(axes,(k,i)=>'<select data-axis="'+i+'" aria-label="'+'XYZ'[i]+'축">'+join(K,c=>choose(c,'XYZ'[i]+' '+T[c][0],k))+'</select>'),
  method:join(methodTitles,(t,i)=>'<button data-pick-method="'+i+'"><b>'+'XYZ'[i]+'</b>'+t+' · '+selections3[i].length+'</button>'),
  refs:join(refs3,(k,i)=>'<button data-pick-ref="'+i+'" title="'+esc(by[k].title)+'"><b>'+'XYZ'[i]+'</b><span>'+esc(vectorTitle(by[k],22))+'</span></button>'),
  rare:'<label>변화 기준 <select aria-label="희소성 변화 기준" id="rareSpan">'+[2021,2022].map(y=>choose(y,y+'–'+(y+4),yearsStart)).join('')+'</select></label>',
  cluster:''
 }[active]||'';
 const mine=mine3?'<div class="designToggles">'+designControl()+'</div>':'';
 html('axes','<div class="lensRow">'+join(options,([k,t])=>'<button data-curve="'+k+'" aria-pressed="'+(active===k)+'" class="'+(active===k?'active':'')+'">'+t+'</button>')+'</div>'+
  '<select id="lensMenu" aria-label="입체 분류">'+join(options,([k,t])=>choose(k,t,active))+'</select>'+
  (extra?'<div class="lensOptions">'+extra+'</div>':'')+mine);
 id('lensMenu').onchange=e=>{curve=e.target.value;setMode('xy','axis');id('lensMenu').focus()};
 if(id('rareSpan'))id('rareSpan').onchange=e=>{yearsStart=+e.target.value;layout('axis');id('rareSpan').focus()};
 if(id('myPoint'))id('myPoint').onclick=toggleDesign;
 id('axes').querySelectorAll('[data-pick-ref]').forEach(b=>b.onclick=()=>pickReference(+b.dataset.pickRef));
 id('axes').querySelectorAll('[data-pick-method]').forEach(b=>b.onclick=()=>pickMethod(+b.dataset.pickMethod))
}
function pickMethod(i){
 const pool=methodPool(i),chosen=new Set(selections3[i]);
 drawer('설계 접근법','<h2>'+'XYZ'[i]+' · '+methodTitles[i]+'</h2><p>이 축에서 셀 세부 항목을 골라 주세요. 각 작품에서 찾은 세부 항목 전체를 기준으로 선택한 항목의 비율을 계산합니다.</p>'+
  '<div class="spaceActions"><button id="pickEvery">전체 선택</button><button id="pickNone">모두 해제</button><button class="primary" id="useTags"></button></div>'+
  '<div class="methodList">'+join(pool,t=>'<label><input type="checkbox" value="'+t+'" '+(chosen.has(t)?'checked':'')+'><span>'+esc(peerName(t))+'</span><small>'+esc(T[t[0]][0])+'</small></label>')+'</div>');
 const checks=[...id('detail').querySelectorAll('.methodList input')],apply=id('useTags');
 const update=()=>{const n=checks.filter(el=>el.checked).length;apply.disabled=!n;apply.textContent=n?n+'개 적용':'항목 선택'};
 const set=on=>{checks.forEach(el=>el.checked=on);update()};
 id('pickEvery').onclick=()=>set(true);id('pickNone').onclick=()=>set(false);
 $('.methodList').onchange=update;update();
 apply.onclick=()=>{selections3[i]=checks.filter(el=>el.checked).map(el=>el.value);closeDrawer();layout('axis')}
}
function pickReference(i){
 drawer('기준작 근접성','<h2>'+'XYZ'[i]+'축 기준작</h2><p>세부 담론이 있는 작품 중에서 고르세요. 다른 축에 지정된 작품은 제외합니다.</p>'+
  '<input id="refQuery" autocomplete="off" aria-label="기준작 검색" placeholder="작품명, 작가, 학교, 작품 번호"><div id="refHits" class="matchList"></div>');
 const input=id('refQuery'),items=peerIndex.entries.filter(r=>peerTags(r).length&&!refs3.some((k,j)=>j!==i&&k===r.uid));
 function results(){
  const query=input.value.trim().toLowerCase();
  const found=items.filter(r=>!query||[r.title,r.author,r.school,r.id,S[r.source],r.year].join(' ').toLowerCase().includes(query));
  html('refHits','<p>'+fmt(found.length)+'편</p>'+join(found.slice(0,limitRef),r=>'<button data-refuid="'+r.uid+'"><span>'+esc(r.title)+'<small>'+esc(part(r))+'</small></span>'+(refs3[i]===r.uid?'<b>현재</b>':'')+'</button>')+(found.length>limitRef?'<button id="refMore">더 보기</button>':''));
  if(id('refMore'))id('refMore').onclick=()=>{limitRef+=45;results()}
 }
 let limitRef=45;
 input.oninput=()=>{limitRef=45;results()};results();input.focus();
 id('refHits').onclick=e=>{
  const key=e.target.closest('[data-refuid]')?.dataset.refuid;
  if(!key)return;
  refs3[i]=key;closeDrawer();layout('axis')
 }
}
function rarityModel(){
 const full=peerIndex.entries,pairs=new Map();
 const cohorts=d3.group(full,r=>+r.year),slope={};
 for(const k of K){
  let trend=0;
  for(let i=0;i<5;i++){
   const cohort=cohorts.get(yearsStart+i);
   trend+=(i-2)*100*count(cohort,k)/cohort.length
  }
  slope[k]=trend/10
 }
 const tuples=r=>[...r.codes].sort().flatMap((k,i,a)=>a.slice(i+1).map(l=>k+l));
 for(const r of full)for(const pair of tuples(r))pairs.set(pair,(pairs.get(pair)||0)+1);
 return r=>{
  if(r.codes.length<2)return null;
  const raw=[r.codes.length,d3.mean(tuples(r),p=>-Math.log2(((pairs.get(p)||0)+1)/(full.length+1))),d3.mean([...r.codes],k=>slope[k])];
  return raw
 }
}
function localCloud(r){
 // Out-of-sample estimate only. It never retrains or changes the public layout.
 const tags=peerTags(r);
 if(!tags.length)return null;
 const nearest=peerIndex.entries.filter(d=>d.umap).map(d=>{
  const t=peerTags(d),common=tags.filter(k=>d.subtags[k]).length;
  return {d,s:common/(tags.length+t.length-common)}
 }).filter(p=>p.s>0).sort((a,b)=>b.s-a.s||a.d.uid.localeCompare(b.d.uid)).slice(0,8);
 if(!nearest.length)return null;
 if(nearest[0].s===1)return nearest[0].d.umap;
 return [0,1,2].map(i=>d3.sum(nearest,p=>p.s**2*p.d.umap[i])/d3.sum(nearest,p=>p.s**2))
}
function spaceCoordinates(){
 if(!peerIndex)peerIndex=createPeerIndex();
 if(curve==='rare')return rarityModel();
 if(curve==='cluster')return r=>r.umap||(r.localDesign?localCloud(r):null);
 if(curve==='method'){
  const sets=selections3.map(tags=>new Set(tags));
  return r=>{
   const tags=peerTags(r);
   return tags.length?sets.map(set=>tags.filter(t=>set.has(t)).length/tags.length):null
  }
 }
 const refs=refs3.map(k=>new Set(peerTags(by[k]))),mass=t=>peerIndex.mass.get(t)||1;
 return r=>{
  const a=peerTags(r);
  if(!a.length)return null;
  return refs.map(b=>d3.sum(a.filter(t=>b.has(t)),mass)/d3.sum([...new Set([...a,...b])],mass))
 }
}
function buildSpace(){
 const vec=spaceCoordinates(),cloud=curve==='cluster',rare=curve==='rare';
 const records=all.filter(r=>r.words).map(r=>({r,raw:vec(r)})).filter(p=>p.raw);
 axes3=axisLabels().map((t,i)=>cloud?t:'XYZ'[i]+' · '+(curve==='refs'?vectorTitle(by[refs3[i]],14):t));
 const span=rare?[0,1,2].map(i=>d3.extent(records,q=>q.raw[i])):null;
 bounds3=[0,1,2].map(()=>cloud?[-1.58,1.58]:[-1.26,1.26]);
 function scale(raw){
  if(cloud)return raw.slice();
  return raw.map((v,i)=>{
   const u=rare?clamp3((v-span[i][0])/(span[i][1]-span[i][0]||1)):v;
   return 2.28*((curve==='refs'||(rare&&i===0))?Math.sqrt(u):u)-1.14
  })
 }
 catalog3=new Map();
 for(const g of d3.group(records,p=>p.raw.join('/')).values()){
  const radius=showSpace&&g.length>1?Math.min(cloud ? .10 : .29,(cloud ? .016 : .037)*Math.cbrt(g.length)):0;
  g.forEach(({r,raw},i)=>{
   const angle=i*2.399963,u=(i+.5)*2/g.length-1,h=Math.sqrt(1-u*u),offset=[h*Math.cos(angle),u,h*Math.sin(angle)];
   const dr=radius*Math.cbrt(.1+.9*((parseInt(r.uid,16)%1021)/1021));
   catalog3.set(r.uid,{r,raw,v:scale(raw).map((v,j)=>v+dr*offset[j])})
  })
 }
 const raw=mine3&&vec(mine3);
 localMarker=raw?{r:mine3,raw,v:scale(raw)}:null;
 pins3=[];selectYear3();tools3()
}
function spaceValue(raw){
 if(curve==='cluster')return 'UMAP　'+raw.map(v=>v.toFixed(2)).join('　');
 if(curve==='rare')return raw[0]+'개 · '+raw[1].toFixed(2)+' bit · '+(raw[2]>0?'+':'')+raw[2].toFixed(2)+'%p/년';
 return raw.map((v,i)=>'XYZ'[i]+' '+(curve==='refs'?(v*100).toFixed(1)+'점':(v*100).toFixed(1)+'%')).join('　')
}
// The local design lives independently of the temporary peer links and year filters.
let lastDesignPixel=null;
function syncDesign(draft,show=false){
 designRanking=null;
 if(show||!mine3)designLinked=true;
 const current=draft?.chosen?.size?designPoint(draft):null;
 if(!current){mine3=localMarker=lastDesignPixel=null;mineVisible=false;return}
 if(!mine3||show)mineVisible=true;
 mine3={...current,uid:'local-draft',id:'local-draft'};
 lastDesignPixel=null
}
function designPCA(codes){
 // PCA on binary features is affine. Recover its origin from the published
 // single- and two-theme projections. Reuse exact matches when available.
 const exact=all.find(d=>d.pc&&d.codes===codes);
 if(exact)return exact.pc;
 const single=new Map(all.filter(d=>d.pc&&d.codes.length===1).map(d=>[d.codes,d.pc]));
 const pairs=all.filter(d=>d.pc&&d.codes.length===2);
 return [0,1,2].map(i=>{
  const zero=d3.mean(pairs,d=>single.get(d.codes[0])[i]+single.get(d.codes[1])[i]-d.pc[i]);
  return d3.sum([...codes],k=>single.get(k)[i])-(codes.length-1)*zero
 })
}
function designUnavailable(){
 if(mode==='land'||curve==='PCA'||curve==='X')return !mine3.codes?'대범주를 하나 이상 선택하세요.':'';
 if(curve==='rare')return mine3.codes.length<2?'담론 희소성은 대범주를 두 개 이상 선택하면 표시됩니다.':'';
 if(!peerTags(mine3).length)return '이 분류는 세부 항목을 하나 이상 선택하면 표시됩니다.';
 return localMarker?'':'공통 세부 항목이 있는 공개 작품을 찾지 못했습니다.'
}
function designControl(){
 if(!mine3)return '';
 const missing=designUnavailable();
 const relink=mineVisible&&!missing?'<button class="relinkDesign" data-relink="1">근접작 연결</button>':'';
 return relink+'<button id="myPoint" aria-pressed="'+(!missing&&mineVisible)+'">'+(missing?'설계 표시 조건':mineVisible?'설계 숨기기':'설계 표시')+'</button>'
}
function toggleDesign(){
 const reason=designUnavailable();
 if(reason){
  drawer('설계 표시 조건','<h2>'+esc(mine3.title)+'</h2><p>'+reason+'</p><button class="primary" data-go="personal">분류 수정</button>');return
 }
 mineVisible=!mineVisible;lastDesignPixel=null;
 if(!mineVisible&&constellation?.root.localDesign)unthread();
 if(mineVisible&&designLinked)refreshDesignLinks();
 cleanHover();
 if(mode==='xy')renderAxes();else tools3();
 id('myPoint')?.focus({preventScroll:true})
}
function locateDesign(){
 if(mode==='xy'){
  halt3();focus3=null;
  const [x,y,z]=localMarker.v;glide3({x,y,z},600)
 }else zoomTo(tr.k,cx+mine3.mx*rx,cy+mine3.my*ry);
 cleanHover()
}
function projectDesign(project,flight,reveal){
 if(!mine3||!mineVisible||designUnavailable()){lastDesignPixel=null;return}
 const three=mode==='xy';
 let [x,y]=three?project(localMarker.v):[X(mine3.mx),Y(mine3.my)];
 if(flight?.design&&reveal<1){
  x=tieMix(flight.design.x,x,reveal);y=tieMix(flight.design.y,y,reveal)
 }
 lastDesignPixel={x,y};return lastDesignPixel
}
function markDesign({x,y},used){
 const three=mode==='xy',raw=three?localMarker.raw:null;
 const small=W<=800,top=small?(three?(H<711?213:255):217):H<700?120:150;
 const bottom=H-(small?167:98),off=x<9||x>W-9||y<9||y>H-9;
 const right=W-(small?22:42),left=small?14:Math.min(W*.28,340);
 const room=clamp3((W-60)*.52,90,small?174:270);
 ctx.save();ctx.globalAlpha=1;ctx.font=font(13,580);
 const suffix=off?' · 위치 보기':'';
 if(mine3.label?.room!==room||mine3.label.name!==mine3.title||mine3.label.off!==off){
  const letters=Array.from(mine3.title);
  let text=mine3.title;
  while(letters.length>1&&ctx.measureText(text+suffix).width>room){letters.pop();text=letters.join('')+'…'}
  mine3.label={room,name:mine3.title,off,title:text+suffix,width:Math.ceil(ctx.measureText(text+suffix).width)+14}
 }
 const {title,width}=mine3.label;
 const side=x+width+32<right||x<left+width+32?1:-1;
 const nx=clamp3(x+side*(28+width/2),left+width/2,right-width/2);
 const ty=clamp3(y+(y>cy?-27:27),Math.min(top,bottom),bottom);
 if(!off){
  line(x,y,nx-side*(width/2-1),ty,flare,.95);
  circle(x,y,8,'#08090d',flare,1.2);circle(x,y,3,flare);
  hits.unshift({x,y,r:mine3,raw,pin:true});used.push([x,y,24,24])
 }
 ctx.fillStyle='#06080eef';ctx.fillRect(nx-width/2,ty-11,width,22);
 txt(title,nx,ty,13,580,flare);
 hits.unshift({x:nx,y:ty,r:mine3,raw,pin:true,w:width,locate:off});
 used.push([nx,ty,width+8,26]);ctx.restore()
}

function spaceText(){
 return {
  cluster:['공통된 세부 담론이 많은 작품이 가까이 모입니다. 확대하면 주변 담론이 보입니다.','세부 담론 112개 · UMAP','어떤 작품들이 이웃할까?',
   '세부 담론이 확인된 10,353편의 9,353개 조합을 한 번만 배치합니다. 각 조합에서 검출된 항목을 1, 나머지를 0으로 두고 자카드 거리와 UMAP을 이용해 세 차원으로 줄였습니다. 이웃 수는 22, 최소 거리는 0.22입니다.',
   '가까운 이웃을 살펴보세요. 축에 고유한 의미가 없고 멀리 떨어진 두 무리 사이의 거리나 크기는 직접 비교하기 어렵습니다. 확대할 때 표시하는 이름은 주변에서 검출된 항목입니다.',
   '내 설계와 같은 조합이 있으면 그 좌표를 사용합니다. 없으면 자카드 유사도가 높은 최대 8편의 위치를 유사도의 제곱으로 가중 평균한 추정치입니다.'],
  method:['X 문제의식 · Y 건축적 조작 · Z 공간 구성의 비율입니다. 위에서 세부 항목을 고르세요.','세부 항목의 비율 · 축을 눌러 수정','어떤 방식으로 설계했을까?',
   '작품에서 찾은 세부 항목 중 각 축에 해당하는 항목의 비율입니다. 예를 들어 총 5개 중 2개가 건축적 조작에 해당하면 Y는 40%입니다. 같은 표현이 반복되어도 한 항목으로 셉니다.',
   '화면 위의 각 축을 눌러 비교할 항목을 바꿀 수 있습니다. 한 항목이 여러 축에 포함될 수 있어 합계는 100%와 다를 수 있습니다. 글에서 드러난 단서로 설계자의 의도나 중요도를 확정할 수는 없습니다.'],
  refs:['각 축의 기준작과 공통된 세부 담론이 많을수록 그 축의 값이 커집니다.','축을 눌러 기준작 변경','세 작품 중 어디에 가까울까?',
   '선택한 세 작품이 각각 X, Y, Z축의 기준입니다. 축의 이름을 누르면 기준작을 검색해 바꿀 수 있습니다. 특정 연도를 보더라도 기준작은 그대로 유지됩니다.',
   '건축적 근접성의 종합 점수와 같은 계산을 사용합니다. 두 작품이 공유한 세부 항목의 가중치 합을 합집합 가중치로 나눠 100을 곱합니다. 드문 항목일수록 가중치가 높습니다. 0점은 공통 항목이 없다는 뜻입니다.',
   '낮은 점수에서도 차이가 보이도록 축에 제곱근 눈금을 적용했습니다. 화면의 점수는 변환 전 값입니다.'],
  rare:['X 담론 수 · Y 조합의 희소성 · Z 선택한 5년간 연평균 비중 변화입니다.','담론 수 · 희소성 · 연간 변화','흔하지 않은 조합이 늘어나는 주제와 만날까?',
   '대범주가 2개 이상인 작품을 표시합니다. X는 대범주 수이며 적은 개수의 차이가 보이도록 제곱근 눈금을 사용합니다.',
   'Y는 모든 대범주 쌍의 희소성 평균입니다. 쌍마다 −log₂((함께 등장한 작품 수 + 1) / 10,739)을 계산합니다. 값이 클수록 드문 조합입니다. 희소성만으로 독창성을 판단할 수 없습니다.',
   'Z는 '+yearsStart+'–'+(yearsStart+4)+'년 각 담론의 연도별 비중에 직선을 맞춘 기울기의 평균입니다. 단위는 %p/년입니다. 양수면 증가합니다. 분모는 해당 연도에 처음 공개된 본문 보유 작품 수입니다. 기관별 공개량 차이의 영향을 받습니다.']
 }[curve]
}
function readSpace(){
 const [,,heading,...paragraphs]=spaceText();
 const links=join(Object.keys(lensNames),k=>'<button data-lens="'+k+'" aria-pressed="'+(k===curve)+'">'+lensNames[k]+'</button>');
 const labels=curve==='cluster'?'':'<div class="axisInfo">'+join(axisLabels(),(t,i)=>'<div><b>'+'XYZ'[i]+'</b><strong>'+esc(t)+'</strong></div>')+'</div>';
 drawer('입체 지도 읽는 법','<div class="reader"><div class="readLenses">'+links+'</div><h2>'+heading+'</h2>'+labels+join(paragraphs,t=>'<p>'+t+'</p>')+
  '<h3>현재 표시한 작품</h3><p>현재 조건의 '+fmt(rows.length)+'편 중 '+fmt(list3.length)+'편입니다. '+(curve==='rare'?'대범주가 2개 미만인':'세부 항목이 없는')+' 작품은 제외합니다. 연도와 탐색 조건은 표시할 작품만 바꿉니다. 겹침 분리는 같은 좌표의 별을 조금씩 벌립니다.</p>'+
  '<p>별에 마우스를 올리거나 눌러서 값을 확인하세요. 드래그로 회전하고 휠로 확대합니다.</p><button data-returnscene="1" class="primary">이 지도로 돌아가기</button></div>')
}
function openMySpace(lens){
 personalDraft.lens=lens;syncDesign(personalDraft,true);
 stop();closeDrawer();filters(false);focus3=lock=null;focusArea=branchHot='';f=defaults();
 mode='xy';curve=peerTags(mine3).length?'cluster':'PCA';cam=rad3();go('map');
}

function drawGridLabels(project,reveal,used){
 if(!axesVisible())return;
 const small=W<=800;
 ctx.save();ctx.globalAlpha=reveal;ctx.font=font(12,530);ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.strokeStyle='#060810ed';ctx.lineJoin='round';ctx.lineWidth=4;ctx.fillStyle='#e6ebf6';
 for(const [i,label] of axes3.entries()){
  const [u,v]=project(bounds3.map(([lo,hi],j)=>i===j?hi:lo));
  if(!inside(u,v))continue;
  const width=ctx.measureText(label).width+10;
  const tx=clamp3(u,width/2+6,W-width/2-(small&&v>H-290?46:10));
  const ty=clamp3(v+(v>cy?17:-17),small?(H<=710?208:258):H<=700?139:173,H-(small?172:105));
  ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty);used.push([tx,ty,width,17])
 }
 ctx.restore()
}

init().then(()=>{let v=new URLSearchParams(location.search).get('view');if(v==='personal')go('personal');else if(v==='cinema')startCinema();else if(v==='common'||v==='lineage'){const code=new URLSearchParams(location.search).get('id');openFamily(by[code]||D.rows.find(d=>d.id===code&&d.main)||all.find(d=>d.main&&d.year==2024&&peerTags(d).length>=5))}else if(v==='trend')go('trend');else if(v==='drift'){sub='drift';const q=new URLSearchParams(location.search);driftAnchor=K.includes(q.get('with'))?q.get('with'):'';driftPick=K.includes(q.get('topic'))?q.get('topic'):'D';go('trend')}else if(v==='work'){
 const code=new URLSearchParams(location.search).get('id'),r=by[code]||D.rows.find(d=>d.id===code&&d.main);if(r)details(r)
}else if(v=='branches'){const k=new URLSearchParams(location.search).get('topic');mapBranch(K.includes(k)?k:'G',true)}else if(['source','degree','probes','check'].includes(v)){sub=v;go('trend')}else if(v==='list'){const query=new URLSearchParams(location.search),pool=query.get('pool'),source=query.get('source');if(Object.hasOwn(S,source))f.source=source;if(pool&&pools.some(([k])=>k===pool))f.pool=pool;if(f.pool||f.source)filtered();listQuery=new URLSearchParams(location.search).get('q')||'';go(v)}else if(v==='xy'){const lens=new URLSearchParams(location.search).get('lens');if(Object.hasOwn(lensNames,lens))curve=lens;setMode(v)}else if(['split','net'].includes(v))setMode(v)}).catch(e=>{id('loading').hidden=false;html('loading','데이터를 읽지 못했습니다. <a href="guide.html">지도 소개 보기</a>');console.error(e)})
