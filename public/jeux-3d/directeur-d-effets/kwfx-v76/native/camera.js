(function(root){'use strict';
const vec=v=>{if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw Error('vector');return [...v];};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const n=Math.hypot(...v);if(!n||!Number.isFinite(n))throw Error('camera basis');return v.map(x=>x/n);};
function create({mode='3d',position=[0,5,10],target=[0,0,0],aspect=1,near=.1,far=1000,fov=Math.PI/3,span=10}={}){
if(!['2d','2.5d','3d'].includes(mode)||![aspect,near,far,fov,span].every(Number.isFinite)||aspect<=0||near<=0||far<=near||fov<=0||fov>=Math.PI||span<=0)throw Error('camera configuration');
let p=vec(position),t=vec(target),transition=null;
function basis(a,b){const z=unit(sub(a,b)),x=unit(cross(Math.abs(z[1])>.999?[0,0,1]:[0,1,0],z));return [x,cross(z,x),z];}basis(p,t);
function pose(a,b){a=vec(a);b=vec(b);basis(a,b);p=a;t=b;}
function matrices(){const [x,y,z]=basis(p,t),view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,p),-dot(y,p),-dot(z,p),1];const f=1/Math.tan(fov/2),projection=mode==='3d'?[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]:[2/(span*aspect),0,0,0,0,2/span,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1];return {view,projection};}
function move(a,b){pose(a,b);transition=null;}
function animate(a,b,ms){a=vec(a);b=vec(b);basis(a,b);if(!Number.isFinite(ms)||ms<=0)throw Error('duration');const d=sub(p,t),e=sub(a,b);if(dot(d,e)<=0)throw Error('transition requires compatible viewing directions');transition={a,b,p:[...p],t:[...t],ms,elapsed:0};}
function tick(dt){if(!Number.isFinite(dt)||dt<0)throw Error('delta');if(!transition)return false;const q=transition;q.elapsed=Math.min(q.ms,q.elapsed+Math.min(dt,100));const u=q.elapsed/q.ms,s=u*u*(3-2*u),lerp=(a,b)=>a.map((x,i)=>x+(b[i]-x)*s);pose(lerp(q.p,q.a),lerp(q.t,q.b));if(u===1)transition=null;return true;}
function follow(graph,id,offset=[0,5,10],terrain){const m=graph.world(id).matrix,b=vec(m.slice(12,15)),a=vec(offset).map((x,i)=>x+b[i]);if(terrain){const h=terrain(a[0],a[2]);if(!Number.isFinite(h))throw Error('terrain');a[1]=Math.max(a[1],h+.5);}move(a,b);}
return {matrices,move,animate,tick,follow,resize(w,h){if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!Number.isFinite(w/h))throw Error('viewport');aspect=w/h;},status:()=>({mode,position:[...p],target:[...t],aspect,animating:!!transition})};}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.KwCamera=api;
})(globalThis);
