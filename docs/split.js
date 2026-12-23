// Conservative XY cuts on visible ink. A box is a candidate crop, not a drawing type.
(function(root){
 'use strict';
 function regions(gray,w,h){
  if(!gray||!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<24||gray.length!==w*h)return [];
  const hist=new Uint32Array(256);
  for(let i=0;i<gray.length;i++)hist[gray[i]]++;
  function level(t){
   let sum=0;
   for(let i=0;i<256;i++)if((sum+=hist[i])>=t*gray.length)return i;
   return 255
  }
  const bg=level(.91),range=bg-level(.01);
  if(bg<212||range<9)return [];
  const threshold=bg-Math.max(7,Math.min(36,range*.18));
  const mask=new Uint8Array(w*h);
  for(let i=0;i<gray.length;i++)mask[i]=gray[i]<threshold?1:0;

  // Trim near-empty margins. Ignore isolated specks but keep fine outlines.
  const scale=Math.min(w,h);
  function bounds(x,y,right,bottom){
   const xs=new Uint32Array(right-x),ys=new Uint32Array(bottom-y);
   let mass=0;
   for(let j=y;j<bottom;j++)for(let i=x;i<right;i++)if(mask[j*w+i]){
    xs[i-x]++;ys[j-y]++;mass++
   }
   if(mass<Math.max(20,w*h*.001))return null;
   function trim(a,first){
    let i=first?0:a.length-1,count=0;
    while((count+=a[i])<mass*.002)i+=first?1:-1;
    return i
   }
   const l=trim(xs,true),r=trim(xs,false)+1,t=trim(ys,true),b=trim(ys,false)+1;
   const width=r-l,height=b-t;
   if(Math.min(width,height)<Math.max(9,scale*.083)||Math.max(width,height)<scale*.16||
      Math.max(width/height,height/width)>7||mass>width*height*.89)return null;
   return {x:x+l,y:y+t,w:width,h:height,mass,xs:xs.subarray(l,r),ys:ys.subarray(t,b)}
  }

  const sheet=bounds(0,0,w,h);
  if(!sheet)return [];
  function cut(box){
   let best=null;
   const {x,y,w:width,h:height,mass}=box;
   for(const alongX of [true,false]){
    const a=alongX?box.xs:box.ys;
    const minGap=Math.max(3,Math.ceil(a.length*.037),Math.ceil(scale*.019));
    const noise=Math.min(Math.floor((alongX?height:width)/135),Math.floor(.05*mass/a.length));
    let left=0;
    for(let i=0;i<a.length;){
     if(a[i]>noise){left+=a[i++];continue}
     const start=i;
     while(i<a.length&&a[i]<=noise){left+=a[i++]}
     const gap=i-start,f=left/mass;
     if(gap<minGap||f<.145||f>.855)continue;
     const mid=start+(gap>>1);
     const first=bounds(x,y,x+(alongX?mid:width),y+(alongX?height:mid));
     const last=bounds(x+(alongX?mid:0),y+(alongX?0:mid),x+width,y+height);
     if(!first||!last||Math.min(first.mass,last.mass)<sheet.mass*.065)continue;
     const overlap=alongX?Math.min(first.y+first.h,last.y+last.h)-Math.max(first.y,last.y):
                             Math.min(first.x+first.w,last.x+last.w)-Math.max(first.x,last.x);
     const short=alongX?Math.min(first.h,last.h):Math.min(first.w,last.w);
     if(overlap<short*.25&&gap<minGap*2)continue;
     const score=(gap/minGap)*Math.sqrt(4*f*(1-f));
     if(!best||score>best.score)best={first,last,score}
    }
   }
   return best
  }
  const pieces=[sheet];
  for(let n=1;n<6;n++){
   let best=null,index=-1;
   pieces.forEach((part,i)=>{
    if(part.cut===undefined)part.cut=cut(part);
    if(part.cut&&(!best||part.cut.score>best.score)){best=part.cut;index=i}
   });
   if(!best)break;
   pieces.splice(index,1,best.first,best.last)
  }
  if(pieces.length===1)return [];
  const pad=Math.max(1,Math.floor(scale*.008));
  return pieces.sort((a,b)=>a.y-b.y||a.x-b.x).map(box=>{
   const x=Math.max(0,box.x-pad),y=Math.max(0,box.y-pad);
   return {x,y,w:Math.min(w,box.x+box.w+pad)-x,h:Math.min(h,box.y+box.h+pad)-y}
  })
 }
 const api={regions};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PlateSplit=api;
})(globalThis);
