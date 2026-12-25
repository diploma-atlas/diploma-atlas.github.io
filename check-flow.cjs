const assert=require('node:assert/strict'),fs=require('fs');
const G=require('./docs/flow.js');
function example(open,entry=false,offset=0){
 const im=new Uint8Array(65536).fill(255);
 for(let y=36;y<=182;y++)for(let x=30;x<=216;x++){
  const divider=x===92||x===154;
  if(y===36||y===182||x===30||x===216||divider)im[(y+offset)*256+x]=0;
  if(open&&divider&&y>=74&&y<=81||entry&&x===30&&y>=85&&y<=93)im[(y+offset)*256+x]=255
 }
 return im
}
assert.equal(G.extract(example(false)),null);
assert.equal(G.extract(new Uint8Array(65536).fill(255)),null);
assert.equal(G.extract(new Uint8Array(65536)),null);
const a=G.extract(example(true,true));
assert.equal(a.nodes.length,3);assert.equal(a.edges.length,2);
assert.equal(a.nodes.filter(n=>n[3]&2).length,1);
const x=G.profile(a);
assert.equal(x.access,3);
assert.equal(G.distance(x,G.profile(G.extract(example(true,true,11)))),0);
const turn=new Uint8Array(65536);
example(true,true).forEach((v,i)=>{turn[(i%256)*256+255-(i>>8)]=v});
assert.equal(G.distance(x,G.profile(G.extract(turn))),0);
const cycle=G.profile({...a,edges:a.edges.concat([[0,2,1,2]])});
assert(G.distance(x,cycle)>.05);
const binary=G.pack([['00000000',a],['ffffffff',null]]);
const mini={items:[{},{}]};mini.map=new Map([['00000000',mini.items[0]],['ffffffff',mini.items[1]]]);
G.attach(mini,binary.buffer);
assert.equal(G.distance(x,mini.items[0].flow),0);
assert.equal(mini.items[1].flow,null);
assert.throws(()=>G.attach(mini,binary.slice(0,-2).buffer));
const geometry=fs.readFileSync('docs/structure2.bin'),items=[];
for(let i=10;i<geometry.length;i+=4+geometry[5])items.push({u:geometry.readUInt32LE(i).toString(16).padStart(8,'0')});
const pack={items,map:new Map(items.map(x=>[x.u,x]))};
G.attach(pack,Uint8Array.from(fs.readFileSync('docs/flow2.bin')).buffer);
const active=items.filter(x=>x.flow);
assert(active.length>0);
for(const {flow:g} of active){
 assert(g.nodes.length>=3&&g.f[32]===1&&g.f.every(Number.isFinite));
 assert.equal(G.distance(g,g),0)
}
console.log('Plan connection graphs',active.length,'of',items.length);