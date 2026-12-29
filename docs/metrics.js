// Opt-in browser totals. Candidate IDs stay in volatile memory only.
(() => {
 'use strict';
 const key = 'diploma-atlas.metrics.v1';
 const pages = {
  map: '담론 지도', trend: '경향 분석', list: '작품 보기', personal: '내 설계 담론 찾기',
  discover: '관심 담론 찾기', saved: '저장한 작품', search: '작품 검색',
  find: '닮은 도면 찾기', design: '닮은 설계 찾기', board: '비교 보드', guide: '이용 안내',
  intent: '문장과 조건으로 찾기'
 };
 const searches = ['search', 'list', 'intent', 'personal', 'find', 'design'];
 const actions = {
  noResults: '검색 결과 없음 · 전체',
  recommendations: '이전 방식 · 추천 표시',
  savedAfterRecommendation: '이전 방식 · 추천 뒤 저장 (일치 미확인)',
  recommendationDisplays: '추천 목록 표시',
  matchedSaves: '추천 작품을 새로 저장한 목록',
  boardReopens: '자료가 있는 레퍼런스 보드 다시 열기',
  fallbackMoves: '추천 보류 후 다른 유형 선택',
  automaticFallbacks: '추천 보류 후 자동 전환',
  returnedWithin7Days: '직전 방문 후 7일 이내 재방문',
  firstVisits: '집계 시작',
  returns7d: '집계 시작 후 7일 이내 첫 재방문'
 };
 const $ = selector => document.querySelector(selector);
 const panel = $('#metrics');
 const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
 // Rebuild from the allowlist even on export. Calendar days stay local.
 function totals(data) {
  const visits = {};
  for (const name of Object.keys(pages)) visits[name] = count(data?.visits?.[name]);
  const emptyByFeature = {};
  for (const name of searches) emptyByFeature[name] = count(data?.emptyByFeature?.[name]);
  const result = {version: 1, visits, emptyByFeature};
  for (const name of Object.keys(actions)) result[name] = count(data?.[name]);
  return result;
 }
 function load() {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  let data;
  try { data = JSON.parse(raw) } catch { return null }
  if (data?.enabled !== true || data.version !== 1) return null;
  return {...totals(data), enabled: true, firstDay: count(data.firstDay), lastDay: count(data.lastDay)};
 }
 function show(data, message) {
  if (!panel) return;
  $('#metricsStatus').textContent = message || (data ? '이 브라우저에서 집계 중입니다.' : '현재 집계가 꺼져 있습니다.');
  $('#metricsEnable').hidden = !!data;
  $('#metricsData').hidden = !data;
  const table = $('#metricsRows');
  table.replaceChildren();
  if (!data) return;
  function addRow(title, value) {
   const row = table.insertRow();
   const label = document.createElement('th');
   label.scope = 'row';
   label.textContent = title;
   row.append(label);
   row.insertCell().textContent = value.toLocaleString('ko-KR') + '회';
  }
  for (const [name, title] of Object.entries(pages)) addRow(title, data.visits[name]);
  for (const name of searches) addRow('결과 없음 · ' + pages[name], data.emptyByFeature[name]);
  for (const [name, title] of Object.entries(actions)) addRow(title, data[name]);
 }
 let active = false;
 let page, desk, searching, intent, empty, timer;
 let shown, origin, undo;
 const credited = new Set();
 function clearDisplay() {
  shown = origin = undefined;
 }
 function emit(type, detail) {
  window.dispatchEvent(new CustomEvent(type, {detail}));
 }
 function consent(value) {
  if (active === value) return;
  active = value;
  emit('atlas:consent', {enabled: value});
 }
 function stop(restoring = false) {
  if (restoring) active = false;
  else consent(false);
  clearDisplay();
  credited.clear();
  undo = page = desk = searching = intent = empty = undefined;
  observer.disconnect();
  clearTimeout(timer);
 }
 function unavailable() {
  stop();
  if (panel) $('#metricsEnable').hidden = !$('#metricsData').hidden;
  if (panel) $('#metricsStatus').textContent = '브라우저 저장 공간을 사용할 수 없어 집계를 멈췄습니다. 저장 공간 설정을 확인해 주세요.';
 }
 function update(change) {
  if (!active) return;
  try {
   const data = load();
   if (!data) { stop(); show(null); return }
   const delta = change(data);
   localStorage.setItem(key, JSON.stringify(data));
   show(data);
   if (delta) emit('atlas:counts', delta);
  } catch { unavailable() }
 }
 function visit(name) {
  if (Object.hasOwn(pages, name)) update(data => {
   data.visits[name]++;
   return {visits: {[name]: 1}};
  });
 }
 // These counters have no counterpart on the old aggregate receiver.
 function increment(name) {
  update(data => { data[name]++ });
 }
 function boardOpen(items) {
  if (active && Array.isArray(items) && items.some(Boolean)) increment('boardReopens');
 }
 function fallbackMove(automatic = false) {
  if (!active) return;
  // Desk reports a completed transition after rendering the replacement list.
  increment(automatic === true ? 'automaticFallbacks' : 'fallbackMoves');
 }
 function display(source, ids) {
  const list = [...new Set(ids.filter(id => typeof id === 'string' && id))];
  if (!list.length) { shown = undefined; return }
  if (shown?.source === source && shown.ids.length === list.length &&
      list.every((id,i) => shown.ids[i] === id)) return;
  shown = {source, ids:list, converted:false};
  increment('recommendationDisplays');
 }
 function recommended(ids, context) {
  if (!active || !Array.isArray(ids)) return;
  refresh();
  if (desk === 'find' || desk === 'design') display(desk + '-' + context, ids);
 }
 function noResults(name) {
  if (!active || !searches.includes(name)) return;
  clearDisplay();
  update(data => {
   data.noResults++;
   data.emptyByFeature[name]++;
   return {noResults: {[name]: 1}};
  });
 }
 // Only Discover's successful new bookmarks can convert. Metadata changes,
 // backup imports and the generic atlas-saved notification are not saves.
 function saved(id) {
  if (!active || !id || credited.has(id)) return;
  refresh();
  const target = origin?.ids.includes(id) && $('#drawer:not([hidden]) [data-share]')?.dataset.share === id ? origin : shown;
  if (!target || target.converted || !target.ids.includes(id)) return;
  target.converted = true;
  credited.add(id);
  undo = {id, target};
  increment('matchedSaves');
 }
 function cancelSave(id) {
  if (!active || !undo || undo.id !== id) return;
  undo.target.converted = false;
  undo = undefined;
  credited.delete(id);
  update(data => { if (data.matchedSaves) data.matchedSaves-- });
 }
 window.atlasMetrics = window.AtlasMetrics = Object.freeze({
  enabled: () => active,
  recommended, boardOpen, fallbackMove, saved, cancelSave,
  noResults: () => active && noResults($('#lineDesk[open]')?.dataset.page)
 });

 // Observe only the application controls and result containers. Count a
 // continuous empty state once, after the user has stopped typing.
 function refresh() {
  if (!active) return;
  const next = $('header nav .current')?.dataset.go;
  if (next !== page && !$('#welcome')?.open && $('#loading')?.hidden) {
   page = next;
   clearDisplay();
   visit(page);
  }
  const modal = $('#lineDesk');
  const mode = modal?.open ? modal.dataset.page : undefined;
  if (desk !== mode) {
   desk = mode;
   if (desk || !shown?.ids.includes($('#drawer:not([hidden]) [data-share]')?.dataset.share)) clearDisplay();
   if (desk) visit(desk);
  }
  const expanded = page === 'list' && !!$('.in17[open]');
  if (expanded && !intent) visit('intent');
  intent = expanded;
  const open = $('#finder')?.open;
  if (open && !searching) visit('search');
  if (open !== searching) clearDisplay();
  searching = open;
  const source = open ? ($('#found .meta') && !$('#found .result') ? 'search' : '')
   : page === 'list' && !desk ?
    ($('#results > .empty') ? 'list' : intent && $('.in17Bar strong') && !$('.in17Results article') ? 'intent' : '')
   : page === 'personal' && $('#designMatches > *') && !$('#designMatches .matchList button') ? 'personal' : '';
  if (source !== empty) {
   empty = source;
   clearTimeout(timer);
   if (source) timer = setTimeout(() => noResults(source), 700);
  }
  if (desk || open) return;
  const drawer = $('#drawer:not([hidden])');
  if (drawer) {
   const id = drawer.querySelector('[data-share]')?.dataset.share;
   if (shown?.ids.includes(id)) origin = shown;
   else if (!origin?.ids.includes(id)) origin = undefined;
   const peer = drawer.querySelector('.peerMatch [data-dc="edit"]');
   display('peer', [peer?.dataset.arg]);
   return;
  }
  if (origin) { shown = origin; origin = undefined }
  const ids = (selector,key='work') => Array.from(document.querySelectorAll(selector), el => el.dataset[key]);
  if (page === 'personal') display('personal', ids('#designMatches .matchList [data-work]'));
  else if ($('#other:not([hidden]) .lbRec')) display('library', ids('.lbRec article[data-u]','u'));
  else if ($('#other:not([hidden]) .dcRank')) display('neighbors', ids('.dcRank [data-work]'));
  else if ($('#other:not([hidden]) .dc-taste')) display('taste', ids('.dc-taste .dcLine [data-work]'));
  else clearDisplay();
 }
 // Boot hides the loading state one microtask before selecting a deep-linked page.
 const observer = new MutationObserver(() => queueMicrotask(refresh));
 function watch(selector, options) {
  const element = $(selector);
  if (element) observer.observe(element, options);
 }
 function start() {
  consent(true);
  update(data => {
   const now = new Date();
   const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
   let delta;
   if (!data.firstDay) {
    data.firstDay = day;
    data.firstVisits = 1;
    delta = {firstVisits: 1};
   } else if (!data.returns7d && day > data.firstDay && day <= data.firstDay + 7) {
    data.returns7d = 1;
    delta = {returns7d: 1};
   }
   const gap = day - data.lastDay;
   if (data.lastDay && gap > 0 && gap <= 7) data.returnedWithin7Days++;
   data.lastDay = day;
   return delta;
  });
  if (!active) return;
  if (panel) { visit('guide'); return }
  watch('header nav', {subtree:true, attributeFilter:['class']});
  watch('#loading', {attributeFilter:['hidden']});
  watch('#welcome', {attributeFilter:['open']});
  watch('#finder', {attributeFilter:['open']});
  watch('#drawer', {attributeFilter:['hidden']});
  watch('#other', {subtree:true, childList:true, attributeFilter:['open','hidden']});
  watch('#lineDesk', {attributeFilter:['open', 'data-page']});
  for (const selector of ['#found','#detail']) watch(selector, {subtree:true, childList:true});
  refresh();
 }
 function sync() {
  try {
   const data = load();
   if (!data) stop();
   show(data);
   if (data && !active) start();
  } catch { unavailable() }
 }
 if (panel) {
  $('#metricsEnable').onclick = () => {
   try {
    if (!load()) localStorage.setItem(key, JSON.stringify({...totals(), enabled:true, lastDay:0}));
    sync();
   } catch { unavailable() }
  };
  $('#metricsDelete').onclick = () => {
   try {
    localStorage.removeItem(key);
    stop();
    show(null, '동의를 철회하고 이 브라우저의 이용 통계를 삭제했습니다.');
    $('#metricsEnable').focus();
   } catch { unavailable() }
  };
  $('#metricsExport').onclick = () => {
   try {
    const data = load();
    if (!data) return sync();
    const blob = new Blob([JSON.stringify(totals(data), null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'diploma-atlas-metrics.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
   } catch { $('#metricsStatus').textContent = '내보내기에 실패했습니다. 브라우저 설정을 확인해 주세요.' }
  };
 }
 window.addEventListener('storage', event => { if (event.key === key || event.key === null) sync() });
 window.addEventListener('pageshow', event => { if (event.persisted) { stop(true); sync() } });
 sync();
})();
