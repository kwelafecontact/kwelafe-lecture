(function(g){'use strict';
function create({production,performance,host,clock,document,canvas}){
 if(!production||!performance||!host||!clock||!document||!canvas||typeof host.applyProfile!=='function'||typeof host.render!=='function')throw Error('Missing runtime dependency');
 let running=false,wanted=false,disposed=false,handle=null,last=null,profile=null,blocked=false;
 function stop(){running=false;if(handle!==null)clock.cancel(handle);handle=null;last=null;}
 function start(){if(disposed||blocked||!wanted||running)return;running=true;handle=clock.request(frame);}
 function frame(t){handle=null;if(!running)return;try{if(last!==null&&t>last){const result=production.frame(Math.min(t-last,250),host.environment?.()||{});if(profile!==result.profile){const next=performance.profiles.find(p=>p.name===result.profile);if(!next)throw Error('Unknown profile');host.applyProfile(next);profile=result.profile;}host.render(result);}last=t;if(running)handle=clock.request(frame);}catch(e){stop();wanted=false;host.onError?.(e);throw e;}}
 const unbind=performance.bindLifecycle(canvas,document,{pause(){blocked=true;stop();},resume(){blocked=false;start();},restore(){host.restore?.();profile=null;}});
 return {start(){if(disposed)throw Error('Disposed');wanted=true;start();},pause(){wanted=false;stop();},dispose(){if(disposed)return;disposed=true;wanted=false;stop();unbind();production.dispose();},get running(){return running;}};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else g.KwUniversalRuntime=api;
})(globalThis);
