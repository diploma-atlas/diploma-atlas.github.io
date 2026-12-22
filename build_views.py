"""Rebuild the Diploma Atlas visual neighbour index.

Run python build_views.py path/to/model.onnx and then node check.mjs --update.
Requires numpy, Pillow and onnxruntime (or onnxruntime-directml).
Model https://huggingface.co/onnx-community/dinov2-small/resolve/8b1f705a3a7f6f062f6bdd21986c1583d3ef105d/onnx/model.onnx
The model stays outside docs. Only public cover IDs and neighbour ranks are exported.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='3'
import hashlib,sys,io,json,struct
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image
docs=Path(__file__).parent/'docs'
by={d['uid']:d for d in json.loads((docs/'atlas.json').read_text('utf8'))['rows'] if d['main']}
def extract(path):
 if hashlib.sha256(path.read_bytes()).hexdigest()!='f22797eabf810a75e41de68d378541ebea372122b25c4ce3ef25ff618250c20a':
  raise ValueError("Use the listed DINOv2 small ONNX model")
 so=ort.SessionOptions()
 so.intra_op_num_threads=5
 so.enable_mem_pattern=False
 providers=[k for k in ['DmlExecutionProvider','CPUExecutionProvider'] if k in ort.get_available_providers()]
 s=ort.InferenceSession(str(path),sess_options=so,providers=providers)
 raw=(docs/'previews.bin').read_bytes()
 n=struct.unpack_from('<I',raw,4)[0];start=8+8*n
 avg=np.float32([.485,.456,.406]);std=np.float32([.229,.224,.225])
 seen=set();ids=[];vec=[];batch=[];B=32
 def flush():
  if not batch:return
  inp=np.stack(batch+[batch[0]]*(B-len(batch)))
  a=s.run(None,{s.get_inputs()[0].name:inp})[0]
  vec.append(a[:len(batch),0].copy())
  batch.clear()
 for i in range(n):
  u,l=struct.unpack_from('<II',raw,8+i*8);u='%08x'%u
  data=raw[start:start+l];start+=l
  if u not in by or not by[u].get('cover'):continue
  im=Image.open(io.BytesIO(data)).convert('RGB')
  digest=hashlib.sha256(im.tobytes()).digest()
  if digest in seen:continue
  seen.add(digest);ids.append(u)
  # Preserve aspect ratio without cutting off the perimeter of a drawing.
  w,h=im.size;d=max(w,h);size=(max(1,round(224*w/d)),max(1,round(224*h/d)))
  im=im.resize(size,Image.Resampling.BICUBIC)
  x=(224-size[0])//2;y=(224-size[1])//2
  a=(np.asarray(im,dtype='f')/255-avg)/std
  batch.append(np.pad(a,((y,224-size[1]-y),(x,224-size[0]-x),(0,0)),mode="edge").transpose(2,0,1))
  if len(batch)==B:flush()
 flush()
 return ids,np.vstack(vec)
def main():
 if len(sys.argv)!=2:raise SystemExit('python build_views.py path/to/model.onnx')
 ids,F=extract(Path(sys.argv[1]))
 src=np.array([by[u]['source'] for u in ids])
 book=json.loads((docs/'axes-data.js').read_text('utf8').split('=',1)[1].strip(' ;\n'))
 N=len(ids)
 def unit(v):return v/np.maximum(1e-8,np.linalg.norm(v,axis=1,keepdims=True))

 assert F.shape==(N,384) and np.isfinite(F).all() and N<65535
 # Remove the corpus mean. Shrink source-specific corrections on small collections.
 def clean(z,group):
  x=z-z.mean(0)
  x0=x.copy()
  for s in np.unique(group):
   mask=group==s;n=mask.sum()
   x[mask]-=x0[mask].mean(0)*n/(n+70)
  return unit(x)
 X=clean(F,src)
 def make_axis(prefix):
  keys=list(book['book'])
  a=np.zeros((N,len(keys)),dtype='f')
  for i,u in enumerate(ids):a[i,book['rows'].get(u,[[]])[0]]=1
  a=a[:,[j for j,k in enumerate(keys) if k.startswith(prefix)]]
  return unit(a*np.sqrt(np.log((N+1)/(1+a.sum(0)))))
 S,O,P=[make_axis(k) for k in 'SOP']
 def build():
  out=np.zeros((N,3,10),dtype='<u2')
  for k in range(0,N,128):
   sl=slice(k,k+128)
   visual=X[sl]@X.T
   # Exclude the reference and visually nearly identical uploads.
   visual[visual>.987]=-2
   sims=[q[sl]@q.T for q in (S,O,P)]
   for a in [0,1,2]:
    # Spatial / intervention modes require a shared label. These are ranking
    # heuristics, not calibrated probabilities. Mode 2 uses only the image.
    if a==2:score=visual
    else:
     score=.54*visual+.29*sims[a]+.13*sims[1-a]+.04*sims[2]
     score[(sims[a]<=0)|(visual<.10)]=-2
    idx=np.argpartition(-score,10,axis=1)[:,:10]
    ii=np.arange(len(idx))[:,None]
    top=idx[ii,np.argsort(-score[ii,idx],axis=1)]
    out[sl,a]=np.where(score[ii,top]>-1,top+1,0)
  with (docs/'study-views.bin').open('wb')as f:
   f.write(struct.pack('<4sI',b'DVA1',N))
   f.write(np.array([int(i,16) for i in ids],dtype='<u4').tobytes())
   f.write(out.tobytes())
  print('coverage',[int((out[:,a,0]>0).sum()) for a in range(3)],'union',int((out[:,:2,0]>0).any(axis=1).sum()))
  print('very short',[(int((m[:,0]>0).sum()),int((m[:,9]>0).sum())) for m in out.transpose(1,0,2)])
  return out
 build()

if __name__=='__main__':main()
