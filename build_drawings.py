"""Build drawing-only neighbours. Uses numpy and a private archive outside docs.
python build_drawings.py --data DIR --out docs/drawing-neighbors.json --audit TEMP
DIR contains files.csv, pdf-pages.csv, features.f16, keys.jsonl atlas.json and axes-data.js.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='5'
import numpy as np
import argparse, json, csv, re, time
from pathlib import Path
from urllib.parse import urlsplit
from collections import defaultdict,Counter

MODES=['overall','site','plan','section','elevation','axon']
TYPES=['배치도','평면도','단면도','입면도','액소노메트릭']
def unit(a):
 return a/np.maximum(1e-7,np.linalg.norm(a,axis=-1,keepdims=True))

def load(d):
 by={r['id']:r for r in json.loads((d/'atlas.json').read_text('utf8'))['rows'] if r['main']}
 with (d/'keys.jsonl').open(encoding='utf8') as f:keys=dict(map(json.loads,f))
 F=np.memmap(d/'features.f16',dtype='<f2',mode='r').reshape(-1,523)
 assert len(F)==len(keys)==len(set(keys.values())) and max(keys.values())<len(F)
 grouped=defaultdict(dict); allowed=set();reject=Counter()
 for file in ['files.csv','pdf-pages.csv']:
  with (d/file).open(encoding='utf-8-sig',newline='')as f:
   for row in csv.DictReader(f):
    k=row['작품ID'];sha=row['SHA256'];pg=int(row.get('쪽',0))
    if k not in by or not sha:continue
    if not pg and (row['상태']!='확보' or row['공유 작품 수']!='1'):continue
    if row['도면 종류']=='PDF':allowed.add((k,sha))
    if pg and (k,sha) not in allowed:continue
    if row['도면 종류'] not in TYPES:continue
    typ=TYPES.index(row['도면 종류']);uid=by[k]['uid']
    if '자동'not in row['판단 근거']:reject['uncertain']+=1;continue
    url=row.get('파일 URL')or row['PDF URL'];u=urlsplit(url)
    if u.scheme!='https' or u.username or u.password or not u.hostname or u.fragment or re.search(r'(?i)(signature|access.token|api.key|credential|authorization|x-amz-)',url):reject['url']+=1;continue
    if pg:
     if float(row['검토용 점수차'])<2.35:reject['weak_page']+=1;continue
     key=sha+':'+str(pg);qual=.76+min(.10,float(row['검토용 점수차'])*.015)
    else:
     a,b=sorted((int(row['폭']),int(row['높이'])))
     if a<205 or b<480 or a*6<b:reject['small']+=1;continue
     key=sha;qual=(1. if '일치' in row['판단 근거'] else .91)*min(1,.84+b*.00016)
    i=keys[key]
    # Suppress pages dominated by prose, montages, portraits or photographic views.
    z=np.float32(F[i,512:])
    if not np.isfinite(z).all() or max(z[5],z[6],z[7],z[8],z[10])-z[typ]> (1.55 if pg else 2.6):
     reject['off_type']+=1;continue
    grouped[typ,uid].setdefault(i,(qual,url,pg,key,row['로컬 파일']))
 print('excluded rows',dict(reject),flush=True)
 src={r['uid']:r['source']for r in by.values()}
 data=[];metadata=[];used=set()
 for typ,uid in sorted(grouped):
  g=grouped[typ,uid];inds=list(g)
  raw=unit(np.float32(F[inds,:512]))
  sims=raw@raw.T
  central=sims.mean(1)
  rank=np.array([g[i][0]for i in inds])+.35*central
  keep=[]
  for _ in range(min(3,len(inds))):
   # Prefer good representatives and avoid including repeated crops or near-identical pages.
   if keep:
    mx=sims[:,keep].max(1)
    merit=np.where(mx>.973,-1,rank+.17*(1-mx))
   else:merit=rank
   j=int(merit.argmax())
   if merit[j]<0:break
   keep.append(j);i=inds[j];q,url,pg,key,local=g[i]
   if i in used:raise ValueError('shared feature row')
   used.add(i);data.append(i);metadata.append((uid,typ,src[uid],q,url,pg,key,local))
 return unit(np.float32(F[data,:512])),metadata

def fit(raw,meta):
 uid,types,src,quality,*_=zip(*meta)
 users,idx=np.unique(uid,return_inverse=True)
 idx=idx.reshape(-1)
 t=np.array(types);source=np.array(src);Z=np.zeros_like(raw)
 # Learn a style correction for each drawing family and institution, shrunk for small samples.
 for j in range(5):
  m=t==j
  if not m.any():continue
  Z[m]=raw[m]-raw[m].mean(0)
  for s in np.unique(source[m]):
   a=m&(source==s)
   Z[a]-=Z[a].mean(0)*a.sum()/(a.sum()+45)
 Rc=unit(Z)
 Z=Rc
 # Partial whitening reduces recurrent drawing and sheet conventions.
 e,V=np.linalg.eigh(Z.T@Z/len(Z))
 X=unit((Z@V)*np.maximum(e+.0014,1e-6)**(-.27))
 # Estimate shared directions from different drawing types in the same work.
 P=np.zeros((len(users),5,X.shape[1]),dtype='f')
 np.add.at(P,(idx,t),X)
 P=unit(P)
 mask=(P*P).sum(-1)>.1
 q=mask.sum(1);pairs=q>=2
 Y=P[pairs]/np.sqrt((q[pairs]*(q[pairs]-1))[:,None,None]).astype('f')
 H=Y.sum(1);Y=Y.reshape(-1,X.shape[1])
 cov=H.T@H-Y.T@Y
 e,B=np.linalg.eigh(cov)
 weights=np.sqrt(np.maximum(0,e)/(np.maximum(0,e)+2))
 shared=unit((X@B)*weights)
 print('cross-view fit',int(pairs.sum()),'projects',len(users),'images',len(X),flush=True)
 return unit(np.hstack([raw, Rc*.19, X*.08, shared*.12])),users,idx,t,np.float32(quality),mask

def similarity(raw,X,idx,locs,quality):
 # Each family uses its own scale and local background. Compare up to nine drawing pairs.
 u,first,count=np.unique(idx[locs],return_index=True,return_counts=True)
 n=len(u);N=len(locs);assert max(count)<=3 and np.all(np.diff(idx[locs])>=0)
 a=raw[locs];b=X[locs];q=quality[locs]
 visual=np.empty((n,n),'f');match=np.empty_like(visual);best=np.zeros((n,n),'u1')
 for start in range(0,n,72):
  end=min(n,start+72);s=slice(first[start],first[end]if end<n else N)
  old=a[s]@a.T;z=b[s]@b.T
  # Exclude near-duplicate files across different registered works.
  dup=old>.994
  old[dup]=-5;z[dup]=-5
  z+=.018*(q[None,:]+q[s,None]-2)
  visual[start:end]=np.maximum.reduceat(np.maximum.reduceat(old,first,axis=1),first[start:end]-first[start])
  out=match[start:end];out.fill(-5)
  for i in range(max(count)):
   for j in range(max(count)):
    sub=z[np.minimum(first[start:end]-first[start]+i,len(z)-1)[:,None],np.minimum(first+j,N-1)]
    mask=(count[start:end,None]>i)&(count[None,:]>j)&(sub>out)
    best[start:end][mask]=3*i+j
    out[mask]=sub[mask]
 np.fill_diagonal(match,-5);np.fill_diagonal(visual,-5)
 # Correct the advantage of pages with many available comparisons and generic high-scoring hubs.
 bias=.002*np.log(count.astype('f'))
 match-=bias[:,None]+bias[None,:]
 top=np.partition(match,n-35,axis=1)[:,-35:].mean(1)
 match-=.065*(top[:,None]+top[None,:])
 for r in (match,visual):
  # Robust type-relative score. Only the ranking is exported.
  sample=r[::3,::3];med=np.median(sample);mad=np.median(abs(sample-med))
  r-=med;r/=max(.0001,1.4826*mad)
 return u,first,count,match,visual,best

def build(data,output,audit):
 raw,meta=load(data)
 X,users,idx,t,q,presence=fit(raw,meta)
 n=len(users);flags=(presence@(1<<np.arange(5))).astype('i')
 sources=np.array([nextrow[2]for nextrow in meta])
 owner=sources[np.unique(idx,return_index=True)[1]]
 # Supplement visual proximity with shared spatial/operation tags only inside a visual shortlist.
 book=json.loads((data/'axes-data.js').read_text('utf8').split('=',1)[1].strip(' ;\n'))
 codes=list(book['book'])
 def tags(prefix):
  z=np.zeros((n,len(codes)),dtype='f')
  for j,u in enumerate(users):z[j,book['rows'].get(u,[[]])[0]]=1
  z=z[:,[i for i,c in enumerate(codes) if c.startswith(prefix)]]
  return unit(z*np.sqrt(np.log((n+1)/(1+z.sum(0)))))
 space,ops=tags('S'),tags('O')
 rows={k:[[] for _ in MODES] for k in users};evidence=[];emap={};details=[];mats=[]
 def evidence_id(i):
  if i not in emap:
   m=meta[i]
   emap[i]=len(evidence);evidence.append([int(m[1]+1),m[4],m[5],str(m[0])])
   details.append([m[0],m[6],m[7]])
  return emap[i]
 def pair(x,y,k,visual):
  rev,locs,first,best=mats[k][:4]
  a,b=rev[x],rev[y];assert min(a,b)>=0
  if visual:
   aa=locs[first[a]:first[a]+mats[k][7][a]];bb=locs[first[b]:first[b]+mats[k][7][b]]
   sims=raw[aa]@raw[bb].T
   sims[sims>.994]=-5
   i,j=divmod(int(sims.argmax()),len(bb))
  else:i,j=divmod(int(best[a,b]),3)
  return evidence_id(locs[first[a]+i]),evidence_id(locs[first[b]+j])
 def rank(values):
  a=np.argpartition(-values,9)[:10]
  return a[np.lexsort((a,-values[a]))]
 logs=[[],[]]
 def output_query(mode,x,ids,score,old,count,winner):
  if mode==0:
   shortlist=np.argpartition(-score,47)[:48]
   a=ids[shortlist]
   bonus=.67*(space[a]@space[x])+.44*(ops[a]@ops[x])
   score=score.copy()
   score[shortlist]+=bonus
  else:
   # Per-type searches preserve the strongest visual pair, without text-based reranking.
   score=old
  for number,values in enumerate([old,score]):
   picked=rank(values)
   chosen=[j for j in picked if values[j]>-4.5]
   logs[number].append('\t'.join([MODES[mode],users[x],' '.join(users[ids[j]]for j in chosen),str(count)]))
   if number==0:continue
   for j in chosen:
    y=ids[j];k=mode-1 if mode else winner[j]
    common=1<<k if mode else flags[x]&flags[y]
    assert x!=y and int(common)>0
    a,b=pair(x,y,k,mode!=0)
    rows[users[x]][mode].append([str(users[y]),int(common),a,b])
 start=time.time()
 for k in range(5):
  locs=np.where(t==k)[0]
  u,first,count,match,old,best=similarity(raw,X,idx,locs,q)
  rev=np.full(n,-1,'i');rev[u]=np.arange(len(u))
  mats.append((rev,locs,first,best,u,match,old,count))
  match-=.055*(owner[u,None]==owner[None,u])
  for j,x in enumerate(u):output_query(k+1,x,u,match[j],old[j],count[j],None)
  print(MODES[k+1],len(u),len(locs),round(time.time()-start,1),flush=True)
 counts=np.bincount(idx);ids=np.arange(n)
 for x in ids:
  scores=np.full((5,n),-100.,'f');old=np.full(n,-100.,'f')
  for k in np.flatnonzero(presence[x]):
   rev,_,_,_,u,m,v,_=mats[k];scores[k,u]=m[rev[x]];old[u]=np.maximum(old[u],v[rev[x]])
  winner=scores.argmax(0)
  top=scores[winner,ids]
  # One strong view is primary. Additional similar views corroborate the lead.
  weight=np.maximum(scores-1.25,0).sum(0)-np.maximum(top-1.25,0)
  # Capped corroboration from other drawing families. Never count the best twice.
  # A moderate supporting view matters too, while the strongest remains primary.
  extra=np.maximum(scores,0).sum(0)-np.maximum(top,0)
  score=top+.36*np.minimum(weight,6)+.12*np.minimum(extra,2)
  output_query(0,x,ids,score,old,counts[x],winner)
 output.parent.mkdir(exist_ok=True,parents=True)
 payload={'modes':MODES,'rows':rows,'evidence':evidence}
 output.write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':')),'utf8')
 if audit:
  audit.mkdir(exist_ok=True,parents=True)
  for k,file in enumerate(('raw.tsv','model.tsv')):
   (audit/file).write_text('mode\tquery\tneighbors\tcount\n'+'\n'.join(logs[k])+'\n','utf8')
  (audit/'private-evidence.json').write_text(json.dumps(details,ensure_ascii=False),'utf8')
  (audit/'drawings-used.tsv').write_text('uid\tmode\tkey\n'+'\n'.join(f'{x[0]}\t{MODES[x[1]+1]}\t{x[6]}' for x in meta),'utf8')
 print('evidence',len(evidence),'output',output.stat().st_size,'duration',round(time.time()-start,2),flush=True)

if __name__=='__main__':
 ap=argparse.ArgumentParser()
 ap.add_argument('--data',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--audit',type=Path)
 a=ap.parse_args();build(a.data,a.out,a.audit)

