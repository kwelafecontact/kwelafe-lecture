(function(root){'use strict';
const vec=(v,d)=>{v=v??d;if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw Error('vector');return [...v];};
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const m=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=a[k*4+r]*b[c*4+k];if(!m.every(Number.isFinite))throw Error('transform overflow');return m;}
function local(n){const [x,y,z]=n.rotation,[a,b,c]=n.scale,[p,q,r]=n.position;const X=Math.cos(x),U=Math.sin(x),Y=Math.cos(y),V=Math.sin(y),Z=Math.cos(z),W=Math.sin(z);return [a*Z*Y,a*W*Y,-a*V,0,b*(Z*V*U-W*X),b*(W*V*U+Z*X),b*Y*U,0,c*(Z*V*X+W*U),c*(W*V*X-Z*U),c*Y*X,0,p,q,r,1];}
function create(){const nodes=new Map();const get=id=>{const n=nodes.get(id);if(!n)throw Error('unknown node');return n;};
function dirty(n){const stack=[n];while(stack.length){const a=stack.pop();a.cache=null;for(const id of a.children)stack.push(get(id));}}
function fields(o){const position=vec(o.position,[0,0,0]),rotation=vec(o.rotation,[0,0,0]),scale=vec(o.scale,[1,1,1]);if(scale.some(x=>x===0))throw Error('zero scale');const visible=o.visible??true,layer=o.layer??0;if(typeof visible!=='boolean'||!Number.isSafeInteger(layer))throw Error('properties');return {position,rotation,scale,visible,layer};}
function add(o){if(!o||typeof o.id!=='string'||!o.id||nodes.has(o.id))throw Error('id');const parent=o.parent??null;if(parent!==null)get(parent);const n={id:o.id,parent,...fields(o),children:new Set(),cache:null};nodes.set(n.id,n);if(parent!==null)get(parent).children.add(n.id);return n.id;}
function update(id,o){const n=get(id);const f=fields({...n,...o});Object.assign(n,f);dirty(n);}
function reparent(id,parent=null){const n=get(id);for(let p=parent;p!==null;p=get(p).parent)if(p===id)throw Error('cycle');if(n.parent!==null)get(n.parent).children.delete(id);n.parent=parent;if(parent!==null)get(parent).children.add(id);dirty(n);}
function world(id){let n=get(id);const chain=[];while(n&&!n.cache){chain.push(n);n=n.parent===null?null:get(n.parent);}let m=n?n.cache.matrix:identity(),visible=n?n.cache.visible:true;while(chain.length){const a=chain.pop();m=mul(m,local(a));visible=visible&&a.visible;a.cache={matrix:m,visible};}return {matrix:[...m],visible,layer:get(id).layer};}
function remove(id){const n=get(id);if(n.parent!==null)get(n.parent).children.delete(id);const stack=[id];while(stack.length){const k=stack.pop();for(const c of get(k).children)stack.push(c);nodes.delete(k);}}
function serialize(){return {version:1,nodes:[...nodes.values()].map(n=>({id:n.id,parent:n.parent,position:[...n.position],rotation:[...n.rotation],scale:[...n.scale],visible:n.visible,layer:n.layer}))};}
return {add,update,reparent,world,remove,serialize,size:()=>nodes.size};}
function restore(doc){if(doc?.version!==1||!Array.isArray(doc.nodes))throw Error('schema');const g=create();for(const n of doc.nodes)g.add({...n,parent:null});for(const n of doc.nodes)g.reparent(n.id,n.parent??null);return g;}
const api={create,restore};if(typeof module==='object'&&module.exports)module.exports=api;else root.KwSceneGraph=api;
})(globalThis);
