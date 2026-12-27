// Drawing-space geometry only. Results are candidate regions, not semantic labels.
(function () {
  'use strict';
  const {min, max, abs, round} = Math;
  function detect(gray, w, h, t) {
    const n = w*h, size = max(w,h);
    if ((t !== 2 && t !== 3) || min(w,h) < 12 || gray.length < n) return [];
    const histogram = new Uint32Array(256);
    for (let i=0; i<n; i++) histogram[gray[i]]++;
    let visible=0;
    for (let v=0; v<235; v++) visible+=histogram[v];
    if (visible < 20) return [];
    let dark=0, count=histogram[0];
    while (count < visible*.13) count+=histogram[++dark];
    const threshold=min(222,round(155+dark*.43));
    const ink=new Uint8Array(n), seen=new Uint8Array(n), queue=new Int32Array(n);
    for (let i=0; i<n; i++) ink[i]=+(gray[i]<threshold);

    const walls=[], rooms=[], dots=[], stairs=[], cores=[];
    function rect(x,y,a,b,score) { return {x,y,a,b,score}; }
    // Flood both ink and paper. Edge-connected paper is exterior space.
    for (let i=0; i<n; i++) {
      if (seen[i]) continue;
      let head=0, tail=1, x0=w, y0=h, x1=0, y1=0, sum=0;
      queue[0]=i; seen[i]=1;
      const color=ink[i];
      while (head<tail) {
        const j=queue[head++], x=j%w, y=(j/w)|0;
        x0=min(x0,x); x1=max(x1,x); y0=min(y0,y); y1=max(y1,y);
        sum+=gray[j];
        if (x && !seen[j-1] && ink[j-1]===color) { seen[j-1]=1; queue[tail++]=j-1; }
        if (x+1<w && !seen[j+1] && ink[j+1]===color) { seen[j+1]=1; queue[tail++]=j+1; }
        if (y && !seen[j-w] && ink[j-w]===color) { seen[j-w]=1; queue[tail++]=j-w; }
        if (y+1<h && !seen[j+w] && ink[j+w]===color) { seen[j+w]=1; queue[tail++]=j+w; }
      }
      const a=x1-x0+1, b=y1-y0+1, small=min(a,b), large=max(a,b), fill=tail/(a*b);
      if (!color && t===2 && x0 && y0 && x1<w-1 && y1<h-1 &&
          small>=max(5,size*.019) && large<=small*5 && fill>.47 &&
          tail>=max(45,size*size*.00075) && a*b<n*.22) {
        rooms.push(rect(x0,y0,a,b,tail*fill));
      } else if (color && t===2 && small>=2 && large<=max(5,size*.033) &&
          large<=small*1.55 && fill>=.74 && sum/tail<min(166,dark+78)) {
        dots.push(rect(x0,y0,a,b,tail*(255-sum/tail)));
      }
    }
    // Require multiple comparable solids sharing an axis, excluding tight text clusters.
    const byScore=(a,b)=>b.score-a.score;
    const columns=[];
    dots.sort(byScore);
    dots.length=min(420,dots.length);
    for (const p of dots) {
      let row=0,col=0,near=0;
      for (const q of dots) {
        if (q===p) continue;
        const dx=abs(q.x-p.x+(q.a-p.a)/2), dy=abs(q.y-p.y+(q.b-p.b)/2);
        if (max(dx,dy)<max(6,p.a*2)) { near++; continue; }
        if (abs(q.a-p.a)>1 || abs(q.b-p.b)>1 || min(q.score,p.score)<max(q.score,p.score)*.48) continue;
        if (dx<=1.5) col++;
        if (dy<=1.5) row++;
      }
      if (near===0 && row+col>=2) columns.push(p);
    }

    // Search both axes for continuous strokes and evenly spaced, aligned tread ends.
    function scan(vertical) {
      const len=vertical?h:w, lines=vertical?w:h, step=vertical?w:1, stride=vertical?1:w;
      const runs=Array.from({length:lines},()=>[]);
      const make=(x,y,a,b,s)=>vertical ? rect(y,x,b,a,s) : rect(x,y,a,b,s);
      for (let y=0;y<lines;y++) {
        const base=y*stride;
        for (let x=0;x<len;) {
          if (!ink[base+x*step]) { x++; continue; }
          const start=x;
          let sum=0;
          while (x<len && ink[base+x*step]) sum+=255-gray[base+(x++)*step];
          const a=x-start;
          if (a>=max(5,size*.013) && a<=max(22,size*.108)) runs[y].push({start,a});
          if (a<max(12,size*.052) || a>len*.96 || y<1 || y>=lines-1) continue;
          let low=y, high=y;
          for (const dir of [-1,1]) {
            for (let r=y+dir; r>=0 && r<lines; r+=dir) {
              let overlap=0;
              for (let j=start;j<x;j++) overlap+=ink[r*stride+j*step];
              if (overlap<a*.77) break;
              if (dir<0) low=r; else high=r;
              if (high-low>10) break;
            }
          }
          const width=high-low+1;
          if (width>min(11,a*.22) || (width===1 && (a<size*.09 || sum/a<max(65,170-dark*.5)))) continue;
          walls.push(make(start,low,a,width,sum*min(3,width)));
        }
      }
      function aligned(y,p) {
        if (y>=lines) return false;
        for (const q of runs[y]) {
          if (q.start>p.start+2) break;
          if (abs(q.start-p.start)<=2 && abs(q.a-p.a)<=max(2,p.a*.2)) return true;
        }
        return false;
      }
      for (let y=0;y<lines;y++) for (const p of runs[y]) {
        if (y && aligned(y-1,p)) continue;
        for (let gap=2;gap<=min(8,p.a*.65);gap++) {
          let last=y, steps=1;
          for (let k=1;k<18;k++) {
            let next=y+k*gap;
            if (!aligned(next,p)) {
              if (gap>=3 && aligned(next-1,p)) next--;
              else if (aligned(next+1,p)) next++;
              else break;
            }
            if (next-last<2) break;
            let white=0;
            for (let j=p.start;j<p.start+p.a;j++) white+=1-ink[(last+1)*stride+j*step];
            if (white<p.a*.38) break;
            last=next; steps++;
          }
          if (steps>=5 && last-y<=p.a*4.5 && last-y>=p.a*.42)
            stairs.push(make(p.start,y,p.a,last-y+1,steps*p.a));
        }
      }
    }
    scan(false); scan(true);
    const output=[];
    function emit(kind,list) {
      const kept=[];
      outer: for (const p of list.sort(byScore)) {
        for (const q of kept) {
          const a=min(p.x+p.a,q.x+q.a)-max(p.x,q.x), b=min(p.y+p.b,q.y+q.b)-max(p.y,q.y);
          if (a>0 && b>0 && a*b>=.62*min(p.a*p.b,q.a*q.b)) continue outer;
        }
        kept.push(p);
        output.push({kind,box:[p.x/w,p.y/h,p.a/w,p.b/h]});
        if (kept.length===50) break;
      }
      return kept;
    }
    emit('wall',walls); emit('room',rooms); emit('column',columns);
    const flights=emit('stair',stairs);
    // A core needs a flight next to a compact enclosed space or another flight.
    if (t===2) for (const p of flights) {
      for (const q of flights.concat(rooms)) {
        if (p===q || q.a*q.b>p.a*p.b*4 || q.a*q.b<p.a*p.b*.3) continue;
        const x=min(p.x,q.x), y=min(p.y,q.y);
        const a=max(p.x+p.a,q.x+q.a)-x, b=max(p.y+p.b,q.y+q.b)-y;
        if (max(a,b)>size*.22 || max(a,b)>min(a,b)*3 || a*b>(p.a*p.b+q.a*q.b)*1.65) continue;
        if (a<p.a+q.a-2 && b<p.b+q.b-2) continue;
        cores.push(rect(x,y,a,b,p.score*(p.a*p.b+q.a*q.b)/(a*b)));
      }
    }
    emit('core',cores);
    return output;
  }
  globalThis.AtlasParts20={detect};
})();
