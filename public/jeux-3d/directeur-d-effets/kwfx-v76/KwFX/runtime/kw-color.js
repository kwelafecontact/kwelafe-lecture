(function(g){'use strict';
const profiles=Object.freeze(Object.fromEntries(Object.entries({natural:[1,1,0],premium:[1.12,1.04,.015],vibrant:[1.28,1.08,.02],cinematic:[.92,1.12,-.015]}).map(([k,v])=>[k,Object.freeze(v)])));
const clamp=x=>Math.max(0,Math.min(1,x));
function grade(rgb,profile='natural',protection=0){const p=profiles[profile];if(!p||!Array.isArray(rgb)||rgb.length!==3||!rgb.every(Number.isFinite)||!Number.isFinite(protection))throw TypeError('color input');const c=rgb.map(clamp),l=c[0]*.2126+c[1]*.7152+c[2]*.0722,k=1-clamp(protection);return c.map((v,i)=>clamp(v+k*((l+(v-l)*p[0]-.5)*p[1]+.5+p[2]*[1,0,-1][i]-v)));}
const glsl='uniform vec3 uKwColor; vec3 kwGrade(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));return clamp((mix(vec3(l),c,uKwColor.x)-.5)*uKwColor.y+.5+uKwColor.z*vec3(1.,0.,-1.),0.,1.);}';
function create({apply,initial='natural'}={}){if(typeof apply!=='function'||!profiles[initial])throw TypeError('color adapter');let profile=initial,dirty=true;return {setProfile(v){if(!Object.hasOwn(profiles,v))throw RangeError('profile');if(v!==profile){profile=v;dirty=true}},prepare(){if(dirty){apply(profiles[profile]);dirty=false}},snapshot(){return {profile}},dispose(){apply(profiles.natural)}};}
const api={profiles,grade,glsl,create};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwColorV73=api;
})(globalThis);
