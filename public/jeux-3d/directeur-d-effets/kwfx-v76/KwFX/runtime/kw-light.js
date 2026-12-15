(function(g){'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
function weather(base,rain=0){if(![base.I,base.hemi,rain].every(Number.isFinite)||base.I<0||base.hemi<0)throw TypeError('lighting');return {direct:base.I*(1-.5*clamp(rain)),ambient:base.hemi*(1-.2*clamp(rain))};}
function solar(hour,cloud=0){if(![hour,cloud].every(Number.isFinite))throw TypeError('solar');const h=((hour%24)+24)%24,a=(h-6)*Math.PI/12,y=Math.sin(a),d=Math.max(0,y);return {direction:[Math.cos(a),y,0],direct:d*(1-.8*clamp(cloud)),ambient:.08+.42*clamp(y+.1),warmth:1-d};}
function create({read,apply,restore}={}){if(typeof read!=='function'||typeof apply!=='function'||typeof restore!=='function')throw TypeError('light adapter');let last=null;return {prepare(){const {base,rain}=read(),v=weather(base,rain);if(!last||last.direct!==v.direct||last.ambient!==v.ambient){apply(v);last=v}},snapshot(){return last&&{...last}},dispose(){last=null;restore()}};}
const api={weather,solar,create};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwLightV73=api;
})(globalThis);
