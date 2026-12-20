import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const allowed=readFileSync('.gitignore','utf8').split('\n').filter(s=>s.startsWith('!/docs/')&&s.length>7).map(s=>s.slice(7)).sort();
assert.deepEqual(readdirSync('docs').sort(),allowed);
const hash=createHash('sha256');
for(const f of allowed){
 const raw=readFileSync('docs/'+f);
 if(!/\.(ttf|woff2|png|bin)$/.test(f))assert(!/file:\/\/|[A-Z]:[\\/]Users[\\/]|(?:github_pat_|ghp_)[A-Za-z0-9_]{20,}|\.pdf\b/i.test(f==='atlas.json'?raw.toString().replace(/https:\/\/production\.aaschool\.ac\.uk\/assets\/[\w-]+\.pdf#page=\d+/g,'').replace(/https:\/\/www\.jia-(?:kanto\.org\/kanto\/wp\/wp-content\/uploads\/20\d\d\/\d\d|hok\.org\/archive\/graduation\/mg)\/[\w.-]+\.pdf(?=")/g,''):f==='guide.html'?raw.toString().replace('https://www.usi.ch/sites/default/files/storage/attachments/borse-studio-rapporto-annuale-2024-2025.pdf#page=7',''):raw.toString()),f);
 if(f.endsWith('.js'))execFileSync(process.execPath,['--check','docs/'+f]);
 if(f!=='sw.js')hash.update(f).update(raw);
}
const read=f=>readFileSync('docs/'+f,'utf8');
const dataset=JSON.parse(read('atlas.json'));
const keys=new Set('source year title author school degree studio award url id uid main level kind words codes evidence x y pc subtags cover umap grade tier awardUrl archiveUrl'.split(' '));
assert.deepEqual(Object.keys(dataset).sort(),'themes sources pca checks hold audit branches branchStats rows'.split(' ').sort());
const ids=new Set();
for(const r of dataset.rows){
 assert(/^N\d+$/.test(r.id)&&Object.hasOwn(dataset.sources,r.source));
 assert(Object.keys(r).every(k=>keys.has(k))&&!ids.has(r.uid));
 if(Object.keys(r.subtags).length)assert(r.umap?.length===3&&r.umap.every(Number.isFinite));
 else assert(!r.umap);
 if(r.grade){
  assert(['S','A','B','C'].includes(r.grade));
  assert(r.grade==='C'||r.award||(r.grade==='B'&&['RIBA','BauNetz'].includes(r.source)));
  if(r.archiveUrl)assert(new URL(r.archiveUrl).origin==='https://gradthesis.sciarc.edu'&&r.source==='SCIArc');
  if(['AIK','Shinyoung'].includes(r.source))assert.equal(r.grade,r.award==='대상'?'S':'A');
  if(!r.award&&['BauNetz','RIBA'].includes(r.source))assert.equal(r.grade,'B');
  if(!r.award&&r.source==='USI')assert.equal(r.grade,'C');
  assert(r.title&&r.author&&r.year>=2021&&r.year<=2026);
  for(const url of [r.url,r.awardUrl].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
  if(!r.words)assert(!r.codes&&!r.pc&&!Object.keys(r.subtags).length);
  if(r.codes)assert(r.pc?.length===3&&r.pc.every(Number.isFinite)&&[r.x,r.y].every(Number.isFinite));
 }
 if(r.tier){
  assert(r.grade);
  assert(['winner','mention','finalist','selected'].includes(r.tier)&&r.award);
  for(const url of [r.url,r.awardUrl].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
  if(!r.words)assert(!r.codes&&!r.pc&&!Object.keys(r.subtags).length);
 }
 ids.add(r.uid);
}
const stageRecords=dataset.rows.filter(r=>r.grade);
assert.equal(stageRecords.length,dataset.rows.length);
assert.equal(new Set(stageRecords.map(r=>r.source)).size,Object.keys(dataset.sources).length);
assert.equal(new Set(stageRecords.map(r=>r.source+'|'+r.id)).size,stageRecords.length);
assert(stageRecords.some(r=>r.source==='GSAPP'));
const main=dataset.rows.filter(r=>r.main);
assert.equal(main.length,new Set(dataset.rows.map(r=>r.id)).size);
assert.equal(main.length,new Set(main.map(r=>r.id)).size);
const corpus=main.filter(r=>r.words);
assert.deepEqual(dataset.branchStats.total,[corpus.length,...[1,2].map(n=>corpus.filter(r=>Object.keys(r.subtags).length>=n).length)]);
for(const [key,b] of Object.entries(dataset.branches)){
 const group=corpus.filter(r=>r.subtags[key]);
 assert.deepEqual(b.slice(2),[group.length,group.filter(r=>r.codes.includes(key[0])).length,new Set(group.map(r=>r.source)).size,new Set(group.map(r=>r.year)).size],key);
}
const review=dataset.audit.validation.labels;
const tested=dataset.rows.filter(r=>Object.hasOwn(review,r.uid));
assert.equal(tested.length,Object.keys(review).length);
assert.equal(new Set(tested.map(r=>r.id)).size,tested.length);
assert.equal(new Set(tested.map(r=>r.source)).size,dataset.audit.validation.sourceCount);
const dev=new Set(dataset.audit.development.map(k=>dataset.rows.find(r=>r.uid===k).id));
assert(tested.every(r=>!dev.has(r.id)&&r.main));
for(const r of dataset.rows){
 if(!r.words){assert(!r.codes&&!r.pc&&!r.umap); continue}
 assert(dataset.audit.previous[r.uid]);
 assert(Object.keys(r.subtags).every(t=>r.codes.includes(t[0])&&dataset.branches[t]));
 assert([...r.codes].every(t=>r.evidence[t]?.length));
}
assert.equal(tested.length,180);
for(const r of tested){
 const v=review[r.uid];
 assert(r.words&&v.why);
 assert([...v.main].every(k=>Object.hasOwn(dataset.themes,k)));
 assert(v.sub.every(t=>Object.hasOwn(dataset.branches,t)&&v.main.includes(t[0])));
}
const baseline=dataset.audit.previous;
assert.equal(Object.keys(baseline).length,stageRecords.filter(r=>r.words).length);
assert.equal(new Set(tested.map(r=>r.uid)).size,180);
for(const r of stageRecords){
 const hint=dataset.audit.titleHints[r.uid];
 if(hint)assert(!r.words&&hint.every(k=>dataset.themes[k]));
 if(!r.words)continue;
 assert(baseline[r.uid][1].every(t=>dataset.branches[t]));
 assert(Object.values(r.subtags).every(terms=>Array.isArray(terms)&&terms.length));
}
// Check both classifiers against exactly the same blinded labels.
function validationCounts(sub,prior){
 let n=0,m=0,hits=0,exact=0;
 for(const r of tested){
  const v=review[r.uid], a=new Set(prior?baseline[r.uid][+sub]:sub?Object.keys(r.subtags):r.codes);
  const b=new Set(sub?v.sub:v.main), shared=[...a].filter(t=>b.has(t)).length;
  n+=a.size; m+=b.size; hits+=shared;
  if(shared===a.size&&shared===b.size)exact++;
 }
 return [n,m,hits,exact]
}
assert.deepEqual(validationCounts(false,true),[678,970,568,11]);
assert.deepEqual(validationCounts(false,false),[772,970,655,11]);
assert.deepEqual(validationCounts(true,true).slice(0,3),[914,1884,715]);
assert.deepEqual(validationCounts(true,false).slice(0,3),[1109,1884,842]);
for(const r of corpus){
 for(const [k,terms] of [...Object.entries(r.evidence),...Object.entries(r.subtags)]){
  const fresh=!baseline[r.uid][+(k.length>1)].includes(k);
  if(!fresh)continue;
  const interval=/^의미 추론 · 본문 (\d+)–(\d+)%$/.exec(terms[0]);
  if(interval)assert(+interval[1]<+interval[2]&&+interval[2]<=100);
  else assert(terms[0]==='세부 담론에서 반영'&&k.length===1&&Object.keys(r.subtags).some(t=>t.startsWith(k)));
 }
}
const pack=readFileSync('docs/previews.bin');
assert.equal(pack.toString('ascii',0,4),'DAT1');
const expected=new Set(dataset.rows.filter(r=>r.cover).map(r=>parseInt(r.uid,16)));
const n=pack.readUInt32LE(4);
let pos=8+n*8;
for(let i=0;i<n;i++){
 const uid=pack.readUInt32LE(8+i*8),len=pack.readUInt32LE(12+i*8);
 assert(expected.delete(uid),'Unexpected or repeated thumbnail UID');
 assert.equal(pack.toString('ascii',pos,pos+4),'RIFF');
 assert.equal(pack.toString('ascii',pos+8,pos+12),'WEBP');
 assert.equal(pack.readUInt32LE(pos+4)+8,len);
 pos+=len;
}
assert.equal(pos,pack.length);
assert.equal(expected.size,0,'Missing thumbnails');
const m=JSON.parse(read('manifest.webmanifest'));
assert(m.start_url==='./'&&m.scope==='./');
const sw=read('sw.js'),ver=hash.digest('hex').slice(0,14);
const next=sw.replace(/diploma-atlas-[a-f0-9]{14}/,'diploma-atlas-'+ver);
assert(next.includes('diploma-atlas-'+ver));
if(process.argv.includes('--update'))writeFileSync('docs/sw.js',next);
else assert.equal(sw,next,'Run node check.mjs --update');
console.log(ids.size,'records,',new Set(dataset.rows.map(r=>r.id)).size,'works, cache',ver);
