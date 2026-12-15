(function(g){'use strict';
function advance(state,target,dt){
 if(!Number.isFinite(dt)||dt<0)throw TypeError('weather clock');
 const k=-Math.expm1(-.7*Math.min(dt,.1)),next={};
 for(const [key,src] of [['vent','v'],['pluie','p'],['brume','b']]){const a=state[key],b=target[src];if(![a,b].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw TypeError('weather range');next[key]=a+(b-a)*k;}
 return next;
}
function create(){let disposed=false,last=null;return {step(state,target,dt){if(disposed)throw Error('disposed atmosphere');const next=advance(state,target,dt);Object.assign(state,next);last={...next};},prepare(){},snapshot(){return last?{...last}:null},dispose(){disposed=true;last=null}};}
const api={advance,create};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwAtmosphereV73=api;
})(globalThis);
