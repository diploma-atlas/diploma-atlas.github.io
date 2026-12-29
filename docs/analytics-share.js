// This optional receiver is never contacted until both permissions are enabled.
(() => {
  'use strict';
  const endpoint = document.currentScript?.dataset.endpoint;
  if (!endpoint) return;
  let url;
  try { url = new URL(endpoint); } catch { return; }
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === '127.0.0.1' && location.hostname === '127.0.0.1')) ||
      url.pathname !== '/counts' || url.username || url.password || url.search || url.hash) return;
  const storageKey = 'atlas.aggregate.v1';
  const known = {
    visits: 'map trend list personal discover saved search find design board guide intent'.split(' '),
    noResults: 'search list intent personal find design'.split(' ')
  };
  const day = () => Math.floor((Date.now()+32400000)/86400000);
  const local = () => window.atlasMetrics?.enabled() === true;
  function saved(){
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (data?.origin===url.origin && Number.isInteger(data.started)) return data;
    } catch {}
    return null;
  }
  function submit(body){
    if (!local() || !saved() || !Object.keys(body).length) return;
    fetch(url, {method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
      mode:'cors', cache:'no-store', keepalive:true, headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body)}).catch(()=>{});
  }
  function returning(){
    const data=saved();
    if(!data || !local() || data.returned) return;
    const age = day() - data.started;
    if (age>=1 && age<=7) {
      try { localStorage.setItem(storageKey, JSON.stringify({...data,returned:true})); } catch { return; }
      submit({returnDelay:age});
    }
  }
  window.addEventListener('atlas:counts',event=>{
    if (!local() || !saved()) return;
    const d=event.detail, payload={};
    for (const [group,names] of Object.entries(known)) {
      for(const name of names) if(d?.[group]?.[name]===1) (payload[group]??={})[name]=1;
    }
    // The legacy receiver cannot distinguish verified saves from earlier estimates.
    returning();
    submit(payload);
  });
  function display(){
    const el=document.getElementById('metricsRemoteMount');
    if(!el)return;
    el.hidden=!local();
    const button=document.createElement('button'), description=document.createElement('p');
    button.type='button';
    button.textContent=saved()?'운영자에게 통계 공유 중지':'운영자에게 통계 공유하기';
    description.textContent='선택 사항입니다. 공유를 켠 뒤 발생한 기능별 방문, 검색 결과 없음, 공유 시작 및 7일 내 첫 재방문 횟수만 '+url.hostname+'에 보냅니다. 추천과 저장, 보드 재열람, 보류 후 전환은 기기에서만 집계합니다. 요청 과정에서 서버가 IP 주소를 볼 수 있습니다. 집계기는 IP나 개별 식별자를 기록하지 않습니다. 공유를 중지해도 이미 합산한 횟수는 남습니다.';
    button.onclick=()=>{
      try {
        if(saved()) localStorage.removeItem(storageKey);
        else if(local()){
          localStorage.setItem(storageKey, JSON.stringify({origin:url.origin,started:day(),returned:false}));
          submit({firstVisits:1});
        }
        display();
        el.querySelector('button')?.focus();
      } catch {description.textContent='브라우저에 공유 설정을 저장하지 못했습니다.'}
    };
    el.replaceChildren(description,button);
  }
  function sync() {
    if(!local()) {try{localStorage.removeItem(storageKey);}catch{}}
    else returning();
    display();
  }
  window.addEventListener('atlas:consent',e=>{
    if(!e.detail?.enabled){try{localStorage.removeItem(storageKey);}catch{}}
    queueMicrotask(sync);
  });
  window.addEventListener('storage',sync);
  window.addEventListener('pageshow',sync);
  if(document.readyState==='complete')sync();
  else window.addEventListener('load',sync,{once:true});
})();
