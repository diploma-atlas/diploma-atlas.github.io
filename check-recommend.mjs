import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL('./docs/'+name,import.meta.url),'utf8');
const D=JSON.parse(read('atlas.json')),src=read('atlas.js'),by=Object.fromEntries(D.rows.map(r=>[r.uid,r]));
const block=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const api=vm.runInNewContext([read('axes-data.js'),read('axes.js'),
 block('const peerAxes=','function removePeers('),block('const discourseRules=','function restoreDesign()'),
 'peerIndex=createPeerIndex();({localEvidence,designPoint,scorePeers,Four,routeBasis,routeReady,pathways,facetRules})'
].join('\n'),{by,all:D.rows,D,K:Object.keys(D.themes),atob,twopi:2*Math.PI,roleView:false});
assert.deepEqual(Object.keys(api.facetRules),Array.from(api.Four.keys));
const words=api.localEvidence('철도로 끊긴 동네를 보행교로 연결하고 중정이 있는 도서관을 만든다.');
const point=api.designPoint({title:'test',words,chosen:new Set(Object.keys(words))});
assert(['R07','O08','S01','P07'].every(t=>point.facets.includes(t)));
assert(!api.routeReady({facets:['R07']},'changeWay'));
let n=0;
for(const ref of [point,by['40255624']]){
 for(const [k] of api.pathways){
  assert(api.routeReady(ref,k));
  const basis=api.routeBasis(ref),{results}=api.scorePeers(ref,k);
  assert(results.length>=12);
  let last=1;
  const ids=new Set();
  for(const {d,common,score} of results){
   assert(d.main&&d.words&&ref.id!==d.id&&!ids.has(d.id));ids.add(d.id);
   assert(score>0&&score<=last);last=score;
   const theirs=api.Four.tags(d.uid),has=a=>theirs.some(t=>t[0]===a),both=a=>theirs.some(t=>t[0]===a&&basis.includes(t));
   assert(common.length&&common.every(t=>theirs.includes(t)&&basis.includes(t)));
   assert(({sameWay:both('R')&&both('O'),changeWay:both('R')&&has('O')&&!both('O'),changeUse:both('S')&&has('P')&&!both('P'),branchOut:has('R')&&!both('R')&&(both('S')||both('O'))})[k]);n++
  }
 }
}
console.log('Recommendation constraints passed on '+n+' matches');