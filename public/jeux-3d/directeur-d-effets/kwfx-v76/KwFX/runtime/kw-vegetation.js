(function(g){'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
function create({read,apply,restore}={}){if(typeof read!=='function'||typeof apply!=='function'||typeof restore!=='function')throw TypeError('vegetation adapter');let time=0,last=null,wind=null;return {prepare(){const s=read();if(![s.now,s.wind].every(Number.isFinite))throw TypeError('vegetation state');const dt=last===null?0:Math.max(0,Math.min(.1,(s.now-last)/1000));last=s.now;time+=dt;wind=clamp(s.wind);apply(time,wind);},dispose(){last=null;restore();},snapshot(){return {time,wind}}};}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwVegetationV73=api;
})(globalThis);
