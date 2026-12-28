import {readFile} from 'node:fs/promises';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
// Keep the introduction independent of the full preview download, even in data saver mode.
const introIds=['1672e275','8948191c','38f156b5','a4646a28','c5e49127','7ae94bbc'];
const pack=readFileSync('docs/previews.bin');
const gallery=new Map(introIds.map(id=>[id,null]));
const n=pack.readUInt32LE(4);
let pos=8+n*8;
for(let i=0;i<n;i++){
 const id=pack.readUInt32LE(8+i*8).toString(16).padStart(8,'0'),len=pack.readUInt32LE(12+i*8);
 if(gallery.has(id))gallery.set(id,'data:image/webp;base64,'+pack.toString('base64',pos,pos+len));
 pos+=len;
}
assert([...gallery.values()].every(Boolean),'Missing introduction preview');
const thumbnails='const TourImages='+JSON.stringify([...gallery])+';\n';
if(process.argv.includes('--update'))writeFileSync('docs/tour-images.js',thumbnails);
else assert(readFileSync('docs/tour-images.js','utf8')===thumbnails,'Run node check.mjs --update');
const allowed=readFileSync('.gitignore','utf8').split(/\r?\n/).filter(s=>s.startsWith('!/docs/')&&s.length>7&&!s.slice(7).includes('/')).map(s=>s.slice(7)).sort();
assert.deepEqual(readdirSync('docs').sort(),[...allowed,'boards','plates'].sort());
const hash=createHash('sha256');
for(const f of allowed){
 const raw=readFileSync('docs/'+f);
 if(!/\.(ttf|woff2|png|bin|mp3)$/.test(f))assert(!/file:\/\/|[A-Z]:[\\/]Users[\\/]|(?:github_pat_|ghp_)[A-Za-z0-9_]{20,}|\.pdf\b/i.test(f==='drawing-neighbors.json'?raw.toString().replace(/\.pdf\b/gi,''):f==='atlas.json'?raw.toString().replace(/https:\/\/production\.aaschool\.ac\.uk\/assets\/[\w-]+\.pdf#page=\d+/g,'').replace(/https:\/\/www\.jia-(?:kanto\.org\/kanto\/wp\/wp-content\/uploads\/20\d\d\/\d\d|hok\.org\/archive\/graduation\/mg)\/[\w.-]+\.pdf(?=")/g,''):f==='guide.html'?raw.toString().replace('https://www.usi.ch/sites/default/files/storage/attachments/borse-studio-rapporto-annuale-2024-2025.pdf#page=7',''):raw.toString()),f);
 if(f.endsWith('.js'))execFileSync(process.execPath,['--check','docs/'+f]);
 // The optional plate directory is fetched on opening the desk and versioned per image.
 if(f!=='sw.js'&&f!=='plates.bin')hash.update(f).update(raw);
}
const read=f=>readFileSync('docs/'+f,'utf8');
const dataset=JSON.parse(read('atlas.json'));
{
 const {u,tags,labels,related}=JSON.parse(read('semantic24.json'));
 assert.deepEqual(u,dataset.rows.filter(r=>r.main).map(r=>r.uid));
 assert.equal(u.length,new Set(u).size);
 assert.equal(u.length,tags.length);assert.equal(u.length,related.length);
 const valid=(list,n)=>list.every(i=>Number.isInteger(i)&&i>=0&&i<n);
 const group=(list,i)=>valid(list,u.length)&&!list.includes(i)&&list.length===new Set(list).size&&list.length<=5;
 assert(tags.every(row=>row.length===4&&row.every(ids=>valid(ids,labels.length))));
 assert(related.every(group));
 const idx=new Map(u.map((v,i)=>[v,i])),plates=new Set(readdirSync('docs/plates'));
 for(const t of [2,3]){
  const pack=JSON.parse(read('design24-'+t+'.json'));
  for(const [id,[ids,reason,level,features]] of Object.entries(pack)){
   assert(idx.has(id)&&ids.length>0&&group(ids,idx.get(id))&&typeof reason==='string');
   assert(['hold','partial','strong','checked','ranked'].includes(level));
   assert(features.length===ids.length&&features.every(x=>/^[0-9]{14}$/.test(x)));
   assert([idx.get(id),...ids].every(j=>plates.has(t+u[j]+'.webp')));
  }
 }
}

const boards=JSON.parse(read('boards.js').trim().match(/^const Boards=(.*);$/)[1]);
const drawings=new Set(),lookup=new Map(dataset.rows.map(r=>[r.uid,r]));
// Evidence contains public, per-drawing source URLs only. No archive paths or image bytes.
{
 const graph=JSON.parse(read('drawing-neighbors.json'));
 assert.deepEqual(Object.keys(graph).sort(),['evidence','modes','rows']);
 assert.deepEqual(graph.modes,['overall','site','plan','section','elevation','axon']);
 const known=new Set('2021.rca.ac.uk 2022.rca.ac.uk 2023.rca.ac.uk 2024.rca.ac.uk 2025.rca.ac.uk 2026.rca.ac.uk 228780-espazium-esp.obj.exigo.ch admin.diploma.arc.usi.ch architectureprizecom.s3-us-west-2.amazonaws.com assets.aaschool.ac.uk d10ic2gxw9yhll.cloudfront.net d37vpt3xizf75m.cloudfront.net d3nfach4wyzdk1.cloudfront.net dash.harvard.edu filelist.tudelft.nl foa-media.arch.hku.hk i0.wp.com image.isu.pub images.ctfassets.net images.squarespace-cdn.com livingarchives.epfl.ch media-r2.canadianarchitect.com repository.tudelft.nl storage.googleapis.com t.e7096c671.entry.domains uwaterloo.ca uwspace.uwaterloo.ca works.arch.ethz.ch www.archiprix.nl www.architecturegraduationprojects.com www.baunetz-campus.de www.gsd.harvard.edu www.jia-kanto.org www.nzia.co.nz www.presidentsmedals.com www.shinyoungfoundation.org'.split(' '));
 const pages=new Set('www.archiprix.nl www.jia-kanto.org livingarchives.epfl.ch repository.tudelft.nl uwspace.uwaterloo.ca dash.harvard.edu'.split(' '));
 const used=new Set();
 for(const record of graph.evidence){
  const [kind,source,page,uid]=record,url=new URL(source);
  assert(record.length===4&&Number.isInteger(kind)&&kind>=1&&kind<=5&&lookup.get(uid)?.main);
  assert(url.protocol==='https:'&&known.has(url.host)&&!url.username&&!url.password&&!url.hash);
  assert(!/signature|access.token|api.key|credential|authorization|x-amz-/i.test(source));
  assert(Number.isInteger(page)&&page>=0&&(!page||pages.has(url.hostname)));
  if(/\.pdf\b/i.test(source))assert(page>0||(/\.(?:jpg|jpeg|webp|png)$/i.test(url.pathname)&&['assets.aaschool.ac.uk','works.arch.ethz.ch'].includes(url.hostname)));
 }
 for(const [u,modes] of Object.entries(graph.rows)){
  assert(lookup.get(u)?.main&&modes.length===6&&modes[0].length>0);
  for(const [mode,hits] of modes.entries()){
   const seen=new Set([lookup.get(u).id]);
   assert(hits.length<=10);
   for(const [v,bits,a,b]of hits){
    const other=lookup.get(v),q=graph.evidence[a],r=graph.evidence[b];
    assert(other?.main&&!seen.has(other.id)&&graph.rows[v]&&q[3]===u&&r[3]===v&&q[0]===r[0]);
    assert(Number.isInteger(bits)&&bits>0&&bits<32&&(bits&(1<<(q[0]-1))));
    if(mode)assert(q[0]===mode&&bits===1<<(mode-1));
    seen.add(other.id);used.add(a);used.add(b);
   }
  }
 }
 assert(used.size===graph.evidence.length&&used.size>0);
 console.log(Object.keys(graph.rows).length,'drawing queries,',used.size,'comparison images and pages');
}

// Precomputed cover matches must respect project identity and the displayed evidence.
{
 const images=readFileSync('docs/study-views.bin'),count=images.readUInt32LE(4);
 assert.equal(images.toString('ascii',0,4),'DVA1');
 assert.equal(images.length,8+64*count);
 const data=JSON.parse(read('axes-data.js').trim().match(/^const AxisData=(.*);$/)[1]),keys=Object.keys(data.book);
 const works=Array.from({length:count},(_,i)=>lookup.get(images.readUInt32LE(8+i*4).toString(16).padStart(8,'0')));
 assert.equal(new Set(works).size,count);
 const tags=works.map(r=>{assert(r?.main&&r.cover);return (data.rows[r.uid]?.[0]||[]).map(i=>keys[i])});
 for(let i=0;i<count;i++)for(let mode=0;mode<3;mode++){
  const seen=new Set([works[i].id]);let end=false;
  for(let j=0;j<10;j++){
   const k=images.readUInt16LE(8+4*count+i*60+mode*20+2*j)-1;
   if(k===-1){end=true;continue}
   assert(!end&&k<count&&!seen.has(works[k].id));seen.add(works[k].id);
   if(mode<2)assert(tags[i].some(t=>t[0]==='SO'[mode]&&tags[k].includes(t)));
  }
  if(mode===2)assert(seen.size>1)
 }
}


// Batch remote-drive reads, but preserve the original validation and hash order.
const boardFiles=new Map(),boardNames=readdirSync('docs/boards');
for(let i=0;i<boardNames.length;i+=24)await Promise.all(boardNames.slice(i,i+24).map(async name=>{
 assert(/^[a-f0-9]{8}-[0-9]+[.]webp$/.test(name));
 boardFiles.set('boards/'+name,await readFile('docs/boards/'+name));
}));
for(const [uid,data] of Object.entries(boards)){
 const r=lookup.get(uid);
 assert(['GSD','KIA'].includes(r?.source)&&/^[a-f0-9]{8}$/.test(uid));
 if(data.pending)assert(!r.words&&!r.codes);
 if(data.added)assert(r.main&&(r.source==='GSD'?data.pending&&r.grade==='C':data.note&&data.core&&!data.pending&&['S','A'].includes(r.grade)));
 for(const [url,label] of data.links||[])assert(label&&new URL(url).protocol==='https:');
 for(const [i,[src,title,url]] of (data.plates||[]).entries()){
  assert.equal(src,'boards/'+uid+'-'+(i+1)+'.webp');
  assert(title&&new URL(url).protocol==='https:');
  drawings.add(src);
  const raw=boardFiles.get(src);
  assert.equal(raw.toString('ascii',0,4),'RIFF');
  assert.equal(raw.toString('ascii',8,12),'WEBP');
  assert.equal(raw.readUInt32LE(4)+8,raw.length);
  hash.update(src).update(raw);
 }
}
const waiting=dataset.rows.filter(r=>boards[r.uid]?.added);
assert.equal(new Set(waiting.map(r=>r.id)).size,waiting.length);
assert(waiting.every(r=>dataset.rows.filter(t=>t.id===r.id).length===1));
assert(!read('atlas.js').includes('멘드리시오 제외'));
const kia=dataset.rows.filter(r=>r.source==='KIA');
assert.equal(kia.length,58);
assert.equal(new Set(kia.map(r=>new URL(r.url).searchParams.get('idx'))).size,58);
assert.equal(kia.filter(r=>boards[r.uid].basis==='editor').length,36);
assert.equal(kia.filter(r=>r.main).length,55);
assert.equal(kia.reduce((n,r)=>n+boards[r.uid].plates.length,0),78);
assert(kia.every(r=>r.codes&&r.cover===boards[r.uid].plates[0][0]&&!boards[r.uid].pending));
const panelRead=r=>r.source==='KIA'&&r.main&&!!boards[r.uid].note;
assert.equal(kia.filter(panelRead).length,55);
assert(!read('atlas.js').includes('data-inspire'));
assert.deepEqual(readdirSync('docs/boards').map(f=>'boards/'+f).sort(),[...drawings].sort());
for(const r of dataset.rows)if(r.cover?.startsWith('boards/'))assert(drawings.has(r.cover)&&r.cover.startsWith('boards/'+r.uid+'-'));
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
 assert(panelRead(r)?!dataset.audit.previous[r.uid]:dataset.audit.previous[r.uid]);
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
assert.equal(Object.keys(baseline).length,stageRecords.filter(r=>r.words&&!panelRead(r)).length);
assert.equal(new Set(tested.map(r=>r.uid)).size,180);
for(const r of stageRecords){
 const hint=dataset.audit.titleHints[r.uid];
 if(hint)assert(!r.words&&hint.every(k=>dataset.themes[k]));
 if(!r.words)continue;
 if(!panelRead(r))assert(baseline[r.uid][1].every(t=>dataset.branches[t]));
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
assert.deepEqual(validationCounts(false,true),[845,862,666,20]);
assert.deepEqual(validationCounts(false,false),[890,862,699,18]);
assert.deepEqual(validationCounts(true,true),[1286,1330,766,1]);
assert.deepEqual(validationCounts(true,false),[1094,1330,721,2]);
for(const r of corpus){
 for(const [k,terms] of [...Object.entries(r.evidence),...Object.entries(r.subtags)]){
  if(panelRead(r)){assert(terms.length&&boards[r.uid].note.length>15&&r.codes.includes(boards[r.uid].core));continue}
  const fresh=!baseline[r.uid][+(k.length>1)].includes(k);
  if(!fresh)continue;
  const interval=/^의미 추론 · 본문 (\d+)–(\d+)%$/.exec(terms[0]);
  if(interval)assert(+interval[1]<+interval[2]&&+interval[2]<=100);
  else assert(terms[0]==='세부 담론에서 반영'&&k.length===1&&Object.keys(r.subtags).some(t=>t.startsWith(k)));
 }
}
const {roles,roleCheck}=dataset.audit;
assert.equal(Object.keys(roles).length,stageRecords.filter(r=>r.words&&!panelRead(r)).length);
for(const r of dataset.rows){
 if(!r.words||panelRead(r)){assert(!roles[r.uid]); continue}
 const role=roles[r.uid];
 assert.deepEqual(Object.keys(role).sort(),[...r.codes,...Object.keys(r.subtags)].sort());
 for(const [k,pair] of Object.entries(role)){
  assert(pair.length===2&&pair.every(v=>Number.isInteger(v)&&v>=0&&v<=100));
  assert(role[k[0]][0]>=pair[0]);
 }
}
const fresh=main.filter(r=>roleCheck.labels[r.uid]);
assert.equal(fresh.length,180);
assert.equal(new Set(fresh.map(r=>r.source)).size,roleCheck.sources);
assert(fresh.every(r=>r.words&&review[r.uid]&&!dev.has(r.id)&&!dataset.hold[r.uid]));
for(const [i,[,result]] of roleCheck.results.entries()){
 let n=0,m=0,hits=0;
 for(const r of fresh){
  const l=roleCheck.labels[r.uid],refs=l[['c','s','ct','st'][i]];
  m+=refs.length;
  for(const [k,[imp]] of Object.entries(roles[r.uid])){
   if((k.length>1)!==(i>=2)||(imp>=55)!==(i%2===0))continue;
   n++;if(refs.includes(k))hits++;
  }
 }
 assert.deepEqual(result.slice(0,3),[n,m,hits])
}
const {logic,checks23,counts23}=dataset.audit;
assert.equal(Object.keys(logic).length,643);
assert.equal(Object.keys(checks23).length,143);
assert.equal(Object.values(checks23).filter(v=>v[0]).length,103);
for(const [uid,[axes,why]] of Object.entries(logic))assert(roles[uid]&&why&&!review[uid]&&axes.length===7&&axes.every(k=>k==='-'||dataset.themes[k]||dataset.branches[k]));
for(const [uid,val] of Object.entries(checks23))assert(roles[uid]&&!review[uid]&&val[4]);
assert.deepEqual(counts23,[corpus.filter(r=>r.codes).length,corpus.filter(r=>r.umap).length,new Set(corpus.filter(r=>r.umap).map(r=>Object.keys(r.subtags).sort().join(','))).size]);
assert.equal(pack.toString('ascii',0,4),'DAT1');
const expected=new Set(dataset.rows.filter(r=>r.cover).map(r=>parseInt(r.uid,16)));
pos=8+n*8;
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
{
 const catalog=readFileSync('docs/plates.bin'),files=new Set(readdirSync('docs/plates'));
 assert.equal(catalog.toString('ascii',0,4),'PLT8');
 const regions=Object.entries(JSON.parse(read('regions.json')));
 assert(regions.length>0);
 for(const [id,boxes] of regions){
  assert(files.has(id+'.webp')&&Array.isArray(boxes)&&boxes.length>=2,id);
  for(const box of boxes){
   const [x,y,w,h]=box;
   assert(box.length===4&&box.every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=1000&&y+h<=1000,id)
  }
 }
 console.log('Zoom regions',regions.length,regions.reduce((n,[,boxes])=>n+boxes.length,0));
 assert.equal((catalog.length-4)%9,0);
 let size=0;
 for(let p=4;p<catalog.length;p+=9){
  const t=catalog[p],u=catalog.readUInt32LE(p+1).toString(16).padStart(8,'0'),len=catalog.readUInt32LE(p+5);
  assert(t>=1&&t<=3&&lookup.has(u)&&len>12&&files.delete(t+u+'.webp'),u);
  size+=len
 }
 assert.equal(files.size,0);assert(size<780000000);
 console.log('High resolution drawings',(catalog.length-4)/9,size)
}
const atlasWorks=new Map(dataset.rows.map(r=>[r.uid,r.id]));
for(const t of [2,3]){
 const data=readFileSync('docs/matches'+t+'.bin');
 assert.equal(data.readUInt32LE(0),0x314d4100+t);
 const count=data.readUInt32LE(4);
 assert.equal(data.length,8+16*count);
 const shortlist=new Map();
 for(let i=8;i<data.length;i+=16){
  const ids=[0,4,8,12].map(offset=>data.readUInt32LE(i+offset).toString(16).padStart(8,'0'));
  assert(ids.every(k=>atlasWorks.has(k))&&new Set(ids.map(k=>atlasWorks.get(k))).size===4);
  shortlist.set(ids[0],ids.slice(1))
 }
 assert(shortlist.size===count&&count>0);
 for(const picks of shortlist.values())assert(picks.every(k=>shortlist.has(k)));
 const experiment=JSON.parse(read('explore19-'+t+'.json'));
 const keys=experiment.elements.map(x=>x.id);
 assert(keys.length===5&&new Set(keys).size===5&&keys[0]==='all');
 assert(experiment.elements.every(x=>typeof x.label==='string'&&x.label.trim()));
 const rows=experiment.queries;
 assert(Object.keys(rows).length>count*.9);
 for(const [q,groups] of Object.entries(rows)){
  assert(shortlist.has(q)&&Object.keys(groups).length===keys.length);
  for(const k of keys){
   const ids=groups[k];
   assert(Array.isArray(ids)&&ids.length<=5&&ids.every(uid=>Object.hasOwn(rows,uid)));
   assert(new Set([q,...ids].map(x=>atlasWorks.get(x))).size===ids.length+1);
  }
 }
 const patch20=readFileSync('docs/patch20-'+t+'.bin');
 assert.equal(patch20.readUInt32LE(0),0x20415244);
 assert.equal(patch20.readUInt32LE(4),t);
 const targets20=new Set(Object.keys(rows));
 assert.equal(patch20.readUInt32LE(8),targets20.size);
 let cursor20=12;
 for(let i=0;i<patch20.readUInt32LE(8);i++){
  assert(targets20.delete(patch20.readUInt32LE(cursor20).toString(16).padStart(8,'0')));
  const n=patch20[cursor20+4]; cursor20+=5;
  for(let j=0;j<n;j++,cursor20+=44){
   assert(patch20[cursor20+2]>0&&patch20[cursor20+3]>0);
   assert(patch20[cursor20]+patch20[cursor20+2]<=256&&patch20[cursor20+1]+patch20[cursor20+3]<=256)
  }
 }
 assert(!targets20.size&&cursor20===patch20.length);
 const form=readFileSync('docs/layout'+t+'.bin');
 assert.equal(form.readUInt32LE(0),0x31504c00+t);
 assert.equal(form.readUInt32LE(4),count);
 assert.equal(form.length,8+186*count);
 const remaining=new Set(shortlist.keys());
 let usable=0;
 for(let j=8;j<form.length;j+=186){
  assert(remaining.delete(form.readUInt32LE(j).toString(16).padStart(8,'0')));
  assert((t===2?'LBRUCHGYOPMKTNFDIEX':'TSPWHAVDBMFKGULORX').includes(String.fromCharCode(form[j+4])));
  if(form.subarray(j+5,j+186).some(Boolean))usable++
 }
 assert(!remaining.size&&usable>count*.85);
 const vision=readFileSync('docs/vision'+t+'.bin');
 const ny=t===2?66:65,header=16+4*(373*162+160* (ny+1)+ny);
 assert.equal(vision.readUInt32LE(0),0x16470000+t);
 assert.equal(vision.readUInt32LE(4),count);
 assert.equal(vision.readUInt32LE(8),160);
 assert.equal(vision.readUInt32LE(12),ny);
 assert.equal(vision.length,header+244*count);
 for(let i=16;i<header;i+=4)assert(Number.isFinite(vision.readFloatLE(i)));
 const seenKeys=new Set(shortlist.keys());
 let structural=0;
 for(let i=header;i<vision.length;i+=244){
  assert(seenKeys.delete(vision.readUInt32LE(i).toString(16).padStart(8,'0')));
  if(vision.subarray(i+4,i+196).some(Boolean))structural++
 }
 assert(!seenKeys.size&&structural>=count-1);
 console.log('Geometry and learned projection',t,structural);
 console.log('Drawing shortlist',t,count)
}
const sw=read('sw.js'),ver=hash.digest('hex').slice(0,14);
for(const score of ['orbit.mp3','parallax.mp3'])assert(sw.includes(score)&&read('atlas.js').includes(score)&&readFileSync('docs/'+score).length>100000);
for (const file of ['analytics-share.js','metrics.js','folio.js','folio.css','intent.js','intent.css','library.js','library.css','tour-images.js','boards.js','discover.js','discover.css','axes.js','axes-data.js','axes.css']) assert(sw.includes(file)&&read('index.html').includes(file));
execFileSync(process.execPath,['check-discovery.mjs']);
execFileSync(process.execPath,['check-axes.mjs']);
execFileSync(process.execPath,['check-recommend.mjs']);
execFileSync(process.execPath,['check-lines.cjs']);
execFileSync(process.execPath,['check-spatial.cjs']);
execFileSync(process.execPath,['check-fragments.cjs']);
execFileSync(process.execPath,['check-relations.cjs']);
execFileSync(process.execPath,['check-flow.cjs']);
const next=sw.replace(/diploma-atlas-[a-f0-9]{14}/,'diploma-atlas-'+ver);
assert(next.includes('diploma-atlas-'+ver));
if(process.argv.includes('--update'))writeFileSync('docs/sw.js',next);
else assert.equal(sw,next,'Run node check.mjs --update');
console.log(ids.size,'records,',new Set(dataset.rows.map(r=>r.id)).size,'works, cache',ver);
