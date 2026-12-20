import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(f,'utf8'),D=JSON.parse(read('docs/atlas.json'));
const by=Object.fromEntries(D.rows.map(r=>[r.uid,r]));
const env={D,by,all:D.rows,T:D.themes,K:Object.keys(D.themes),S:D.sources,esc:String,id:String,uniq:x=>Array.from(new Set(x)),document:{addEventListener(){}}};
const src=read('docs/discover.js').replace('return {init,pin,sync,workTools,render,dispose,open(u)', 'return {readData,interests,entrySet,findPair,prompts,suggest,setup(a){db=a;library=all.filter(r=>r.main&&r.words);pool=library.filter(r=>logic(r.uid)&&evidence(r.uid).length);return pool.length},open(u)');
const api=vm.runInNewContext(src+'\n Discover;',env);
// The intro demonstrates real common interests without writing any saved works.
const intro=vm.runInNewContext(read('docs/tour-images.js')+'\n TourImages;');
assert.equal(intro.length,6);
for(const [u] of intro)assert(by[u].subtags.A0,'Missing shared public space evidence for '+u);
const chosen=Array.from(intro,([u])=>u).filter((_,i)=>i%2===0);
const common=api.exampleInterests(chosen);
for(const t of ['G6','A0'])assert.equal(common.find(v=>v.t===t)?.auto.length,3,'Intro example changed: '+t);
const backup=api.readData({version:1,items:{
 '2c90ce4d':{kind:'like',tags:[],note:'',group:'기본 모음'},
 '7e7284a4':{kind:'like',tags:['A2'],note:'메모',group:'도시와 공간'},
 '01dc95f6':{kind:'save',tags:[],note:'',group:'기본 모음'},
 '40048e91':{kind:'image',tags:[],note:'',group:'기본 모음'}
},groups:['기본 모음','도시와 공간'],questions:[{text:'테스트 질문',works:['7e7284a4']}],seen:[],round:0});

const pool=api.setup(backup);
const liked=api.entrySet(true);
assert.equal(liked.length,2);
assert.equal(api.entrySet().length,4);
assert.equal(backup.questions[0].works[0],'7e7284a4');
assert.equal(backup.items['7e7284a4'].group,'도시와 공간');
assert.throws(()=>api.readData({...backup,items:{'7e7284a4':{...backup.items['7e7284a4'],tags:['bogus']}}}));
assert.throws(()=>api.readData({...backup,version:42}));
assert.throws(()=>api.readData({...backup,questions:[{text:'a',works:['bogus']}] }));
const reasons=api.interests(liked);
assert.equal(reasons[0].t,'A2');
assert(!reasons.some(s=>s.auto.includes('7e7284a4')));
const ix=new Set();
for(const t of Object.keys({...D.themes,...D.branches})){
 assert(api.prompts[t]?.endsWith('?'),t);
 const res=api.suggest(t,liked);
 assert(res.length,t);
 for(const x of res){
  assert(!backup.items[x.r.uid]);
  assert(t.length===1?x.r.codes.includes(t):Object.hasOwn(x.r.subtags,t));
 }
 ix.add(t);
}
for(let i=0;i<20;i++){
 const p=api.findPair();
 assert.equal(new Set(p).size,2);
 assert(!p.some(v=>backup.items[v]||backup.seen.includes(v)));
 backup.seen.push(...p);backup.round++;
}
console.log({pool,prompts:ix.size,comparisons:20,backup:true});
