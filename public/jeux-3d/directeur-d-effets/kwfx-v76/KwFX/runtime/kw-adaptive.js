/* KwFX Péi: bounded Canvas2D profiles and a visibility-aware clock. */
(function(g){'use strict';
const profiles=Object.freeze([
  Object.freeze({name:'Safe',fps:30,dpr:.85,pixels:525000,sprites:300,particles:64,lights:0}),
  Object.freeze({name:'Mobile',fps:30,dpr:1.25,pixels:1100000,sprites:900,particles:180,lights:2}),
  Object.freeze({name:'High',fps:60,dpr:1.6,pixels:2100000,sprites:1800,particles:400,lights:5}),
  Object.freeze({name:'Ultra',fps:60,dpr:2,pixels:4000000,sprites:3000,particles:768,lights:10})
]);
class Governor{
  constructor(initial=1,{floor=0,ceiling=3}={}){
    if(![initial,floor,ceiling].every(Number.isInteger)||floor<0||floor>initial||initial>ceiling||ceiling>3)throw RangeError('profile');
    this.index=initial;this.floor=floor;this.ceiling=ceiling;this.reset();
  }
  reset(){this.n=0;this.total=0;this.slow=0;this.bad=0;this.good=0;}
  get profile(){return profiles[this.index];}
  sample(workMs,intervalMs=0){
    if(!Number.isFinite(workMs)||workMs<0||!Number.isFinite(intervalMs)||intervalMs<0)return this.profile;
    const target=1000/this.profile.fps;
    this.n++;this.total+=workMs;if(intervalMs>target*1.35)this.slow++;
    if(this.n<45)return this.profile;
    const ratio=this.total/(this.n*target),miss=this.slow/this.n;this.n=this.total=this.slow=0;
    this.bad=ratio>.8||miss>.22?this.bad+1:0;const next=profiles[Math.min(this.index+1,this.ceiling)];
    this.good=ratio<.58&&miss<.06&&this.index<this.ceiling&&ratio*target<.55*(1000/next.fps)?this.good+1:0;
    if(this.bad>=2&&this.index>this.floor){this.index--;this.reset();}
    else if(this.good>=8&&this.index<this.ceiling){this.index++;this.reset();}
    return this.profile;
  }
}
function createLoop({governor=new Governor(),update,draw,onProfile=()=>{},onError=console.error,
  raf=g.requestAnimationFrame?.bind(g),cancel=g.cancelAnimationFrame?.bind(g),now=()=>performance.now(),
  doc=g.document}={}){
  if(typeof update!=='function'||typeof draw!=='function'||!raf||!cancel||!g.KwRenderClock)throw Error('KwRenderClock, RAF, update and draw required');
  let active=false,disposed=false,id=null,lastDraw=null,clock=new g.KwRenderClock({fps:governor.profile.fps,stepHz:60,maxSteps:4});
  function reset(){lastDraw=null;clock.reset();governor.reset();}
  function schedule(){if(active&&!doc?.hidden&&id===null)id=raf(tick);}
  function stop(){active=false;if(id!==null)cancel(id);id=null;reset();}
  function tick(ts){id=null;if(!active||doc?.hidden)return;
    try{
      const p=governor.profile,start=now();let rendered=false;
      clock.tick(ts,dt=>{if(active)update(dt);},()=>{if(active){draw(p);rendered=true;}});
      if(rendered&&active){
        const next=governor.sample(now()-start,lastDraw===null?0:ts-lastDraw);lastDraw=ts;
        if(next!==p){clock=new g.KwRenderClock({fps:next.fps,stepHz:60,maxSteps:4});lastDraw=null;onProfile(next);}
      }
    }catch(error){stop();onError(error);return;}
    schedule();
  }
  function visibility(){if(id!==null)cancel(id);id=null;reset();schedule();}
  doc?.addEventListener('visibilitychange',visibility);
  return Object.freeze({start(){if(disposed)throw Error('Loop disposed');if(!active){active=true;reset();schedule();}},stop,
    dispose(){if(disposed)return;stop();disposed=true;doc?.removeEventListener('visibilitychange',visibility);},
    get running(){return active;},diagnostics:()=>({...clock.diagnostics(),profile:governor.profile.name})});
}
const api=Object.freeze({profiles,Governor,createLoop});g.KwAdaptive=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
