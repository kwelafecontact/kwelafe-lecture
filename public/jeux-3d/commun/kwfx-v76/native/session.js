(function(root){'use strict';
const owners=new WeakMap();
function create(canvas,{integration=root.KwFXIntegration,options={},requestFrame=root.requestAnimationFrame?.bind(root),cancelFrame=root.cancelAnimationFrame?.bind(root),onError=()=>{}}={}){
 if(!canvas||!integration||typeof integration.create!=='function')throw Error('configuration');
 const targets=[...new Set([canvas,options.fallbackCanvas].filter(Boolean))];
 if(targets.some(c=>owners.has(c)))throw Error('canvas already owned');
 const token={};targets.forEach(c=>owners.set(c,token));
 let result;try{result=integration.create(canvas,options);}catch(e){targets.forEach(c=>owners.delete(c));throw e;}
 const engine=result.engine, gpu=result.backend==='webgl2';let dead=false,running=false,handle=null,last=null,elapsed=0,frames=0;
 function tick(ms,flags={}){if(dead)throw Error('disposed');if(!Number.isFinite(ms)||ms<0)throw Error('delta');if(flags.hidden)return false;const dt=Math.min(ms,100);elapsed+=dt;const r=gpu?engine.draw(elapsed/1000):engine.frame(dt,flags);if(r!==false)frames++;return r;}
 function stop(){running=false;if(handle!==null){cancelFrame?.(handle);handle=null;}last=null;}
 function loop(t){handle=null;if(!running||dead)return;try{const dt=last===null?0:Math.max(0,t-last);last=t;tick(dt);if(running)handle=requestFrame(loop);}catch(e){stop();onError(e);}}
 function start(){if(dead)throw Error('disposed');if(running)return false;if(!requestFrame||!cancelFrame)throw Error('scheduler unavailable');running=true;try{handle=requestFrame(loop);}catch(e){stop();throw e;}return true;}
 function dispose(){if(dead)return;dead=true;stop();try{engine.dispose();}finally{targets.forEach(c=>{if(owners.get(c)===token)owners.delete(c);});}}
 return {backend:result.backend,engine,tick,start,stop,dispose,status:()=>({backend:result.backend,running,disposed:dead,frames,elapsed,approved:false})};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.KwFXSession=api;
})(globalThis);
