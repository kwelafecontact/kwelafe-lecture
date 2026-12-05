/* KwFX Preview 3 — additive Canvas2D renderer. */
(function(g){'use strict';
const finite=(x,n)=>{if(!Number.isFinite(x))throw RangeError(n);return x;}, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function limit(x,a,b){finite(x,'number');if(x<a||x>b)throw RangeError('budget');return x;}
// Closed-form damped oscillator: stable even for stiff settings and large frames.
function spring(state,target,dt,{frequency=5,damping=.8}={}){
  limit(dt,0,.25);limit(frequency,.01,30);limit(damping,0,4);finite(target,'target');
  const x=finite(state.x,'x')-target,v=finite(state.v,'v'),w=2*Math.PI*frequency,k=damping*w;
  let C,S;
  if(Math.abs(damping-1)<1e-6){const e=Math.exp(-k*dt);C=e;S=dt*e;}
  else if(damping<1){const q=Math.sqrt(w*w-k*k),e=Math.exp(-k*dt);C=e*Math.cos(q*dt);S=e*Math.sin(q*dt)/q;}
  else{const q=Math.sqrt(k*k-w*w),a=Math.exp((-k+q)*dt),b=Math.exp((-k-q)*dt);C=(a+b)/2;S=(a-b)/(2*q);}
  return {x:target+x*C+(v+k*x)*S,v:v*C-(k*v+w*w*x)*S};
}
// Area-preserving deformation composed with the existing sprite scales.
function squashStretch(factor=1,axis='x'){limit(factor,.2,5);if(axis!=='x'&&axis!=='y')throw RangeError('deformation axis');return axis==='x'?{sx:factor,sy:1/factor}:{sx:1/factor,sy:factor};}
function spriteScale(s){const d=s.deformation?squashStretch(s.deformation.factor,s.deformation.axis):{sx:1,sy:1};return {sx:(s.sx??1)*d.sx,sy:(s.sy??1)*d.sy};}
// A normalized regular UV grid mapped to deformed vertices. No mutable mesh buffers escape.
const meshData=new WeakMap();
function spriteMesh({columns=2,rows=2,offsets}={}){
  for(const n of [columns,rows])if(!Number.isInteger(n)||n<1||n>32)throw RangeError('mesh divisions');
  const count=(columns+1)*(rows+1);if(offsets!==undefined&&offsets.length!==count*2)throw RangeError('mesh offsets');
  const points=[],triangles=[];let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){const i=points.length*2,u=x/columns,v=y/rows,X=u+limit(offsets?.[i]??0,-2,2),Y=v+limit(offsets?.[i+1]??0,-2,2);points.push([u,v,X,Y]);minX=Math.min(minX,X);minY=Math.min(minY,Y);maxX=Math.max(maxX,X);maxY=Math.max(maxY,Y);}
  function triangle(i,j,k){const [p,q,r]=[points[i],points[j],points[k]],du=q[0]-p[0],dv=q[1]-p[1],eu=r[0]-p[0],ev=r[1]-p[1],det=du*ev-dv*eu;const a=((q[2]-p[2])*ev-(r[2]-p[2])*dv)/det,c=((r[2]-p[2])*du-(q[2]-p[2])*eu)/det,b=((q[3]-p[3])*ev-(r[3]-p[3])*dv)/det,d=((r[3]-p[3])*du-(q[3]-p[3])*eu)/det,e=p[2]-a*p[0]-c*p[1],f=p[3]-b*p[0]-d*p[1],D=a*d-b*c;if(D<=1e-8)throw RangeError('folded mesh triangle');triangles.push({p,q,r,a,b,c,d,e,f,D});}
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){const i=y*(columns+1)+x,j=i+columns+1;triangle(i,i+1,j+1);triangle(i,j+1,j);}
  const mesh=Object.freeze({columns,rows,triangleCount:triangles.length,bounds:Object.freeze({minX,minY,maxX,maxY})});meshData.set(mesh,triangles);return mesh;
}
function meshTriangles(mesh){const t=meshData.get(mesh);if(!t)throw TypeError('invalid sprite mesh');return t;}
function meshUV(mesh,x,y){const triangles=meshTriangles(mesh);for(let i=triangles.length-1;i>=0;i--){const {p,q,r,a,b,c,d,e,f,D}=triangles[i],dx=x-e,dy=y-f,u=(d*dx-c*dy)/D,v=(a*dy-b*dx)/D;const cross=(P,Q)=>(Q[0]-P[0])*(v-P[1])-(Q[1]-P[1])*(u-P[0]);if(cross(p,q)>=-1e-10&&cross(q,r)>=-1e-10&&cross(r,p)>=-1e-10)return {u:clamp(u,0,1),v:clamp(v,0,1)};}return null;}
function drawMesh(ctx,s,x,y){const t=meshTriangles(s.mesh),image=s.atlas?s.atlas.image:s.image,frame=s.atlas?s.atlas.get(s.frame):null;ctx.translate(x,y);ctx.scale(s.w,s.h);for(const {p,q,r,a,b,c,d,e,f} of t){ctx.save();try{ctx.beginPath();ctx.moveTo(p[2],p[3]);ctx.lineTo(q[2],q[3]);ctx.lineTo(r[2],r[3]);ctx.closePath();ctx.clip();ctx.transform(a,b,c,d,e,f);if(frame)ctx.drawImage(image,frame.x,frame.y,frame.w,frame.h,0,0,1,1);else if(image)ctx.drawImage(image,0,0,1,1);else{ctx.fillStyle=s.color??'#fff';ctx.fillRect(0,0,1,1);}}finally{ctx.restore();}}}
// Compact immutable alpha mask, one bit per source pixel. Host supplies frame-local RGBA or alpha bytes.
function alphaMask(data,width,height,{threshold=1,rgba=true}={}){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4194304)throw RangeError('mask dimensions');if(!Number.isInteger(threshold)||threshold<1||threshold>255)throw RangeError('alpha threshold');const n=width*height;if(!(data instanceof Uint8Array||data instanceof Uint8ClampedArray)||data.length!==n*(rgba?4:1))throw RangeError('mask data');const bits=new Uint8Array(Math.ceil(n/8));for(let i=0;i<n;i++)if(data[rgba?4*i+3:i]>=threshold)bits[i>>3]|=1<<(i&7);return Object.freeze({width,height,bytes:bits.byteLength,test(u,v){if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)return false;const i=Math.min(width-1,Math.floor(u*width))+Math.min(height-1,Math.floor(v*height))*width;return !!(bits[i>>3]&(1<<(i&7)));}});}
// Screen-plane soft contact shadow, intentionally independent of sprite deformation.
function drawContactShadow(ctx,s,c){const o=s.contactShadow,p=s.parallax??1,r=limit(o.radius??s.w*.4,.01,4096),h=limit(o.height??r*.3,.01,4096),opacity=limit(o.opacity??.25,0,1),x=s.x-c.x*p+finite(o.x??0,'shadow x'),y=s.y-c.y*p+finite(o.y??s.h*(1-(s.anchorY??.5)),'shadow y');ctx.save();try{ctx.translate(x,y);ctx.scale(r,h);ctx.globalAlpha=opacity*clamp(s.alpha??1,0,1);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,o.color??'#000');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);}finally{ctx.restore();}}
// Optional screen-space occlusion masks for orthographic KwHybrid scenes.
function validPolygon(p,min=3,max=4){if(!Array.isArray(p)||p.length<min||p.length>max||p.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)))throw RangeError('occlusion polygon');return p;}
function containsPolygon(p,x,y){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i],cross=(c-a)*(y-b)-(d-b)*(x-a);if(Math.abs(cross)<1e-8&&x>=Math.min(a,c)&&x<=Math.max(a,c)&&y>=Math.min(b,d)&&y<=Math.max(b,d))return true;if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
function polygonPath(ctx,p){ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);ctx.closePath();}
function maskSprite(ctx,polygons,w,h){for(const p of polygons){ctx.beginPath();ctx.rect(0,0,w,h);polygonPath(ctx,p);ctx.clip('evenodd');}}
// Inverse of the exact camera, anchor, scale and rotation transform used by Renderer.
function hitTest(s,x,y,camera={x:0,y:0}){finite(x,'hit x');finite(y,'hit y');if(s.occlusionPolygons?.some(p=>containsPolygon(p,x,y)))return null;const {sx,sy}=spriteScale(s);if(!sx||!sy||s.w<=0||s.h<=0||(s.alpha??1)<=0||s.interactive===false)return null;const p=s.parallax??1,a=s.rotation??0,co=Math.cos(a),si=Math.sin(a),dx=x-(s.x-camera.x*p),dy=y-(s.y-camera.y*p),u=(dx*co+dy*si)/sx+s.w*(s.anchorX??.5),v=(-dx*si+dy*co)/sy+s.h*(s.anchorY??.5);const uv=s.mesh?meshUV(s.mesh,u/s.w,v/s.h):u>=0&&u<=s.w&&v>=0&&v<=s.h?{u:u/s.w,v:v/s.h}:null;if(!uv||s.alphaMask&&!s.alphaMask.test(uv.u,uv.v))return null;return {x:uv.u*s.w,y:uv.v*s.h,...uv};}
function pick(sprites,x,y,camera){const ordered=sortSprites(sprites);for(let i=ordered.length-1;i>=0;i--){const sprite=ordered[i],hit=hitTest(sprite,x,y,camera);if(hit)return {sprite,...hit};}return null;}
// Variable-duration animation, compiled once; O(log n) frame sampling.
function flipbook(frames,{loop=true}={}){if(!Array.isArray(frames)||!frames.length||frames.length>4096)throw RangeError('flipbook frames');let duration=0;const items=frames.map(({frame,duration:dt})=>{limit(dt,.001,3600);duration+=dt;return Object.freeze({frame,end:duration});});return Object.freeze({duration,at(t){limit(t,0,1e12);if(!loop&&t>=duration)return items.at(-1).frame;const time=loop?t%duration:t;let lo=0,hi=items.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(time<items[mid].end)hi=mid;else lo=mid+1;}return items[lo].frame;}});}
// Per-instance playback state, separate from shared immutable flipbook assets.
function flipbookPlayer(frames,{loop=true,rate=1,paused=false}={}){const book=flipbook(frames,{loop});limit(rate,0,16);let time=0,stopped=!!paused;const state=()=>({time,frame:book.at(time),paused:stopped,finished:!loop&&time>=book.duration,rate});return Object.freeze({duration:book.duration,status:state,step(dt){limit(dt,0,.25);if(!stopped){time+=dt*rate;time=loop?time%book.duration:Math.min(time,book.duration);}return state();},seek(t){limit(t,0,1e12);time=loop?t%book.duration:Math.min(t,book.duration);return state();},pause(){stopped=true;return state();},play(){stopped=false;return state();},setRate(v){rate=limit(v,0,16);return state();}});}
function visible(s,c,w,h){
  const {sx:u,sy:v}=spriteScale(s),a=s.rotation??0,p=s.parallax??1,co=Math.cos(a),si=Math.sin(a);
  const b=s.mesh?(meshTriangles(s.mesh),s.mesh.bounds):{minX:0,maxX:1,minY:0,maxY:1};
  const x=(s.x-c.x*p),y=(s.y-c.y*p),cx=s.w*((b.minX+b.maxX)*.5-(s.anchorX??.5))*u,cy=s.h*((b.minY+b.maxY)*.5-(s.anchorY??.5))*v;
  const X=x+cx*co-cy*si,Y=y+cx*si+cy*co;
  const hw=(Math.abs(s.w*(b.maxX-b.minX)*u*co)+Math.abs(s.h*(b.maxY-b.minY)*v*si))*.5,hh=(Math.abs(s.w*(b.maxX-b.minX)*u*si)+Math.abs(s.h*(b.maxY-b.minY)*v*co))*.5;
  // Canvas shadows use device pixels + implementation-dependent blur spread.
  // Leave them eligible rather than culling across uncertain logical bounds.
  if(s.shadow||s.contactShadow)return true;
  return X+hw>=0&&X-hw<=w&&Y+hh>=0&&Y-hh<=h;
}
function sortSprites(s){return s.map((v,i)=>({v,i})).sort((a,b)=>(a.v.layer??0)-(b.v.layer??0)||(a.v.depth??a.v.y)-(b.v.depth??b.v.y)||a.i-b.i).map(e=>e.v);}
class Atlas{constructor(image,frames){this.image=image;this.frames=new Map();for(const [key,f] of Object.entries(frames)){const {x,y,w,h}=f;for(const v of [x,y,w,h])finite(v,'frame');if(x<0||y<0||w<=0||h<=0||x+w>image.width||y+h>image.height)throw RangeError('atlas bounds');this.frames.set(key,Object.freeze({x,y,w,h}));}}get(key){const f=this.frames.get(key);if(!f)throw Error('unknown frame '+key);return f;}}
class Particles{constructor(capacity=512,seed=1){if(!Number.isInteger(capacity)||capacity<1||capacity>16384)throw RangeError('capacity');this.capacity=capacity;this.seed=seed>>>0;this.items=[];this.pool=[];}random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}emit(x,y,count=1,{speed=80,life=.6,size=4,color='#fff',gravity=0}={}){for(const v of [x,y,gravity])finite(v,'particle');limit(speed,0,10000);limit(life,.001,120);limit(size,.01,1000);limit(count,0,16384);let n=0;for(;n<Math.floor(count)&&this.items.length<this.capacity;n++){const a=this.random()*Math.PI*2,s=speed*(.5+.5*this.random());this.items.push(Object.assign(this.pool.pop()||{},{x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:life,size,color,gravity}));}return n;}step(dt){limit(dt,0,.25);for(let i=this.items.length-1;i>=0;i--){const p=this.items[i];p.life-=dt;if(p.life<=0){this.pool.push(p);this.items[i]=this.items[this.items.length-1];this.items.pop();continue;}p.vy+=p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}}draw(ctx,camera={x:0,y:0}){ctx.save();for(const p of this.items){ctx.globalAlpha=p.life/p.max;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x-camera.x,p.y-camera.y,p.size,0,Math.PI*2);ctx.fill();}ctx.restore();}}
class Quality{constructor({target=60,min=.5,max=2,scale=1}={}){this.target=limit(target,15,120);this.min=limit(min,.25,4);this.max=limit(max,this.min,4);this.scale=limit(scale,min,max);this.avg=1000/target;this.frames=0;}sample(ms){limit(ms,0,10000);this.avg=.95*this.avg+.05*ms;if(++this.frames%30===0){const goal=1000/this.target;if(this.avg>goal*1.15)this.scale=Math.max(this.min,this.scale-.125);else if(this.avg<goal*.8)this.scale=Math.min(this.max,this.scale+.125);}return this.scale;}}
function wind(x,t,{amplitude=.08,frequency=1}={}){return Math.sin(x*.017+t*frequency)*amplitude+Math.sin(x*.043+t*frequency*1.7)*amplitude*.35;}
function frameAt(t,fps,count,loop=true){limit(t,0,1e9);limit(fps,.001,240);if(!Number.isInteger(count)||count<1)throw RangeError('frames');const n=Math.floor(t*fps);return loop?n%count:Math.min(n,count-1);}
// Height-to-normal texture in image coordinates (+x right, +y down, +z towards viewer).
function normalMap2D(height,width,h,{strength=1,wrap=false}={}){
  if(!Number.isInteger(width)||!Number.isInteger(h)||width<1||h<1||width*h>4194304||height.length!==width*h)throw RangeError('normal map dimensions');
  limit(strength,0,64);for(const v of height)limit(v,0,1);
  const out=new Uint8ClampedArray(width*h*4),at=(x,y)=>height[(wrap?(y+h)%h:clamp(y,0,h-1))*width+(wrap?(x+width)%width:clamp(x,0,width-1))];
  for(let y=0;y<h;y++)for(let x=0;x<width;x++){const nx=(at(x-1,y)-at(x+1,y))*strength*.5,ny=(at(x,y-1)-at(x,y+1))*strength*.5,d=Math.sqrt(nx*nx+ny*ny+1),i=(y*width+x)*4;out[i]=255*(.5+.5*nx/d);out[i+1]=255*(.5+.5*ny/d);out[i+2]=255*(.5+.5/d);out[i+3]=255;}
  return out;
}
const srgbLinear=Float64Array.from({length:256},(_,i)=>{const s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
// 16-bit quantized linear-to-sRGB LUT: at most one 8-bit code of rounding error.
const linearSrgb=Uint8ClampedArray.from({length:65536},(_,i)=>{const v=i/65535;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055);});
function encodeLinear(v){return linearSrgb[Math.round(clamp(v,0,1)*65535)];}
// CPU texture bake. Caller supplies frame-local RGBA data and a normal map; no readback.
function lightSpriteRGBA(albedo,normals,width,height,{direction=[-.4,-.5,1],ambient=.35,intensity=.65,color=[1,1,1],out}={}){
  const n=width*height,rgba=a=>a instanceof Uint8Array||a instanceof Uint8ClampedArray;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||n>4194304||!rgba(albedo)||!rgba(normals)||albedo.length!==n*4||normals.length!==n*4)throw RangeError('lighting dimensions');
  limit(ambient,0,2);limit(intensity,0,4);if(direction.length!==3||!direction.every(Number.isFinite)||color.length!==3)throw RangeError('light vector');for(const v of color)limit(v,0,2);
  const d=Math.hypot(...direction);if(!d||!Number.isFinite(d))throw RangeError('light direction');const [lx,ly,lz]=direction.map(v=>v/d);
  if(out===undefined)out=new Uint8ClampedArray(n*4);else if(!(out instanceof Uint8ClampedArray)||out.length!==n*4||out.buffer===normals.buffer||out.buffer===albedo.buffer)throw RangeError('lighting output');
  for(let i=0;i<n*4;i+=4){const x=normals[i]/127.5-1,y=normals[i+1]/127.5-1,z=normals[i+2]/127.5-1,len=Math.sqrt(x*x+y*y+z*z),diffuse=len?Math.max(0,(x*lx+y*ly+z*lz)/len)*intensity:0;for(let k=0;k<3;k++)out[i+k]=encodeLinear(srgbLinear[albedo[i+k]]*(ambient+diffuse*color[k]));out[i+3]=albedo[i+3];}
  return out;
}
// Root-anchored foliage bending; x-only shear keeps every grid triangle oriented.
function vegetationMesh({columns=2,rows=4,x=0,time=0,amplitude=.08,frequency=1,phase=0,windStrength=1}={}){
  limit(amplitude,0,.4);limit(frequency,0,10);limit(windStrength,0,2);finite(x,'vegetation x');limit(time,0,1e9);finite(phase,'phase');
  for(const n of [columns,rows])if(!Number.isInteger(n)||n<1||n>32)throw RangeError('mesh divisions');
  const offsets=new Float32Array(2*(columns+1)*(rows+1)),bend=wind(x,time+phase,{amplitude:amplitude*windStrength,frequency});
  for(let y=0;y<=rows;y++){const f=(1-y/rows)**2;for(let col=0;col<=columns;col++)offsets[2*(y*(columns+1)+col)]=bend*f;}
  return spriteMesh({columns,rows,offsets});
}
// Repeat a tile independently in each axis, using bounded screen-space draw commands.
function parallaxTiles(layer,camera,width,height,maxTiles=4096){
  limit(width,1,16384);limit(height,1,16384);limit(maxTiles,0,100000);const w=limit(layer.w,.01,16384),h=limit(layer.h,.01,16384),px=limit(layer.parallaxX??layer.parallax??1,-4,4),py=limit(layer.parallaxY??layer.parallax??1,-4,4),x=finite(layer.x??0,'layer x')-finite(camera.x,'camera x')*px,y=finite(layer.y??0,'layer y')-finite(camera.y,'camera y')*py;
  finite(x,'tile x');finite(y,'tile y');const rx=layer.repeatX!==false,ry=layer.repeatY===true,mod=(a,b)=>((a%b)+b)%b;
  const left=rx?-mod(-x,w):x,top=ry?-mod(-y,h):y;
  const nx=rx?Math.ceil((width-left)/w):left<width&&left+w>0?1:0,ny=ry?Math.ceil((height-top)/h):top<height&&top+h>0?1:0;
  if(!nx||!ny)return [];if(nx*ny>maxTiles)throw RangeError('parallax tile budget');const tiles=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)tiles.push({x:left+i*w,y:top+j*h,w,h});return tiles;
}
function drawParallax(ctx,layer,tiles){ctx.save();try{ctx.globalAlpha=clamp(layer.alpha??1,0,1);for(const t of tiles){if(layer.image)ctx.drawImage(layer.image,t.x,t.y,t.w,t.h);else{ctx.fillStyle=layer.color??'#fff';ctx.fillRect(t.x,t.y,t.w,t.h);}}}finally{ctx.restore();}}
class Renderer{constructor(canvas,{maxPixels=4000000,maxSprites=10000,maxLights=32,maxMeshTriangles=8192,maxParallaxTiles=4096,maxOcclusionMasks=8192,maxOpaqueTriangles=8192}={}){this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('Canvas2D unavailable');this.maxPixels=limit(maxPixels,1,16000000);this.maxSprites=limit(maxSprites,1,100000);this.maxLights=limit(maxLights,0,128);this.maxMeshTriangles=limit(maxMeshTriangles,0,262144);this.maxParallaxTiles=limit(maxParallaxTiles,0,100000);this.maxOcclusionMasks=limit(maxOcclusionMasks,0,100000);this.maxOpaqueTriangles=limit(maxOpaqueTriangles,0,100000);this.camera={x:0,y:0};this.width=1;this.height=1;this.dpr=1;}
resize(w,h,dpr=1){limit(w,1,16384);limit(h,1,16384);limit(dpr,.1,4);this.width=w;this.height=h;
const cap=Math.floor(this.maxPixels),factor=Math.min(dpr,Math.sqrt(cap/w/h));
const bw=Math.max(1,Math.min(cap,Math.floor(w*factor))),bh=Math.max(1,Math.min(Math.floor(cap/bw),Math.floor(h*factor)));
if(this.canvas.width!==bw)this.canvas.width=bw;if(this.canvas.height!==bh)this.canvas.height=bh;
this.dpr=Math.min(dpr,bw/w,bh/h);return this.dpr;}
render(sprites,{lights=[],particles=null,clear=true,parallaxLayers=[],opaqueTriangles=[]}={}){if(sprites.length>this.maxSprites||lights.length>this.maxLights)throw RangeError('scene budget');const ctx=this.ctx,c=this.camera,ordered=sortSprites(sprites.filter(s=>visible(s,c,this.width,this.height)));let meshTrianglesDrawn=0;for(const s of ordered)if(s.mesh){meshTrianglesDrawn+=s.mesh.triangleCount;if(meshTrianglesDrawn>this.maxMeshTriangles)throw RangeError('mesh scene budget');}if(!Array.isArray(parallaxLayers)||parallaxLayers.length>128)throw RangeError("parallax layers");let tileCount=0;const layers=parallaxLayers.map(layer=>{const tiles=parallaxTiles(layer,c,this.width,this.height,this.maxParallaxTiles-tileCount);tileCount+=tiles.length;return {layer,tiles};});if(!Array.isArray(opaqueTriangles)||opaqueTriangles.length>this.maxOpaqueTriangles)throw RangeError("opaque triangle budget");for(const t of opaqueTriangles){validPolygon(t.points,3,3);if(!/^#[0-9a-f]{6}$/i.test(t.color))throw RangeError("opaque color");}let maskCount=0;for(const s of ordered){if(s.occlusionPolygons!==undefined){if(!Array.isArray(s.occlusionPolygons))throw RangeError("occlusion masks");maskCount+=s.occlusionPolygons.length;if(maskCount>this.maxOcclusionMasks)throw RangeError("occlusion mask budget");for(const p of s.occlusionPolygons)validPolygon(p);}}let drawn=0;ctx.save();try{ctx.setTransform(this.canvas.width/this.width,0,0,this.canvas.height/this.height,0,0);if(clear)ctx.clearRect(0,0,this.width,this.height);for(const {layer,tiles} of layers)drawParallax(ctx,layer,tiles);for(const t of opaqueTriangles){ctx.fillStyle=t.color;ctx.beginPath();polygonPath(ctx,t.points);ctx.fill();}for(const s of ordered){const p=s.parallax??1;ctx.save();try{if(s.occlusionPolygons?.length)maskSprite(ctx,s.occlusionPolygons,this.width,this.height);if(s.contactShadow)drawContactShadow(ctx,s,c);ctx.translate(s.x-c.x*p,s.y-c.y*p);ctx.rotate(s.rotation??0);const {sx,sy}=spriteScale(s);ctx.scale(sx,sy);ctx.globalAlpha=clamp(s.alpha??1,0,1);if(s.shadow){ctx.shadowColor=s.shadow.color??'rgba(0,0,0,.3)';ctx.shadowBlur=clamp(s.shadow.blur??8,0,64);ctx.shadowOffsetX=s.shadow.x??2;ctx.shadowOffsetY=s.shadow.y??4;}const x=-s.w*(s.anchorX??.5),y=-s.h*(s.anchorY??.5);if(s.mesh)drawMesh(ctx,s,x,y);else if(s.atlas){const f=s.atlas.get(s.frame);ctx.drawImage(s.atlas.image,f.x,f.y,f.w,f.h,x,y,s.w,s.h);}else if(s.image)ctx.drawImage(s.image,x,y,s.w,s.h);else{ctx.fillStyle=s.color??'#fff';ctx.fillRect(x,y,s.w,s.h);}drawn++;}finally{ctx.restore();}}if(particles)particles.draw(ctx,c);for(const l of lights){const r=limit(l.radius,.01,4096),x=l.x-c.x*(l.parallax??1),y=l.y-c.y*(l.parallax??1);if(x+r<0||y+r<0||x-r>this.width||y-r>this.height)continue;ctx.save();try{ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(l.intensity??1,0,1);const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,l.color??'#fff');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);}finally{ctx.restore();}}}finally{ctx.restore();}return {drawn,culled:sprites.length-drawn,lights:lights.length};}}
g.Kw2D=Object.freeze({spring,visible,sortSprites,squashStretch,spriteMesh,meshUV,alphaMask,hitTest,pick,flipbook,flipbookPlayer,Atlas,Particles,Quality,wind,frameAt,normalMap2D,lightSpriteRGBA,vegetationMesh,parallaxTiles,Renderer});if(typeof module!=='undefined')module.exports=g.Kw2D;
})(globalThis);
