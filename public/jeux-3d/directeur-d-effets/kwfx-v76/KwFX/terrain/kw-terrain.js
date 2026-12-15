/* KwFX 7.0 preview 2. Deterministic CPU terrain, additive API. */
(function(g){'use strict';
const S=g.KwSpatial,P=g.KwProcedural,U=g.KwUniversal;if(!S||!P||!U)throw Error('Load spatial, procedural, universal first');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function num(v,a,b){if(!Number.isFinite(v)||v<a||v>b)throw RangeError('Terrain bound');return v;}
function int(v,a,b){num(v,a,b);if(!Number.isInteger(v))throw RangeError('Terrain integer');return v;}
function config(o={}){
 const relief=o.relief??'legacy';if(!['legacy','multifractal','volcanic','bathymetric'].includes(relief))throw RangeError('Terrain relief');
 const c={relief,seed:int(o.seed??1,0,4294967295),span:int(o.span??128,16,4096),amplitude:num(o.amplitude??180,1,10000),frequency:num(o.frequency??.004,.00001,.1),sea:num(o.sea??0,-10000,10000),style:o.style??'island'};
 if(!['island','highlands','coast'].includes(c.style))throw RangeError('Terrain style');
 if(relief==='volcanic'||relief==='bathymetric'){
  const p=o.geology??{},radius=num(p.radius??2000,16,1000000),center=p.center??[0,0];if(!Array.isArray(center)||center.length!==2)throw TypeError('Geology center');center.forEach(v=>num(v,-1e7,1e7));
  c.geology=Object.freeze({center:Object.freeze(center.slice()),radius,roughness:num(p.roughness??.08,0,.4),calderaRadius:num(p.calderaRadius??radius*.12,1,radius*.5),calderaDepth:num(p.calderaDepth??.3,0,.9),riftAngle:num(p.riftAngle??0,-Math.PI*2,Math.PI*2),riftHeight:num(p.riftHeight??.12,0,.5),shelfWidth:num(p.shelfWidth??radius*.25,1,1000000),shelfDepth:num(p.shelfDepth??40,.1,10000),deepDepth:num(p.deepDepth??2000,p.shelfDepth??40,12000),slopeLength:num(p.slopeLength??radius,1,1000000)});
 }return Object.freeze(c);
}
// Synthetic analytical profiles, in world coordinates; not mapped geological features.
function geologicalSampler(c){const p=c.geology,co=Math.cos(p.riftAngle),si=Math.sin(p.riftAngle);return (x,z)=>{num(x,-1e7,1e7);num(z,-1e7,1e7);const dx=x-p.center[0],dz=z-p.center[1],r=Math.hypot(dx,dz),q=r/p.radius,noise=q<1&&p.roughness?2*S.field(c.seed,x,z,{frequency:c.frequency,octaves:4})-1:0;
 if(c.relief==='volcanic'){const shield=Math.max(0,1-q*q)**2,caldera=Math.max(0,1-(r/p.calderaRadius)**2)**2,rift=Math.exp(-(((dx*si-dz*co)/(p.radius*.075))**2))*shield*Math.min(1,r/p.calderaRadius);return c.sea+c.amplitude*(shield*(1+p.roughness*noise)-p.calderaDepth*caldera+p.riftHeight*rift);}
 if(r<=p.radius)return c.sea+c.amplitude*(1-q*q)**2*(1+p.roughness*noise);
 const distance=r-p.radius;if(distance<=p.shelfWidth)return c.sea-p.shelfDepth*(distance/p.shelfWidth)**2;
 return c.sea-p.shelfDepth-(p.deepDepth-p.shelfDepth)*(1-Math.exp(-(distance-p.shelfWidth)/p.slopeLength));
 };}
function sampler(o={}){const c=config(o);if(c.geology)return geologicalSampler(c);const {seed:s,amplitude:a,frequency:f}=c;return (x,z)=>{num(x,-1e7,1e7);num(z,-1e7,1e7);const base=S.field(s,x,z,{frequency:f,octaves:5,warp:30}),ridge=c.relief==='multifractal'?P.multifractal((s+17)>>>0,x,z,{frequency:f*2,octaves:4}):S.field(s+17,x,z,{frequency:f*2,octaves:4,ridge:true,warp:20}),valley=S.field(s+43,x,z,{frequency:f*.7,octaves:3,ridge:true});const cut=Math.pow(valley,8)*.35;const envelope=c.style==='island'?clamp(1-Math.hypot(x,z)*f*.35):1;const offset=c.style==='coast'?.48:.32;return c.sea+a*((base*.65+ridge*.35-cut)*envelope-offset);};}
function generate(o={}){const c=config(o),cx=int(o.cx??0,-100000,100000),cz=int(o.cz??0,-100000,100000),lod=int(o.lod??0,0,5),resolution=int(o.resolution??32,8,128);if((resolution&(resolution-1))||resolution/(2**lod)<2)throw RangeError('Power of two resolution and LOD');const n=resolution/(2**lod),side=n+1,step=c.span/n,x0=cx*c.span,z0=cz*c.span,sample=sampler(c),count=side*side;const heights=new Float32Array(count),positions=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2),weights=new Uint8Array(count*4),biomes=new Uint8Array(count),indices=new Uint32Array(n*n*6);const delta=c.span/resolution;
for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const k=j*side+i,x=x0+i*step,z=z0+j*step,h=sample(x,z),dx=(sample(x+delta,z)-sample(x-delta,z))/(2*delta),dz=(sample(x,z+delta)-sample(x,z-delta))/(2*delta),l=Math.hypot(dx,1,dz),slope=1-1/l,wet=S.noise(c.seed+61,x*c.frequency,z*c.frequency);heights[k]=h;positions.set([i*step,h,j*step],k*3);normals.set([-dx/l,1/l,-dz/l],k*3);uv.set([i/n,j/n],k*2);const sand=clamp(1-Math.abs(h-c.sea)/(c.amplitude*.08))*(1-slope),rock=clamp(slope*2+(h-c.sea)/c.amplitude-.45),grass=(1-sand)*(1-rock)*wet,soil=Math.max(0,1-sand-rock-grass),sum=sand+rock+grass+soil;const w=[sand,rock,grass].map(v=>Math.floor(255*v/sum));weights.set([...w,255-w.reduce((a,b)=>a+b,0)],k*4);biomes[k]=h<c.sea?0:h<c.sea+c.amplitude*.035?1:slope>.42?2:wet>.6?3:4;}
let t=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*side+i,b=a+side;indices.set([a,b,a+1,a+1,b,b+1],t);t+=6;}return {cx,cz,lod,n,span:c.span,terrainConfig:c,origin:[x0,0,z0],width:side,height:side,data:heights,positions,normals,uv,weights,biomes,indices};}
// Snap fine edge to the actual piecewise linear coarse edge, in local coordinates.
function stitch(chunk,edges={}){const {n,positions,normals}=chunk,side=n+1,p=positions.slice(),q=normals.slice();for(const edge of ['north','south','west','east']){const ratio=int(edges[edge]??1,1,n);if(n%ratio||ratio&(ratio-1))throw RangeError('LOD ratio');const at=k=>edge==='north'?k:edge==='south'?n*side+k:edge==='west'?k*side:k*side+n;for(let k=1;k<n;k++){if(k%ratio===0)continue;const a=at(Math.floor(k/ratio)*ratio),b=at(Math.ceil(k/ratio)*ratio),i=at(k),f=(k%ratio)/ratio;p[i*3+1]=p[a*3+1]*(1-f)+p[b*3+1]*f;const v=[0,1,2].map(j=>q[a*3+j]*(1-f)+q[b*3+j]*f),l=Math.hypot(...v)||1;q.set(v.map(x=>x/l),i*3);}}return {...chunk,positions:p,normals:q,data:Float32Array.from({length:side*side},(_,i)=>p[i*3+1])};}
function erosion(grid,{thermalSteps=4,hydraulicSteps=8,...opts}={}){int(thermalSteps,0,30);int(hydraulicSteps,0,30);if(grid.data.length>66049)throw RangeError('Erosion budget');const offset=grid.data.reduce((m,v)=>Math.min(m,v),0);const positive={width:grid.width,height:grid.height,data:Float32Array.from(grid.data,v=>v-offset)};const t=P.thermal(positive,{iterations:thermalSteps,talus:opts.talus??.5,rate:.2});const r=U.hydraulic(t,{steps:hydraulicSteps,rain:opts.rain??.04});return {...r,data:Float32Array.from(r.data,v=>v+offset)};}
// Rebuild all height-dependent vertex attributes without mutating the input.
function reconstruct(chunk,grid){const {n,span,origin,terrainConfig:c}=chunk,side=n+1,count=side*side;if(!c||!Number.isInteger(n)||n<2||grid.width!==side||grid.height!==side||grid.data.length!==count||!grid.data.every(Number.isFinite))throw Error('Invalid reconstruction grid');const data=Float32Array.from(grid.data),positions=chunk.positions.slice(),normals=new Float32Array(count*3),weights=new Uint8Array(count*4),biomes=new Uint8Array(count),step=span/n;
for(let j=0;j<side;j++)for(let i=0;i<side;i++){const k=j*side+i,h=data[k],a=Math.max(0,i-1),b=Math.min(n,i+1),d=Math.max(0,j-1),e=Math.min(n,j+1),dx=(data[j*side+b]-data[j*side+a])/((b-a)*step),dz=(data[e*side+i]-data[d*side+i])/((e-d)*step),l=Math.hypot(dx,1,dz),slope=1-1/l,wet=S.noise(c.seed+61,(origin[0]+i*step)*c.frequency,(origin[2]+j*step)*c.frequency);positions[k*3+1]=h;normals.set([-dx/l,1/l,-dz/l],k*3);const sand=clamp(1-Math.abs(h-c.sea)/(c.amplitude*.08))*(1-slope),rock=clamp(slope*2+(h-c.sea)/c.amplitude-.45),grass=(1-sand)*(1-rock)*wet,soil=Math.max(0,1-sand-rock-grass),sum=sand+rock+grass+soil,w=[sand,rock,grass].map(v=>Math.floor(255*v/sum));weights.set([...w,255-w.reduce((a,b)=>a+b,0)],k*4);biomes[k]=h<c.sea?0:h<c.sea+c.amplitude*.035?1:slope>.42?2:wet>.6?3:4;}
return {...chunk,data,positions,normals,weights,biomes};}
function erodeMesh(chunk,opts={}){return reconstruct(chunk,erosion(chunk,opts));}
function rivers(grid,{threshold=12,fallSlope=2,spacing=1}={}){num(threshold,1,1e7);num(fallSlope,0,1e5);num(spacing,.001,1e5);const d=U.watersheds(grid),segments=[];for(let i=0;i<d.next.length;i++){const j=d.next[i];if(j<0||d.flow[i]<threshold)continue;const drop=grid.data[i]-grid.data[j];segments.push({from:[i%grid.width,grid.data[i],Math.floor(i/grid.width)],to:[j%grid.width,grid.data[j],Math.floor(j/grid.width)],flow:d.flow[i],waterfall:drop/spacing>=fallSlope});}return {...d,segments};}
// D8 routing on a shared elevation grid; strictly descending links prevent cycles.
// Bounded scratch storage; only temporary arrays may be recycled.
class HydrologyBufferPool{
 constructor(limit=0){this.limit=int(limit,0,536870912);this.free=new Map();this.used=0;this.hits=0;this.misses=0;}
 take(Type,n){const key=Type.name+':'+n,a=this.free.get(key);if(a){this.free.delete(key);this.used-=a.byteLength;this.hits++;return a;}this.misses++;return new Type(n);}
 release(a){const key=a.constructor.name+':'+a.length;if(a.byteLength>this.limit||this.free.has(key))return;while(this.used+a.byteLength>this.limit&&this.free.size){const k=this.free.keys().next().value;this.used-=this.free.get(k).byteLength;this.free.delete(k);}this.free.set(key,a);this.used+=a.byteLength;}
 clear(){this.free.clear();this.used=0;}
}
function hydrology(grid,{spacing=1,threshold=12,fallSlope=2,rainfall=1,origin=[0,0],allowGaps=false}={},previous=null,pool=null){
const {width:w,height:h,data}=grid;int(w,2,1025);int(h,2,1025);const n=w*h;if(n>262144||data.length!==n||!data.every(v=>Number.isFinite(v)||(allowGaps&&Number.isNaN(v))))throw Error('Hydrology grid');num(spacing,.001,1e5);num(threshold,0,1e12);num(fallSlope,0,1e5);num(rainfall,0,1e6);if(origin.length!==2||!origin.every(Number.isFinite))throw Error('Hydrology origin');
const next=new Int32Array(n).fill(-1),flow=new Float64Array(n).fill(rainfall*spacing*spacing),slope=new Float64Array(n),basin=new Int32Array(n);let order;const descending=(a,b)=>data[b]-data[a]||a-b, fullOrder=()=>order??(order=Array.from({length:n},(_,i)=>i).filter(i=>Number.isFinite(data[i])).sort(descending));
for(let i=0;i<n;i++)if(!Number.isFinite(data[i])){flow[i]=0;basin[i]=-1;}
const dirty=new Set(),affected=new Set();
const incremental=previous&&previous.data.length===n;
if(incremental){next.set(previous.result.next);slope.set(previous.result.slope);flow.set(previous.result.flow);for(let i=0;i<n;i++)if(!Object.is(data[i],previous.data[i])){const x=i%w,z=Math.floor(i/w);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(x+dx>=0&&x+dx<w&&z+dz>=0&&z+dz<h)dirty.add(i+dz*w+dx);}}
else for(let i=0;i<n;i++)dirty.add(i);
for(const i of dirty){next[i]=-1;slope[i]=0;if(!Number.isFinite(data[i]))continue;const x=i%w,z=Math.floor(i/w);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz||x+dx<0||x+dx>=w||z+dz<0||z+dz>=h)continue;const j=i+dz*w+dx,v=(data[i]-data[j])/(spacing*(dx&&dz?Math.SQRT2:1));if(v>slope[i]){slope[i]=v;next[i]=j;}}}
if(incremental){for(const i of dirty)affected.add(i);const queue=[...affected];for(let k=0;k<queue.length;k++){const i=queue[k];for(const j of [next[i],previous.result.next[i]])if(j>=0&&!affected.has(j)){affected.add(j);queue.push(j);}}if(affected.size>n*.35){for(let i=0;i<n;i++)flow[i]=Number.isFinite(data[i])?rainfall*spacing*spacing:0;for(const i of fullOrder())if(next[i]>=0)flow[next[i]]+=flow[i];}else{for(const i of affected)flow[i]=Number.isFinite(data[i])?rainfall*spacing*spacing:0;const local=[...affected].filter(i=>Number.isFinite(data[i])).sort((a,b)=>data[b]-data[a]||a-b);for(const i of local){const x=i%w,z=Math.floor(i/w),upstream=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if((dx||dz)&&x+dx>=0&&x+dx<w&&z+dz>=0&&z+dz<h){const j=i+dz*w+dx;if(next[j]===i)upstream.push(j);}}upstream.sort((a,b)=>data[b]-data[a]||a-b);for(const j of upstream)flow[i]+=flow[j];}}}
else for(const i of fullOrder())if(next[i]>=0)flow[next[i]]+=flow[i];
const outlets=[],segments=[],point=i=>[origin[0]+i%w*spacing,data[i],origin[1]+Math.floor(i/w)*spacing];
// Basin labels change only upstream of changed routing edges.
if(incremental){basin.set(previous.result.basin);const changed=new Set([...dirty].filter(i=>next[i]!==previous.result.next[i]||Number.isFinite(data[i])!==Number.isFinite(previous.data[i])));const queue=[...changed];for(let k=0;k<queue.length;k++){const i=queue[k],x=i%w,z=Math.floor(i/w);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(x+dx<0||x+dx>=w||z+dz<0||z+dz>=h)continue;const j=i+dz*w+dx;if(next[j]===i&&!changed.has(j)){changed.add(j);queue.push(j);}}}for(const i of [...changed].sort((a,b)=>descending(b,a))){basin[i]=!Number.isFinite(data[i])?-1:next[i]<0?i:basin[next[i]];}}
else for(const i of fullOrder().reverse())basin[i]=next[i]<0?i:basin[next[i]];
// Preserve public ordering while sorting only emitted network elements.
const scratch=pool?pool.take(Int32Array,n):new Int32Array(n);let count=0;for(let i=0;i<n;i++)if(Number.isFinite(data[i])&&(next[i]<0||flow[i]>=threshold))scratch[count++]=i;const emitted=scratch.subarray(0,count);
// Index previous river records by lattice cell; reuse only unchanged geometry and attributes.
const priorSegments=new Map(),priorOutlets=new Map();
if(incremental){for(const seg of previous.result.segments){const x=Math.round((seg.from[0]-origin[0])/spacing),z=Math.round((seg.from[2]-origin[1])/spacing);priorSegments.set(z*w+x,seg);}for(const outlet of previous.result.outlets)priorOutlets.set(outlet.id,outlet);}
for(const i of emitted.sort((a,b)=>descending(b,a))){const j=next[i];if(j<0){const old=priorOutlets.get(i);outlets.push(old&&old.flow===flow[i]?old:{id:i,flow:flow[i],boundary:i%w===0||i%w===w-1||i<w||i>=n-w});}else{const old=priorSegments.get(i),waterfall=slope[i]>=fallSlope;segments.push(old&&previous.result.next[i]===j&&previous.data[i]===data[i]&&previous.data[j]===data[j]&&old.flow===flow[i]&&old.basin===basin[i]&&old.waterfall===waterfall?old:{from:point(i),to:point(j),flow:flow[i],basin:basin[i],waterfall});}}
if(pool)pool.release(scratch);return {next,flow,slope,basin,outlets,segments};}
// Merge shared lattice vertices once before routing rainfall across region boundaries.
function crossHydrology(regions,options={},previous=null,pool=null){
 if(!Array.isArray(regions)||!regions.length)throw Error('Hydrology regions');
 const spacing=regions[0].chunks[0].span/(regions[0].chunks[0].n * 2**regions[0].chunks[0].lod);
 num(spacing,.001,1e5);
 const origin=[Math.min(...regions.map(r=>r.origin[0])),Math.min(...regions.map(r=>r.origin[1]))];
 const offsets=regions.map(r=>{const step=r.chunks[0].span/(r.chunks[0].n * 2**r.chunks[0].lod);if(step!==spacing)throw Error('Hydrology spacing mismatch');const v=r.origin.map((x,i)=>(x-origin[i])/spacing);if(v.some(x=>Math.abs(x-Math.round(x))>1e-7))throw Error('Hydrology lattice mismatch');return v.map(Math.round);});
 const width=Math.max(...regions.map((r,i)=>offsets[i][0]+r.grid.width)),height=Math.max(...regions.map((r,i)=>offsets[i][1]+r.grid.height));
 int(width,2,1025);int(height,2,1025);if(width*height>262144)throw RangeError('Hydrology region budget');
 const data=(pool&&!previous?pool.take(Float64Array,width*height):new Float64Array(width*height)).fill(NaN),maps=[];
 try{
 for(let k=0;k<regions.length;k++){const {grid}=regions[k], [x,z]=offsets[k],map=new Int32Array(grid.data.length);if(grid.data.length!==grid.width*grid.height||!grid.data.every(Number.isFinite))throw Error('Hydrology grid');for(let i=0;i<map.length;i++){const j=(z+Math.floor(i/grid.width))*width+x+i%grid.width,v=grid.data[i];if(!Number.isNaN(data[j])&&data[j]!==v)throw Error('Hydrology seam mismatch');data[j]=v;map[i]=j;}maps.push(map);}
 if(!options.allowGaps&&data.some(Number.isNaN))throw Error('Hydrology coverage gap');
 const compatible=previous&&previous.width===width&&previous.height===height&&previous.spacing===spacing&&previous.origin.every((v,i)=>v===origin[i]);
 const start=globalThis.performance?.now()??Date.now();
 const result=hydrology({width,height,data},{...options,spacing,origin},compatible&&!previous.forceFull?previous:null,pool);
 if(previous)previous.solveMs=(globalThis.performance?.now()??Date.now())-start;
 if(previous)previous.capture={data,width,height,spacing,origin,result};
 return {...result,width,height,origin,spacing,maps};
 }finally{if(pool&&!previous)pool.release(data);}
}
// Process a bounded rectangular region on one shared lattice, then split it into chunks.
function region(o={}){const nx=int(o.chunksX??2,1,8),nz=int(o.chunksZ??2,1,8),r=int(o.resolution??32,8,128),cx=int(o.cx??0,-100000,100000),cz=int(o.cz??0,-100000,100000),c=config(o);if(r&(r-1))throw RangeError('Power of two resolution');const w=nx*r+1,h=nz*r+1;if(w*h>66049)throw RangeError('Region budget');const step=c.span/r,sample=sampler(c),origin=[cx*c.span,cz*c.span],raw={width:w,height:h,data:Float32Array.from({length:w*h},(_,i)=>sample(origin[0]+i%w*step,origin[1]+Math.floor(i/w)*step))},grid=o.erosion===false?{...raw,data:raw.data.slice()}:erosion(raw,o.erosion??{}),chunks=[];
// Anchor independent region boundaries to the same global field, taper erosion over a buffer.
const buffer=int(o.boundaryBuffer??2,1,16);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,d=Math.min(i,j,w-1-i,h-1-j),t=clamp(d/buffer),blend=t*t*(3-2*t);grid.data[k]=raw.data[k]+(grid.data[k]-raw.data[k])*blend;}
for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const lod=int(o.lods?.[z*nx+x]??0,0,Math.log2(r)-1),base=generate({...c,resolution:r,cx:cx+x,cz:cz+z,lod}),n=base.n,ratio=r/n,side=n+1,at=(i,j)=>(z*r+j*ratio)*w+x*r+i*ratio,part={width:side,height:side,data:Float32Array.from({length:side*side},(_,k)=>grid.data[at(k%side,Math.floor(k/side))])},chunk=reconstruct(base,part);for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const gx=x*r+i*ratio,gz=z*r+j*ratio,a=Math.max(0,gx-1),b=Math.min(w-1,gx+1),d=Math.max(0,gz-1),e=Math.min(h-1,gz+1),boundary=gx===0||gz===0||gx===w-1||gz===h-1,wx=origin[0]+gx*step,wz=origin[1]+gz*step,dx=boundary?(sample(wx+step,wz)-sample(wx-step,wz))/(2*step):(grid.data[gz*w+b]-grid.data[gz*w+a])/((b-a)*step),dz=boundary?(sample(wx,wz+step)-sample(wx,wz-step))/(2*step):(grid.data[e*w+gx]-grid.data[d*w+gx])/((e-d)*step),l=Math.hypot(dx,1,dz),k=j*side+i;chunk.normals.set([-dx/l,1/l,-dz/l],k*3);const height=chunk.data[k],slope=1-1/l,wet=S.noise(c.seed+61,wx*c.frequency,wz*c.frequency),sand=clamp(1-Math.abs(height-c.sea)/(c.amplitude*.08))*(1-slope),rock=clamp(slope*2+(height-c.sea)/c.amplitude-.45),grass=(1-sand)*(1-rock)*wet,soil=Math.max(0,1-sand-rock-grass),sum=sand+rock+grass+soil,weights=[sand,rock,grass].map(v=>Math.floor(255*v/sum));chunk.weights.set([...weights,255-weights.reduce((a,b)=>a+b,0)],k*4);chunk.biomes[k]=height<c.sea?0:height<c.sea+c.amplitude*.035?1:slope>.42?2:wet>.6?3:4;}chunks.push(chunk);}
for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const k=z*nx+x,b=chunks[k],edges={};for(const [name,xx,zz] of [['west',x-1,z],['east',x+1,z],['north',x,z-1],['south',x,z+1]])if(xx>=0&&xx<nx&&zz>=0&&zz<nz)edges[name]=Math.max(1,b.n/chunks[zz*nx+xx].n);chunks[k]=stitch(b,edges);}
return {grid,chunks,hydrology:hydrology(grid,{...o.hydrology,spacing:step,origin}),origin};}
// Atomic interior edits for uniformly sampled regions. Outer edges require a cross-region journal.
function prepareRegionEdits(r,edits){
 const {grid,chunks,origin}=r,w=grid.width,h=grid.height;
 if(!Array.isArray(edits)||edits.length>grid.data.length)throw RangeError('Terrain edit count');
 const c=chunks[0],step=c.span/c.n;
 if(chunks.some(q=>q.lod!==0||q.span/q.n!==step))throw Error('Reactive terrain requires uniform LOD 0');
 const changes=new Map();
 for(const edit of edits){if(!edit||typeof edit!=='object')throw TypeError('Terrain edit');const i=int(edit.index,0,w*h-1),x=i%w,z=Math.floor(i/w),value=Math.fround(edit.height);if(typeof edit.height!=='number'||!Number.isFinite(value))throw RangeError('Altitude');if(x===0||x===w-1||z===0||z===h-1)throw Error('Outer boundary edits require cross-region propagation');changes.set(i,value);}
 for(const [i,v] of changes)if(Object.is(grid.data[i],v))changes.delete(i);
 const dirty=new Set();for(const i of changes.keys()){dirty.add(i);dirty.add(i-1);dirty.add(i+1);dirty.add(i-w);dirty.add(i+w);}
 return {changes,dirty,step};
}
function mutateRegion(r,edits,options={}){
 const {changes,dirty,step}=prepareRegionEdits(r,edits),{grid,chunks,origin}=r,w=grid.width,h=grid.height;
 if(!changes.size)return {changedCells:0,dirtyVertices:0,meshWrites:0,affectedChunks:[],indices:[],inverse:[]};
 // Resolve against an independent grid before committing, so invalid solver options cannot leave a partial edit.
 const inverse=[...changes].map(([index])=>({index,height:grid.data[index]}));
 const data=grid.data.slice();for(const [i,v] of changes)data[i]=v;
 const network=hydrology({...grid,data},{...options,spacing:step,origin});
 const affectedChunks=[];let meshWrites=0;
 for(const [i,v] of changes)grid.data[i]=v;
 const c=chunks[0].terrainConfig,sample=sampler(c);
 for(let ci=0;ci<chunks.length;ci++){
 const q=chunks[ci],side=q.n+1,ox=Math.round((q.origin[0]-origin[0])/step),oz=Math.round((q.origin[2]-origin[1])/step);let written=0;
 for(const k of dirty){const gx=k%w,gz=Math.floor(k/w),x=gx-ox,z=gz-oz;if(x<0||x>q.n||z<0||z>q.n)continue;
 const vi=z*side+x,y=data[k],wx=origin[0]+gx*step,wz=origin[1]+gz*step,boundary=gx===0||gz===0||gx===w-1||gz===h-1;
 const dx=boundary?(sample(wx+step,wz)-sample(wx-step,wz))/(2*step):(data[k+1]-data[k-1])/(2*step),dz=boundary?(sample(wx,wz+step)-sample(wx,wz-step))/(2*step):(data[k+w]-data[k-w])/(2*step),l=Math.hypot(dx,1,dz),slope=1-1/l,wet=S.noise(c.seed+61,wx*c.frequency,wz*c.frequency);
 const sand=clamp(1-Math.abs(y-c.sea)/(c.amplitude*.08))*(1-slope),rock=clamp(slope*2+(y-c.sea)/c.amplitude-.45),grass=(1-sand)*(1-rock)*wet,soil=Math.max(0,1-sand-rock-grass),sum=sand+rock+grass+soil,weights=[sand,rock,grass].map(v=>Math.floor(255*v/sum));
 q.data[vi]=y;q.positions[vi*3+1]=y;q.normals.set([-dx/l,1/l,-dz/l],vi*3);q.weights.set([...weights,255-weights.reduce((a,b)=>a+b,0)],vi*4);q.biomes[vi]=y<c.sea?0:y<c.sea+c.amplitude*.035?1:slope>.42?2:wet>.6?3:4;written++;
 }
 if(written){affectedChunks.push(ci);meshWrites+=written;}
 }
 r.hydrology=network;return {changedCells:changes.size,dirtyVertices:dirty.size,meshWrites,affectedChunks,indices:[...changes.keys()],inverse};
}
// A bounded radial sculpting brush in world coordinates; never modifies an outer seam.
function terrainBrush(r,{x,z,radius,mode='raise',amount=1,target=0}={}){
 const {grid,origin,chunks}=r,w=grid.width,h=grid.height,step=chunks[0].span/chunks[0].n;
 num(x,origin[0],origin[0]+(w-1)*step);num(z,origin[1],origin[1]+(h-1)*step);num(radius,.001,Math.max(w,h)*step);num(amount,-10000,10000);num(target,-1e7,1e7);
 if(!['raise','flatten','smooth'].includes(mode))throw Error('Terrain brush mode');if(mode!=='raise')num(amount,0,1);
 const cx=(x-origin[0])/step,cz=(z-origin[1])/step,reach=radius/step,edits=[];
 for(let j=Math.max(1,Math.ceil(cz-reach));j<=Math.min(h-2,Math.floor(cz+reach));j++)for(let i=Math.max(1,Math.ceil(cx-reach));i<=Math.min(w-2,Math.floor(cx+reach));i++){
 const d=Math.hypot(i-cx,j-cz)/reach;if(d>=1)continue;const t=1-d,f=t*t*(3-2*t),k=j*w+i,v=grid.data[k];
 const dest=mode==='raise'?v+amount*f:mode==='flatten'?v+(target-v)*amount*f:v+((grid.data[k-1]+grid.data[k+1]+grid.data[k-w]+grid.data[k+w])/4-v)*amount*f;
 if(!Object.is(Math.fround(dest),v))edits.push({index:k,height:dest});
 }return edits;
}
// Exact piecewise planar height and geometric normal of a rendered terrain triangle.
function sampleSurface(chunk,x,z){
 const {n,span,origin,positions}=chunk;num(x,origin[0],origin[0]+span);num(z,origin[2],origin[2]+span);const step=span/n,fx=(x-origin[0])/step,fz=(z-origin[2])/step,i=Math.min(n-1,Math.floor(fx)),j=Math.min(n-1,Math.floor(fz)),u=fx-i,v=fz-j,k=j*(n+1)+i;
 const a=positions[k*3+1],b=positions[(k+n+1)*3+1],c=positions[(k+1)*3+1],d=positions[(k+n+2)*3+1],first=u+v<=1,dx=(first?c-a:d-b)/step,dz=(first?b-a:d-c)/step,l=Math.hypot(dx,1,dz);
 return {height:origin[1]+(first?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v)),normal:[-dx/l,1/l,-dz/l],cell:[i,j],triangle:first?0:1};
}
function caveDensity(seed,x,y,z,{frequency=.02,radius=.13}={}){num(frequency,.00001,1);num(radius,.001,.49);const a=S.noise(seed,x*frequency,z*frequency),b=S.noise(seed+1,z*frequency,y*frequency);return Math.hypot(a-.5,b-.5)-radius;}
// Bounded scalar volumes. Negative values are void; positive values are rock.
function tunnelDensity(seed,x,y,z,{frequency=.025,radius=5,meander=12,centerY=0,centerZ=0}={}){
 int(seed,0,4294967295);for(const v of [x,y,z,centerY,centerZ])num(v,-1e7,1e7);num(frequency,.00001,1);num(radius,.01,1000);num(meander,0,1000);
 const a=x*frequency,cy=centerY+meander*(S.noise(seed,a,0)-.5)*2,cz=centerZ+meander*(S.noise((seed+1)>>>0,a,1)-.5)*2;
 const r=radius*(.75+.5*S.noise((seed+2)>>>0,a,2));return Math.hypot(y-cy,z-cz)-r;
}
function densityVolume({seed=974,origin=[0,0,0],cells=[24,24,24],spacing=1,field='cave',density,parameters={}}={}){
 int(seed,0,4294967295);if(!Array.isArray(origin)||origin.length!==3||!Array.isArray(cells)||cells.length!==3)throw TypeError('Volume dimensions');origin.forEach(v=>num(v,-1e7,1e7));cells.forEach(v=>int(v,1,128));num(spacing,.001,10000);
 const dimensions=cells.map(v=>v+1),count=dimensions.reduce((a,b)=>a*b,1);if(count>262144)throw RangeError('Volume sample budget');
 if(density!==undefined&&typeof density!=='function')throw TypeError('Density sampler');if(!['cave','tunnel','excavated'].includes(field))throw Error('Density field');
 const surface=field==='excavated'&&!density?sampler({...parameters.terrain,seed}):null;const sample=density??(surface?((x,y,z)=>Math.min(surface(x,z)-y,tunnelDensity(seed,x,y,z,parameters.tunnel))):((x,y,z)=>(field==='tunnel'?tunnelDensity:caveDensity)(seed,x,y,z,parameters)));const data=new Float32Array(count),[w,h,d]=dimensions;
 for(let z=0,k=0;z<d;z++)for(let y=0;y<h;y++)for(let x=0;x<w;x++,k++){const v=Math.fround(sample(origin[0]+x*spacing,origin[1]+y*spacing,origin[2]+z*spacing));if(!Number.isFinite(v))throw RangeError('Invalid density sample');data[k]=v;}
 return {dimensions,origin:origin.slice(),spacing,data};
}
// Trilinear field query with analytic derivative, for gameplay spatial queries.
function sampleDensity(volume,x,y,z){
 const {dimensions,origin,spacing,data}=volume;if(!Array.isArray(dimensions)||dimensions.length!==3||!Array.isArray(origin)||origin.length!==3)throw TypeError('Volume dimensions');dimensions.forEach(v=>int(v,2,129));origin.forEach(v=>num(v,-1e7,1e7));num(spacing,.001,10000);const [w,h,d]=dimensions;if(!(data instanceof Float32Array)||data.length!==w*h*d||data.length>262144)throw Error('Invalid density volume');
 const f=[x,y,z].map((v,i)=>num((v-origin[i])/spacing,0,dimensions[i]-1)),base=f.map((v,i)=>Math.min(dimensions[i]-2,Math.floor(v))),t=f.map((v,i)=>v-base[i]);let value=0;const gradient=[0,0,0];
 for(let k=0;k<8;k++){const a=k&1,b=(k>>1)&1,c=(k>>2)&1,sign=[a,b,c],weights=sign.map((v,i)=>v?t[i]:1-t[i]),v=data[(base[2]+c)*w*h+(base[1]+b)*w+base[0]+a];if(!Number.isFinite(v))throw Error('Invalid density sample');value+=v*weights[0]*weights[1]*weights[2];for(let j=0;j<3;j++)gradient[j]+=v*(sign[j]?1:-1)*weights[(j+1)%3]*weights[(j+2)%3]/spacing;}
 const l=Math.hypot(...gradient);return {density:value,gradient,normal:l?gradient.map(v=>v/l):null,void:value<0};
}
// Indexed marching tetrahedra: consistent cube diagonal, shared edge vertices,
// normals face increasing density (void -> rock). Local coordinates + origin.
function meshDensity(volume,{iso=0,maxTriangles=300000,normalDirection='rock'}={}){
 if(!['rock','void'].includes(normalDirection))throw RangeError('Cave normal direction');
 const {dimensions,origin,spacing,data}=volume;num(iso,-1e30,1e30);int(maxTriangles,1,1000000);if(!Array.isArray(dimensions)||dimensions.length!==3||!Array.isArray(origin)||origin.length!==3)throw TypeError('Volume dimensions');dimensions.forEach(v=>int(v,2,129));origin.forEach(v=>num(v,-1e7,1e7));num(spacing,.001,10000);
 const [w,h,d]=dimensions,layer=w*h,count=layer*d;if(count>262144||!(data instanceof Float32Array)||data.length!==count||!data.every(Number.isFinite))throw Error('Invalid density volume');
 const p=[],indices=[],norm=[],edges=new Map(),tets=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
 const point=i=>[i%w*spacing,Math.floor(i/w)%h*spacing,Math.floor(i/layer)*spacing];
 function vertex(a,b){if(a>b)[a,b]=[b,a];const f=(iso-data[a])/(data[b]-data[a]);const key=f===0?`v${a}`:f===1?`v${b}`:a*count+b;let id=edges.get(key);if(id!==undefined)return id;const A=point(a),B=point(b);id=p.length/3;for(let i=0;i<3;i++)p.push(Math.fround(A[i]+(B[i]-A[i])*f));norm.push(0,0,0);edges.set(key,id);return id;}
 function triangle(a,b,c,dir){if(a===b||b===c||a===c)return;const u=[0,1,2].map(i=>p[b*3+i]-p[a*3+i]),v=[0,1,2].map(i=>p[c*3+i]-p[a*3+i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(Math.hypot(...n)===0)return;if((n.reduce((s,x,i)=>s+x*dir[i],0)<0)!==(normalDirection==='void')){[b,c]=[c,b];n=n.map(x=>-x);}if(indices.length/3>=maxTriangles)throw RangeError('Cave triangle budget');indices.push(a,b,c);for(const j of [a,b,c])for(let i=0;i<3;i++)norm[j*3+i]+=n[i];}
 for(let z=0;z<d-1;z++)for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const k=z*layer+y*w+x,ids=[k,k+1,k+w,k+w+1,k+layer,k+layer+1,k+layer+w,k+layer+w+1];let mask=0;for(let i=0;i<8;i++)if(data[ids[i]]<iso)mask|=1<<i;if(mask===0||mask===255)continue;
 for(const tet of tets){const inside=[],outside=[];for(const i of tet)(data[ids[i]]<iso?inside:outside).push(ids[i]);if(!inside.length||!outside.length)continue;
 const mean=arr=>arr.reduce((s,i)=>{const a=point(i);for(let j=0;j<3;j++)s[j]+=a[j]/arr.length;return s;},[0,0,0]),A=mean(inside),B=mean(outside),dir=B.map((v,i)=>v-A[i]);
 if(inside.length===1)triangle(...outside.map(b=>vertex(inside[0],b)),dir);else if(outside.length===1)triangle(...inside.map(a=>vertex(a,outside[0])),dir);else{const [a,b]=inside,[c,e]=outside,ac=vertex(a,c),ae=vertex(a,e),bc=vertex(b,c),be=vertex(b,e);triangle(ac,ae,be,dir);triangle(ac,be,bc,dir);}
 }}
 // Remove vertices created only for degenerate triangles; normalize area-weighted normals.
 const remap=new Map(),positions=[],normals=[],out=new Uint32Array(indices.length);for(let i=0;i<indices.length;i++){const old=indices[i];let id=remap.get(old);if(id===undefined){id=positions.length/3;remap.set(old,id);const j=old*3,n=norm.slice(j,j+3),l=Math.hypot(...n);positions.push(...p.slice(j,j+3));normals.push(...(l?n.map(v=>v/l):[0,1,0]));}out[i]=id;}
 return {origin:origin.slice(),positions:Float32Array.from(positions),normals:Float32Array.from(normals),indices:out,triangles:out.length/3};
}
function treeMesh(seed=1,{height=6,radius=.18,branches=8}={}){num(height,.1,100);num(radius,.01,10);int(branches,0,64);const p=[],idx=[];function tube(a,b,r0,r1){const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),u=d.map(v=>v/l),ref=Math.abs(u[1])>.9?[1,0,0]:[0,1,0],cross=(v,w)=>[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]],v=cross(u,ref),vl=Math.hypot(...v),v1=v.map(x=>x/vl),v2=cross(u,v1),start=p.length/3;for(const [pt,r] of [[a,r0],[b,r1]])for(let i=0;i<6;i++){const t=i*Math.PI/3;p.push(...pt.map((x,j)=>x+r*(v1[j]*Math.cos(t)+v2[j]*Math.sin(t))));}for(let i=0;i<6;i++){const j=(i+1)%6;idx.push(start+i,start+j,start+6+i,start+j,start+6+j,start+6+i);}}tube([0,0,0],[0,height,0],radius,radius*.2);for(let i=0;i<branches;i++){const a=S.hash(seed,i,0)*Math.PI*2,y=height*(.45+.45*S.hash(seed,i,1)),len=height*(.15+.15*S.hash(seed,i,2));tube([0,y,0],[Math.cos(a)*len,y+len*.5,Math.sin(a)*len],radius*.4,radius*.06);}return {positions:Float32Array.from(p),indices:Uint32Array.from(idx)};}
function bytes(c){return Object.values(c).reduce((s,v)=>s+(ArrayBuffer.isView(v)?v.byteLength:0),0);}
class Stream{constructor(o={}){this.options=Object.freeze({...config(o),resolution:int(o.resolution??32,8,128)});if(this.options.resolution&(this.options.resolution-1))throw RangeError("Power of two resolution");this.cache=new U.BudgetCache(int(o.bytes??16777216,1024,536870912));this.radius=int(o.radius??2,0,8);this.pending=[];this.active=new Map();this.activeBytes=0;}update(x,z){num(x,-1e7,1e7);num(z,-1e7,1e7);const {span}=this.options,cx=Math.floor(x/span),cz=Math.floor(z/span),wanted=new Map();for(let j=-this.radius;j<=this.radius;j++)for(let i=-this.radius;i<=this.radius;i++){const d=Math.max(Math.abs(i),Math.abs(j)),lod=Math.min(d>1?1:0,Math.log2(this.options.resolution)-1),key=`${cx+i}:${cz+j}:${lod}`;wanted.set(key,{cx:cx+i,cz:cz+j,lod,d});}for(const k of this.active.keys())if(!wanted.has(k)){this.activeBytes-=bytes(this.active.get(k));this.active.delete(k);}this.pending=[...wanted].filter(([k])=>!this.active.has(k)).sort((a,b)=>a[1].d-b[1].d);return this.pending.length;}step(max=1){int(max,0,16);let done=0;while(done<max&&this.pending.length){const [key,o]=this.pending.shift();let c=this.cache.get(key);if(!c){c=generate({...this.options,...o});const b=bytes(c);if(b<=this.cache.limit)this.cache.set(key,c,b);}const cost=bytes(c);if(this.activeBytes+cost>this.cache.limit){done++;continue;}this.active.set(key,c);this.activeBytes+=cost;done++;}return done;}clear(){this.active.clear();this.activeBytes=0;this.pending=[];this.cache.clear();}}
// One owner per region; active views share the same allocation as the LRU.
function regionBytes(value){const seen=new Set(),buffers=new Set();let total=0;function visit(v){if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);if(ArrayBuffer.isView(v)){if(!buffers.has(v.buffer)){buffers.add(v.buffer);total+=v.buffer.byteLength;}return;}for(const x of Object.values(v))visit(x);}visit(value);return total;}
class RegionalStream{
 constructor(o={}){this.options={...config(o),resolution:int(o.resolution??32,8,128),chunksX:int(o.chunksX??2,1,8),chunksZ:int(o.chunksZ??2,1,8),erosion:o.erosion===false?false:{...o.erosion},hydrology:{...o.hydrology},boundaryBuffer:int(o.boundaryBuffer??2,1,16)};this.limit=int(o.bytes??16777216,1024,536870912);this.radius=int(o.radius??1,0,4);this.maxRadius=this.radius;this.framePressure=0;this.lastPosition=null;this.profile=o.mobileProfile??'legacy';if(!['legacy','safe','balanced','ultra'].includes(this.profile))throw Error('Mobile profile');this.trimmed=0;this.cache=new Map();this.active=new Map();this.pending=[];this.used=0;this.rejected=0;this.history=new Map();this.historyUsed=0;this.historyLimit=int(o.historyBytes??0,0,this.limit);this.hydroLimit=int(o.hydrologyCacheBytes??0,0,this.limit-this.historyLimit);this.hydroCache=new Map();this.hydroUsed=0;this.hydroHits=0;this.hydroMisses=0;this.hydroSolver=o.hydrologySolver??'incremental';if(!['incremental','full','adaptive'].includes(this.hydroSolver))throw Error('Hydrology solver');this.solverStats=new Map();this.hydroBypasses=0;this.poolLimit=int(o.hydrologyPoolBytes??0,0,this.limit-this.historyLimit-this.hydroLimit);this.hydroPool=new HydrologyBufferPool(this.poolLimit);this.journalLimit=int(o.terrainJournalBytes??0,0,this.limit-this.historyLimit-this.hydroLimit-this.poolLimit);this.terrainJournal=new Map();this.journalUsed=0;}
 remember(key,value){if(!this.historyLimit)return;const grid=value.grid, cost=grid.data.byteLength;if(cost>this.historyLimit)return;while(this.historyUsed+cost>this.historyLimit&&this.history.size){const k=this.history.keys().next().value;this.historyUsed-=this.history.get(k).grid.data.byteLength;this.history.delete(k);}this.history.set(key,{origin:value.origin.slice(),chunks:[{...value.chunks[0],positions:undefined,normals:undefined}],grid:{width:grid.width,height:grid.height,data:grid.data.slice()}});const r=this.history.get(key);r.chunks=[{span:r.chunks[0].span,n:r.chunks[0].n,lod:r.chunks[0].lod}];this.historyUsed+=cost;}
 update(x,z){num(x,-1e7,1e7);num(z,-1e7,1e7);this.lastPosition=[x,z];const o=this.options,rx=Math.floor(x/(o.span*o.chunksX)),rz=Math.floor(z/(o.span*o.chunksZ)),wanted=[];for(let j=-this.radius;j<=this.radius;j++)for(let i=-this.radius;i<=this.radius;i++)wanted.push({key:`${rx+i}:${rz+j}`,cx:(rx+i)*o.chunksX,cz:(rz+j)*o.chunksZ,d:Math.max(Math.abs(i),Math.abs(j))});wanted.sort((a,b)=>a.d-b.d);this.active.clear();this.pending=[];for(const w of wanted){const e=this.cache.get(w.key);if(e){this.cache.delete(w.key);this.cache.set(w.key,e);this.active.set(w.key,e.value);}else this.pending.push(w);}return this.pending.length;}
 trimInactive(retain=0){int(retain,0,81);const keys=[...this.cache.keys()].filter(k=>!this.active.has(k));let freed=0;for(const k of keys.slice(0,Math.max(0,keys.length-retain))){const e=this.cache.get(k);this.remember(k,e.value);this.cache.delete(k);this.used-=e.cost;freed+=e.cost;this.trimmed++;}return freed;}
 adaptFrame(ms,target=this.profile==='safe'?33.33:16.67){num(ms,0,10000);num(target,1,1000);this.framePressure=ms>target*1.2?Math.max(0,this.framePressure)+1:ms<target*.8?Math.min(0,this.framePressure)-1:0;const before=this.radius;if(this.framePressure>=8){this.radius=Math.max(0,this.radius-1);this.framePressure=0;}else if(this.framePressure<=-60){this.radius=Math.min(this.maxRadius,this.radius+1);this.framePressure=0;}if(before!==this.radius&&this.lastPosition){this.update(...this.lastPosition);if(before>this.radius&&this.profile!=='legacy')this.trimInactive({safe:0,balanced:2,ultra:8}[this.profile]);}return this.radius;}
 step(max=1){int(max,0,16);let done=0;while(done<max&&this.pending.length){const w=this.pending.shift();this.accept(w,region({...this.options,cx:w.cx,cz:w.cz}));done++;}return done;}
 accept(w,value){const edits=this.terrainJournal.get(w.key);if(edits)mutateRegion(value,[...edits].map(([index,height])=>({index,height})),this.options.hydrology);const cost=regionBytes(value);if(cost>this.limit-this.historyLimit-this.hydroLimit-this.poolLimit-this.journalLimit){this.rejected++;return false;}while(this.used+cost>this.limit-this.historyLimit-this.hydroLimit-this.poolLimit-this.journalLimit){const key=[...this.cache.keys()].find(k=>!this.active.has(k));if(key===undefined)break;const old=this.cache.get(key);this.used-=old.cost;this.remember(key,old.value);this.cache.delete(key);}if(this.used+cost>this.limit-this.historyLimit-this.hydroLimit-this.poolLimit-this.journalLimit){this.rejected++;return false;}if(this.history.has(w.key)){this.historyUsed-=this.history.get(w.key).grid.data.byteLength;this.history.delete(w.key);}this.cache.set(w.key,{value,cost});this.active.set(w.key,value);this.used+=cost;return true;}
 cachedHydrology(mode,regions,options){
 if(!this.hydroLimit)return crossHydrology(regions,options,null,this.hydroPool);
 const started=performance.now();
 const key=JSON.stringify([options.rainfall??1,options.threshold??12,options.fallSlope??2,!!options.allowGaps]);
 const metadata=r=>JSON.stringify([r.origin,r.grid.width,r.grid.height,r.chunks[0].span,r.chunks[0].n,r.chunks[0].lod]);
 const old=this.hydroCache.get(mode);
 if(old&&old.key===key&&old.inputs.length===regions.length&&regions.every((r,i)=>metadata(r)===old.inputs[i].meta&&r.grid.data.length===old.inputs[i].data.length&&r.grid.data.every((v,j)=>v===old.inputs[i].data[j]))){this.hydroHits++;return structuredClone(old.result);}
 this.hydroMisses++;if(old){this.hydroUsed-=old.cost;this.hydroCache.delete(mode);}
 const same=old&&old.key===key&&old.inputs.length===regions.length&&regions.every((r,i)=>metadata(r)===old.inputs[i].meta);
 const state=same?{...old.state}:{};
 const bucket=regions.map(r=>`${r.grid.width}x${r.grid.height}`).join(',');
 const stats=this.solverStats.get(bucket)??{full:0,incremental:0,fullCount:0,incrementalCount:0};
 const total=stats.fullCount+stats.incrementalCount+(stats.bypassCount??0);
 const record=(method,elapsed)=>{const count=stats[method+'Count']??0;const samples=(stats[method+'Samples']??=[]);samples.push(elapsed);if(samples.length>9)samples.shift();const sorted=samples.slice().sort((a,b)=>a-b);stats[method]=sorted[Math.floor(sorted.length/2)];stats[method+'Count']=count+1;if(!this.solverStats.has(bucket)&&this.solverStats.size>=32)this.solverStats.delete(this.solverStats.keys().next().value);this.solverStats.set(bucket,stats);};
 let choice='full';
 if(this.hydroSolver==='adaptive'){
 if(stats.fullCount<4)choice='full';else if(stats.incrementalCount<4)choice=same?'incremental':'full';else if((stats.bypassCount??0)<4)choice='bypass';else{
 const available=same?['full','incremental','bypass']:['full','bypass'];
 const best=available.reduce((a,b)=>stats[a]<=stats[b]?a:b);
 const current=available.includes(stats.preferred)?stats.preferred:best;
 stats.preferred=stats[best]<stats[current]*.85?best:current;
 choice=stats.preferred;
 if(total%32===0)choice=available.filter(m=>m!==choice).sort((a,b)=>stats[a+'Count']-stats[b+'Count'])[0]??choice;
 }
 }else if(same&&this.hydroSolver==='incremental')choice='incremental';
 if(choice==='bypass'){const result=crossHydrology(regions,options,null,this.hydroPool);record('bypass',performance.now()-started);this.hydroBypasses++;return result;}
 const method=choice;
 state.forceFull=method==='full';
 const result=crossHydrology(regions,options,state,this.hydroPool);

 const snapshot=state.capture;
 const cost=snapshot.data.byteLength+regionBytes(result)+regions.reduce((n,r)=>n+r.grid.data.byteLength,0);
 if(cost<=this.hydroLimit){while(this.hydroUsed+cost>this.hydroLimit&&this.hydroCache.size){const k=this.hydroCache.keys().next().value;this.hydroUsed-=this.hydroCache.get(k).cost;this.hydroCache.delete(k);}const retained=structuredClone(result);this.hydroCache.set(mode,{key,cost,inputs:regions.map(r=>({meta:metadata(r),data:r.grid.data.slice()})),result:retained,state:{...snapshot,result:retained}});this.hydroUsed+=cost;}
 record(method,performance.now()-started);
 return result;
 }
 editTerrain(key,edits){const r=this.active.get(key);if(!r)throw Error('Inactive region');let journal,cost=0;if(this.journalLimit){const changes=prepareRegionEdits(r,edits).changes,old=this.terrainJournal.get(key);if(changes.size){journal=new Map(old);for(const [i,v] of changes)journal.set(i,v);cost=8*(journal.size-(old?.size??0))+(old?0:32);if(this.journalUsed+cost>this.journalLimit)throw RangeError('Terrain journal budget');}}const result=mutateRegion(r,edits,this.options.hydrology);if(result.changedCells){if(journal){this.terrainJournal.set(key,journal);this.journalUsed+=cost;}this.hydroCache.clear();this.hydroUsed=0;}return result;}
 sculptTerrain(key,brush){const r=this.active.get(key);if(!r)throw Error('Inactive region');return this.editTerrain(key,terrainBrush(r,brush));}
 surfaceAt(x,z){num(x,-1e7,1e7);num(z,-1e7,1e7);for(const r of this.active.values())for(const c of r.chunks)if(x>=c.origin[0]&&x<=c.origin[0]+c.span&&z>=c.origin[2]&&z<=c.origin[2]+c.span)return sampleSurface(c,x,z);return null;}
 crossHydrology(options={}){return this.cachedHydrology('active',[...this.active.values()],{...this.options.hydrology,...options});}
 persistentHydrology(options={}){const regions=new Map(this.history);for(const [k,e] of this.cache)regions.set(k,e.value);return this.cachedHydrology('persistent',[...regions.values()],{...this.options.hydrology,...options,allowGaps:true});}
 status(){return {mobileProfile:this.profile,trimmedRegions:this.trimmed,bytes:this.used+this.historyUsed+this.hydroUsed+this.hydroPool.used+this.journalUsed,terrainJournalBytes:this.journalUsed,terrainJournalRegions:this.terrainJournal.size,hydrologyPoolBytes:this.hydroPool.used,hydrologyPoolHits:this.hydroPool.hits,hydrologyCacheBytes:this.hydroUsed,hydrologyCacheHits:this.hydroHits,hydrologyBypasses:this.hydroBypasses,hydrologyCacheMisses:this.hydroMisses,budget:this.limit,historyBytes:this.historyUsed,historyRegions:this.history.size,cached:this.cache.size,active:this.active.size,pending:this.pending.length,rejected:this.rejected};}
 clear(){this.terrainJournal.clear();this.journalUsed=0;this.hydroPool.clear();this.solverStats.clear();this.hydroBypasses=0;this.trimmed=0;this.hydroCache.clear();this.hydroUsed=0;this.hydroHits=0;this.hydroMisses=0;this.history.clear();this.historyUsed=0;this.cache.clear();this.active.clear();this.pending=[];this.used=0;this.rejected=0;}
}
// One in-flight worker job; cancellation terminates the worker, not merely its callback.
class AsyncRegionalStream extends RegionalStream {
 constructor(o={}){super(o);this.workerFactory=o.workerFactory??(()=>new Worker(o.workerURL??'KwFX/terrain/kw-terrain-worker.js'));this.job=null;this.worker=null;this.serial=0;this.hydroJob=null;this.hydroWorker=null;this.hydroWorkerFactory=o.hydroWorkerFactory??this.workerFactory;this.workerHydrologyCacheBytes=int(o.workerHydrologyCacheBytes??0,0,this.limit);this.differentialHydrology=!!o.differentialHydrology;this.hydroSync=null;this.hydroTransferred=0;this.hydroDirty=new Map();this.hydroSparseCopies=0;this.hydroSnapshotLimit=int(o.hydrologySnapshotBytes??Math.min(this.limit,4194304),0,this.limit);}
 stopWorker(){if(this.worker){this.worker.terminate();this.worker=null;}}
 cancel(){if(this.job){const j=this.job;this.job=null;this.stopWorker();this.pending.unshift(j.w);j.resolve(false);}}
 update(x,z){const before=[...this.active.keys()].join("|");const count=super.update(x,z);if(before!==[...this.active.keys()].join("|"))this.cancelHydrology();if(this.job){const i=this.pending.findIndex(w=>w.key===this.job.w.key);if(i>=0)this.pending.splice(i,1);else{this.cancel();this.pending.shift();}}return this.pending.length;}
 accept(w,value){const added=super.accept(w,value);if(added)this.cancelHydrology();return added;}
 trimInactive(retain=0){const freed=super.trimInactive(retain);if(freed&&this.hydroJob?.persistent)this.cancelHydrology();return freed;}
 step(max=1){if(this.job)throw Error('Async terrain job active');return super.step(max);}
 stepAsync(){if(this.job)throw Error('Async terrain job active');if(!this.pending.length)return Promise.resolve(false);const w=this.pending.shift();let worker;try{worker=this.worker??(this.worker=this.workerFactory());}catch(e){this.pending.unshift(w);return Promise.reject(e);}const id=++this.serial;return new Promise((resolve,reject)=>{const job={worker,resolve,w};this.job=job;const finish=(error,value)=>{if(this.job!==job)return;this.job=null;if(error){this.stopWorker();this.pending.unshift(w);reject(error);return;}try{resolve(this.accept(w,value));}catch(e){this.pending.unshift(w);reject(e);}};worker.onmessage=({data})=>{if(data.id===id)finish(data.error?Error(data.error):null,data.result);};worker.onerror=e=>finish(Error(e.message??'Terrain worker error'));try{worker.postMessage({id,type:'region',options:{...this.options,cx:w.cx,cz:w.cz}});}catch(e){finish(e);}});}
 editTerrain(key,edits){const result=super.editTerrain(key,edits);if(result.changedCells){this.cancelHydrology();let dirty=this.hydroDirty.get(key);if(!dirty)this.hydroDirty.set(key,dirty=new Set());for(const i of result.indices)dirty.add(i);}return result;}
 editHydrologyAltitude(key,index,height){const r=this.active.get(key);if(!r)throw Error('Inactive region');int(index,0,r.grid.data.length-1);if(!Number.isFinite(height)||!Number.isFinite(Math.fround(height)))throw RangeError('Altitude');this.cancelHydrology();r.grid.data[index]=height;let dirty=this.hydroDirty.get(key);if(!dirty)this.hydroDirty.set(key,dirty=new Set());dirty.add(index);return r.grid.data[index];}
 stopHydroWorker(){this.hydroSync=null;this.hydroDirty.clear();if(this.hydroWorker){this.hydroWorker.terminate();this.hydroWorker=null;}}
 cancelHydrology(){const j=this.hydroJob;if(!j)return false;this.hydroJob=null;this.stopHydroWorker();j.resolve(null);return true;}
 hydrologyAsync(options={},persistent=false){if(this.hydroJob)throw Error('Async hydrology job active');const regions=persistent?new Map([...this.history,...[...this.cache].map(([k,e])=>[k,e.value])]):this.active;const values=[...regions.values()];const cost=values.reduce((n,r)=>n+r.grid.data.byteLength,0);if(cost>this.hydroSnapshotLimit)return Promise.reject(RangeError('Hydrology snapshot budget'));const snapshot=values.map(r=>({origin:r.origin.slice(),chunks:[{span:r.chunks[0].span,n:r.chunks[0].n,lod:r.chunks[0].lod}],grid:{width:r.grid.width,height:r.grid.height,data:r.grid.data}}));const mode=persistent?'persistent':'active';const meta=r=>JSON.stringify([r.origin,r.chunks[0].span,r.chunks[0].n,r.chunks[0].lod,r.grid.width,r.grid.height]);const signature=JSON.stringify(snapshot.map(meta));const old=this.hydroSync;const differential=this.differentialHydrology;const idNext=this.serial+1;let sync=null, payload=snapshot, transfers=snapshot.map(r=>r.grid.data.buffer);if(differential){if(super.status().bytes+this.workerHydrologyCacheBytes+cost*3+(old?.cost??0)>this.limit)return Promise.reject(RangeError('Hydrology synchronization budget'));sync={version:idNext,signature,mode,cost,snapshot};if(old&&old.signature===signature&&old.mode===mode){const patches=snapshot.map((r,k)=>{const indices=[],heights=[];r.grid.data.forEach((v,i)=>{if(!Object.is(v,old.snapshot[k].grid.data[i])){indices.push(i);heights.push(v);}});return {indices:Uint32Array.from(indices),heights:Float64Array.from(heights)};});const size=patches.reduce((n,p)=>n+p.indices.byteLength+p.heights.byteLength,0);if(size<cost){for(let k=0;k<snapshot.length;k++){const retained=old.snapshot[k].grid.data;for(let j=0;j<patches[k].indices.length;j++)retained[patches[k].indices[j]]=patches[k].heights[j];snapshot[k].grid.data=retained;}this.hydroSparseCopies++;payload=null;transfers=patches.flatMap(p=>[p.indices.buffer,p.heights.buffer]);sync.message={base:old.version,version:idNext,patches};}}if(!sync.message){for(const r of snapshot)r.grid.data=r.grid.data.slice();payload=structuredClone(snapshot);transfers=payload.map(r=>r.grid.data.buffer);sync.message={version:idNext};}}else{for(const r of snapshot)r.grid.data=r.grid.data.slice();transfers=snapshot.map(r=>r.grid.data.buffer);}const opts={...this.options.hydrology,...options,...(persistent?{allowGaps:true}:{})};let worker;try{worker=this.hydroWorker??(this.hydroWorker=this.hydroWorkerFactory());}catch(e){this.stopHydroWorker();return Promise.reject(e);}const id=++this.serial;return new Promise((resolve,reject)=>{const job={worker,resolve,persistent};this.hydroJob=job;const finish=(error,result)=>{if(this.hydroJob!==job)return;this.hydroJob=null;if(error){this.stopHydroWorker();reject(error);}else {if(sync){this.hydroSync=sync;this.hydroDirty.clear();delete sync.message;const current=[...(persistent?new Map([...this.history,...[...this.cache].map(([k,e])=>[k,e.value])]):this.active).values()];if(JSON.stringify(current.map(meta))!==signature||current.some((r,k)=>r.grid.data.some((v,i)=>!Object.is(v,snapshot[k].grid.data[i])))){resolve(null);return;}}resolve(result);}};worker.onmessage=({data})=>{if(data.id===id)finish(data.error?Error(data.error):sync&&data.syncVersion!==id?Error('Hydrology synchronization acknowledgement'):null,data.result);};worker.onerror=e=>finish(Error(e.message??'Hydrology worker error'));worker.onmessageerror=()=>finish(Error('Hydrology message error'));try{this.hydroTransferred+=transfers.reduce((n,b)=>n+b.byteLength,0);worker.postMessage({id,type:'crossHydrology',regions:payload,options:opts,workerCacheBytes:this.workerHydrologyCacheBytes,solver:this.hydroSolver,mode,sync:sync?.message},transfers);}catch(e){finish(e);}});}
 crossHydrologyAsync(options={}){return this.hydrologyAsync(options);}
 persistentHydrologyAsync(options={}){return this.hydrologyAsync(options,true);}
 clear(){this.cancelHydrology();this.stopHydroWorker();this.cancel();this.stopWorker();super.clear();}

 status(){return {...super.status(),inFlight:this.job?1:0,hydrologyInFlight:this.hydroJob?1:0,hydrologyTransferredBytes:this.hydroTransferred,hydrologySyncBytes:this.hydroSync?.cost??0,hydrologyDirtyRegions:this.hydroDirty.size,hydrologySparseCopies:this.hydroSparseCopies};}
}
g.KwTerrain=Object.freeze({version:'7.0-preview.2',config,sampler,generate,stitch,erosion,reconstruct,erodeMesh,rivers,hydrology,crossHydrology,region,mutateRegion,terrainBrush,sampleSurface,caveDensity,tunnelDensity,densityVolume,sampleDensity,meshDensity,treeMesh,bytes,Stream,RegionalStream,AsyncRegionalStream,regionBytes});
})(globalThis);
