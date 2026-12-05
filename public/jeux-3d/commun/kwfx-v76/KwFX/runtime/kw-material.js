(function(g){'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
function wetness(base,rain){if(![base,rain].every(Number.isFinite)||base<0||base>1)throw TypeError('material parameters');return base*(1-.35*clamp(rain));}
function texture(size,seed=1){if(!Number.isInteger(size)||size<4||size>512||!Number.isSafeInteger(seed))throw RangeError('texture budget');const data=new Uint8Array(size*size*4);let s=seed|0;for(let i=0;i<data.length;i+=4){s=(Math.imul(s,1664525)+1013904223)|0;const v=96+((s>>>24)&127);data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}return data;}
function create({read}={}){if(typeof read!=='function')throw TypeError('material adapter');let target=null,base=0,last=null;function restore(){if(target)target.roughness=base;target=null;last=null;}return {prepare(){const {material,rain}=read();if(material!==target){restore();if(!material)return;if(!Number.isFinite(material.roughness)||material.roughness<0||material.roughness>1)throw TypeError('roughness');target=material;base=material.roughness;}if(!target)return;const v=wetness(base,rain);if(v!==last||target.roughness!==v){target.roughness=v;last=v;}},dispose:restore,snapshot(){return {active:!!target,roughness:last}}};}
const api={wetness,texture,create};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwMaterialV73=api;
})(globalThis);
