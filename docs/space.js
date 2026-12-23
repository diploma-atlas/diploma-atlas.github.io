// Approximate drawing topology at two ink thresholds. These signals describe
// negative space and line continuity in the raster, not rooms or navigable paths.
const SpaceShape=(()=>{
 const dim=32,N=48,S=N+2,L=S*S,area=N*N,ends=[0,4,8,12,16];
 const weights=[.28,.31,.19,.22];
 const names=['선의 연결과 분산','둘러싸인 여백','중앙과 주변 여백','수평·수직 연속성'];
 const cardinal=[1,-1,S,-S],around=cardinal.concat([S+1,S-1,1-S,-1-S]);
 function describe(g,w,h,type){
  if(!g||g.length!==w*h||!(w>=1&&h>=1))throw Error('도면 크기를 확인해 주세요.');
  const hist=new Uint32Array(256),out=Array(dim).fill(0);
  for(let i=0;i<g.length;i++)hist[g[i]]++;
  function quantile(p){
   let target=g.length*p;
   for(let i=0;i<256;i++)if((target-=hist[i])<=0)return i;
   return 255;
  }
  const bg=quantile(.88),range=bg-quantile(.012);
  if(range<4)return out;
  const floor=bg-range*.30, xs=new Uint32Array(w),ys=new Uint32Array(h);
  let ink=0;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(g[i]<=floor){
   xs[x]++;ys[y]++;ink++;
  }
  if(!ink)return out;
  function crop(a){
   let l=0,r=a.length-1,u=0,v=0;
   while(l<r&&(u+=a[l])<ink*.006)l++;
   while(r>l&&(v+=a[r])<ink*.006)r--;
   return [l,r+1-l]
  }
  const [x0,width]=crop(xs),[y0,height]=crop(ys);
  // Normalise the ink extents. Use peak darkness so a fine wall survives reduction.
  const peak=new Uint8Array(L),state=new Uint8Array(L),queue=new Uint16Array(area);
  for(let y=0;y<N;y++){
   const y1=y0+Math.floor(y*height/N),y2=y0+Math.max(Math.floor(y*height/N)+1,Math.floor((y+1)*height/N));
   for(let x=0;x<N;x++){
    const x1=x0+Math.floor(x*width/N),x2=x0+Math.max(Math.floor(x*width/N)+1,Math.floor((x+1)*width/N));
    let min=255;
    for(let yy=y1;yy<y2;yy++)for(let xx=x1;xx<x2;xx++)if(g[yy*w+xx]<min)min=g[yy*w+xx];
    peak[(y+1)*S+x+1]=min
   }
  }
  for(let b=0;b<2;b++){
   const t=bg-range*(b ? .38 : .72),o=b*16;
   state.fill(3);
   let black=0,mid=0,rim=0;
   for(let y=1;y<=N;y++)for(let x=1;x<=N;x++){
    const i=y*S+x, k=state[i]=peak[i]<=t?1:0;
    black+=k;
    if(x>16&&x<=32&&y>16&&y<=32)mid+=k;
    if(x<=6||x>42||y<=6||y>42)rim+=k
   }
   // Count meaningful components of 8-connected ink and 4-connected paper.
   let largest=0,second=0,masses=0,holes=0,court=0,inside=0,center=0,centrality=0;
   for(let i=S+1;i<L-S-1;i++){
    const color=state[i];
    if(color>1)continue;
    state[i]=2;queue[0]=i;
    let end=1,edge=false,ax=0,ay=0,cm=0;
    const moves=color?around:cardinal;
    for(let k=0;k<end;k++){
     const j=queue[k],x=j%S,y=(j/S)|0;
     if(!color){
      if(x===1||y===1||x===N||y===N)edge=true;
      if(x>16&&x<=32&&y>16&&y<=32)cm++;
      ax+=x;ay+=y
     }
     for(let f=0;f<moves.length;f++){
      const a=j+moves[f];
      if(state[a]===color){state[a]=2;queue[end++]=a}
     }
    }
    if(color){
     if(end>=Math.max(8,black*.025))masses++;
     if(end>largest){second=largest;largest=end}else if(end>second)second=end;
    }else if(!edge&&end>=6){
     holes++;inside+=end;center+=cm;
     if(end>court){
      court=end;
      centrality=(1-Math.hypot(ax/end-24.5,ay/end-24.5)/34)*Math.min(1,end/90);
     }
    }
   }
   out[o]=largest/(black||1);out[o+1]=second/(largest||1);
   out[o+2]=Math.min(1,Math.log1p(masses)/Math.log(13));
   out[o+3]=black/area;
   out[o+4]=Math.min(1,Math.log1p(holes)/Math.log(25));
   out[o+5]=Math.sqrt(inside/area);out[o+6]=Math.sqrt(court/area);
   out[o+7]=centrality;
   out[o+8]=center/256;out[o+9]=mid/256;out[o+10]=rim/1008;
   out[o+11]=.5+.5*(rim/1008-mid/256);
   // Fraction of spanning rows/columns and average longest continuous ink run.
   for(let axis=0;axis<=1;axis++){
    let strength=0,count=0;
    for(let line=1;line<=N;line++){
     let run=0,max=0;
     for(let a=1;a<=N;a++){
      const i=axis?a*S+line:line*S+a;
      run=peak[i]<=t?run+1:0;
      if(run>max)max=run;
     }
     strength+=max;if(max>=N*.60)count++;
    }
    out[o+12+axis]=strength/area;out[o+14+axis]=Math.sqrt(count/N)
   }
   if(type!==3)for(let i=o+12;i<o+16;i+=2){
    if(out[i]>out[i+1]){const tmp=out[i];out[i]=out[i+1];out[i+1]=tmp}
   }
  }
  return out
 }
 function distance(a,b,parts){
  let s=0;
  for(let k=0;k<4;k++){
   let v=0;
   for(let i=ends[k];i<ends[k+1];i++)v+=Math.abs(a[i]-b[i])+Math.abs(a[i+16]-b[i+16]);
   if(parts)parts.push(v/8);
   s+=weights[k]*v/8
  }
  return s
 }
 return {dim,describe,distance,names}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SpaceShape;
