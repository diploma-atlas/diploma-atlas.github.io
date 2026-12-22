import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('docs/'+f,import.meta.url),'utf8');
const D=JSON.parse(read('atlas.json')),by=Object.fromEntries(D.rows.map(r=>[r.uid,r]));
const A=vm.runInNewContext(read('axes-data.js')+'\n'+read('axes.js')+'\nFour',{by,atob,esc:String});
const {ids,keys,tags}=A;
assert.equal(keys.length,81);
assert.deepEqual(new Set([...ids]),new Set(D.rows.filter(r=>r.main&&r.words).map(r=>r.uid)));
assert.equal(ids.reduce((n,u)=>n+tags(u).length,0),80064);
for(const u of ids)assert(tags(u).every(k=>keys.includes(k)));
assert.equal(ids.filter(u=>by[u].source==='KIA').length,55);
for(const u of ids.filter(u=>by[u].source==='KIA'))assert(tags(u).some(t=>t.startsWith('R')));
const batch=ids.filter(u=>by[u].source==='KIA');
for(const u of batch){
 assert(A.score(u,'blend').top.length===12);
 assert(A.score(u,'blend').top.every(d=>Number.isFinite(d.score)&&d.score>0));
}
const arr=ids.filter(u=>A.axes.every(k=>tags(u).some(t=>t[0]===k)));
let compared=0;
for(let i=0;i<arr.length;i+=Math.ceil(arr.length/12)){
 const u=arr[i],x=tags(u);
 for(const k of Object.keys(A.lenses)){
  const {results,top}=A.score(u,k);
  assert.equal(top.length,12);
  let last=1;
  for(const m of results){
   const v=m.d.uid,y=tags(v),both=x.filter(t=>y.includes(t));
   const matches=c=>both.some(t=>t.startsWith(c)),found=c=>y.some(t=>t.startsWith(c));
   assert.notEqual(u,v);
   assert(m.score>=0&&m.score<=last);last=m.score;
   assert(both.length&&both.length===m.shared.length);
   assert(({blend:true,program:matches('P'),ask:matches('R'),act:matches('O'),room:matches('S'),diverge:matches('R')&&found('O')&&!matches('O'),bridge:found('P')&&!matches('P')&&(matches('O')||matches('S'))})[k]);
   compared++
  }
 }
}
for(let i=0;i<3;i++){
 const freq=A.pairs(ids,i,i+1);
 for(const [a,b,n] of freq.slice(0,3))assert.equal(n,ids.filter(u=>tags(u).includes(a)&&tags(u).includes(b)).length);
 const rare=A.ranked(ids,i,'rare');assert.equal(rare[0][2],freq.at(-1)[2]);
 for(const [a,b,n,d,x,y,N,M] of A.ranked(ids,i,'rise')){
  assert(y>=3&&d>0&&d===y/M-x/N);
  assert(n>=x+y);
 }
}
const [a,b,n,d,x,y,N,M]=A.ranked(ids,0,'rise')[0];
assert.deepEqual([a,b,x,y,N,M],['R12','O01',195,460,3427,3860]);
assert.equal(A.scope(ids,['R03','O11','S10','P12']).length,12);
for(const t of keys.filter(t=>t[0]==='R')) assert(A.prompt([t,'O01','S01','P01']).endsWith('?'));
const ui={tiles:()=>''};
const html=A.combinations(ui);
assert(html.includes('10,793')&&html.includes('<path'));
const edges=[...html.matchAll(/data-tie="(\w+),(\w+)" data-count="(\d+)"/g)];
assert(edges.length>0);
for(const [,a,b,n] of edges)assert.equal(A.scope(ids,[a,b]).length,Number(n));
const profile=A.profile([[arr[0],{likedAt:Date.UTC(2025,5,4)}],[arr[1],{likedAt:Date.UTC(2025,6,3)}],[arr[2],{}]],ui);
assert(profile.includes('2025.06')&&profile.includes('2025.07')&&profile.includes('날짜 미상 1작품'));
console.log({works:ids.length,axes:keys.length,lenses:Object.keys(A.lenses).length,compared,change:(100*d).toFixed(1)});

A.reset(['R12','O01']);
const mix=A.combinations(ui);
assert(mix.includes('이 조합의 비중이 높은 학교'));
assert(mix.includes('비교 대상 10,793작품'));
for(const [,a,b,c] of mix.matchAll(/data-axpair="(\w+),(\w+)"><span>[^<]+<\/span><b>([0-9,]+)작품/g)){
 assert.equal(A.scope(ids,[a,b]).length,Number(c.replaceAll(',','')));
}
