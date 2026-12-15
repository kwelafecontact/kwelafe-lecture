(function(){'use strict';
const by=id=>document.getElementById(id),canvas=by('canvas'),out=by('stats'),cat=KwPei.create({maxBytes:4*1024*1024});
const labels={objet:'Objets',kaz:'Kaz',faune:'Faune',flore:'Flore'};
let category='',loaded=false,stress=false,paused=false,t=0,scene=[],background,ambient,r,loop,w=0,h=0,profile,frames=0,totalCost=0;
function gallery(){
 const rows=cat.list({category,query:by('query').value});
 by('grid').replaceChildren(...rows.map(a=>{
   const node=document.createElement('article');node.className='card';const pic=new Image();pic.loading='lazy';pic.alt='';pic.src=cat.url(a.id);
   const name=document.createElement('h3');name.textContent=a.name;
   const note=document.createElement('small');note.textContent=a.scientificName||labels[a.category];
   const link=document.createElement('a');link.textContent='Télécharger le SVG';link.href=cat.url(a.id);link.download='';node.append(pic,name,note,link);return node;
 }));
 if(!rows.length)by('grid').textContent='Aucun résultat.';
}
const tabs=[];
for(const [id,title] of [['','Toutes'],...Object.entries(labels)]){
 const b=document.createElement('button');b.type='button';b.textContent=title;b.setAttribute('aria-pressed',String(id===''));
 b.onclick=()=>{category=id;for(const [i,n] of tabs)n.setAttribute('aria-pressed',String(i===id));gallery();};
 tabs.push([id,b]);by('toolbar').insertBefore(b,by('query'));
}
by('query').addEventListener('input',gallery);gallery();
const visual=[
 ['kaz-varangue',.54,.79,.43,2],['kaz-lambrequins',.23,.735,.29,1],['vacoa',.86,.80,.24,2],
 ['vacoa',.09,.77,.23,2],['tamarin-des-hauts',.76,.70,.26,1],['vanille',.63,.88,.17,3],
 ['panier-vacoa',.38,.865,.11,3],['pilon',.48,.89,.105,3],['tang',.71,.89,.135,3],['paille-en-queue',.15,.22,.17,4],['papang',.71,.18,.13,4]
];
function rebuild(p){
 profile=p;r.maxPixels=p.pixels;r.maxSprites=p.sprites;r.maxLights=p.lights;
 const box=canvas.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);
 r.resize(w,h,Math.min(p.dpr,devicePixelRatio||1));const cw=canvas.width,ch=canvas.height;
 background=document.createElement('canvas');background.width=cw;background.height=ch;
 const c=background.getContext('2d');c.scale(cw/w,ch/h);
 const gradient=(top,bot,y1=0,y2=h)=>{const a=c.createLinearGradient(0,y1,0,y2);a.addColorStop(0,top);a.addColorStop(1,bot);return a;};
 c.fillStyle=gradient('#a6c1b9','#f8eaca');c.fillRect(0,0,w,h);
 c.fillStyle='#ffedb4';c.beginPath();c.arc(w*.81,h*.23,Math.min(w,h)*.095,0,Math.PI*2);c.fill();
 const hill=(color,points,base)=>{c.fillStyle=color;c.beginPath();c.moveTo(0,h);for(const q of points)c.lineTo(q[0]*w,q[1]*h);c.lineTo(w,base*h);c.lineTo(w,h);c.fill();};
 hill('#94aa9e',[[0,.54],[.09,.49],[.15,.35],[.25,.25],[.33,.41],[.38,.35],[.49,.51],[.60,.29],[.65,.23],[.69,.28],[.77,.44],[.86,.38],[.94,.48]],.47);
 hill('#6e9280',[[0,.61],[.07,.54],[.15,.49],[.21,.48],[.27,.57],[.36,.51],[.45,.56],[.53,.47],[.63,.43],[.75,.57],[.83,.47],[.93,.53]],.58);
 hill(gradient('#769477','#324f3c',h*.62,h),[[0,.68],[.14,.656],[.3,.68],[.46,.65],[.63,.675],[.78,.65],[.9,.63]],.68);
 c.fillStyle=gradient('#c9b797','#d8c59d',h*.75,h);c.beginPath();c.moveTo(w*.44,h);c.bezierCurveTo(w*.5,h*.88,w*.37,h*.83,w*.54,h*.78);c.bezierCurveTo(w*.44,h*.86,w*.57,h*.94,w*.64,h);c.fill();
 ambient=new Kw2D.Particles(p.particles,950);
 scene=scene.map((s,i)=>({...s,w:Math.min(w*visual[i][3],h*visual[i][3]*2.05),h:Math.min(w*visual[i][3],h*visual[i][3]*2.05)*.75}));
}
function update(dt){t+=dt;ambient.step(dt);if(profile.particles>64&&Math.floor(t*4)!==Math.floor((t-dt)*4))ambient.emit(w*.79,h*.28,2,{speed:15,life:1.75,size:1.3,color:'#fff6c1'});}
function draw(){
 const begin=performance.now(),ctx=r.ctx;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(background,0,0);
 const sprites=scene.map((s,i)=>{const v=visual[i],flying=v[4]===4;return {...s,x:w*v[1]+(flying?Math.sin(t*.60+i)*w*.065:0),
 y:h*v[2]+(flying?Math.sin(t*1.1+i)*h*.035:0),rotation:flying?Math.cos(t+i)*.17:i===5?Kw2D.wind(i*20,t,{amplitude:.035}):0};});
 if(stress){
   const count=Math.floor(profile.sprites*.92)-sprites.length;
   for(let i=0;i<count;i++){const s=scene[i%scene.length];sprites.push({...s,x:((i*73)%977)/977*w,y:(.60+((i*179)%991)/991*.38)*h,w:25+i%42,h:(25+i%42)*.75,layer:5,alpha:.8});}
 }
 const lights=profile.lights?[{x:w*.81,y:h*.23,radius:h*.29,color:'#ffdb9a',intensity:.14}]:[];
 const result=r.render(sprites,{particles:ambient,lights,clear:false});
 frames++;totalCost+=performance.now()-begin;
 if(frames===1||frames%20===0)out.textContent=profile.name+' · '+profile.fps+' i/s cible · '+result.drawn+' sprites · '+(totalCost/frames).toFixed(2)+' ms/dessin';
 window.KwPeiDemo={frames,drawn:result.drawn,profile:profile.name,width:canvas.width,height:canvas.height,costMs:totalCost/frames,drawTotalMs:totalCost,elapsedMs:performance.now(),atlas:!!scene[0]?.atlas};
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function launch(){loop?.dispose();const mode=by('profile').value;
 const initial=mode==='auto'?(innerWidth<700?1:2):Number(mode);
 const governor=new KwAdaptive.Governor(initial,mode==='auto'?{ceiling:innerWidth<700?1:3}:{floor:initial,ceiling:initial});
 rebuild(governor.profile);loop=KwAdaptive.createLoop({governor,draw,update,onProfile:rebuild,onError:e=>{out.textContent='Rendu interrompu : '+e.message;console.error(e);}});
 draw();if(!paused)loop.start();
}
by('profile').onchange=()=>{if(loaded)launch();};
function pause(value){paused=value;by('pause').setAttribute('aria-pressed',String(value));by('pause').textContent=value?'Reprendre':'Pause';if(loaded){if(value)loop.stop();else loop.start();}}
by('pause').onclick=()=>pause(!paused);pause(reduced.matches);
by('bench').onclick=()=>{stress=!stress;by('bench').setAttribute('aria-pressed',String(stress));if(loaded)draw();};
let scheduled=false;
function resize(){if(!loaded||scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(by('profile').value==='auto')launch();else{rebuild(profile);draw();}});}
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
async function spritesForScene(){
 const meta=KwPeiData.atlas;
 if(new URLSearchParams(location.search).get('sprites')==='svg')return Promise.all(visual.map(v=>cat.sprite(v[0],{layer:v[4]})));
 try{
  const sheet=new Image();
  await new Promise((ok,no)=>{sheet.onload=ok;sheet.onerror=no;sheet.src=meta.file;});
  if(sheet.naturalWidth!==meta.width||sheet.naturalHeight!==meta.height)throw Error('Atlas size');
  const atlas=new Kw2D.Atlas(sheet,meta.frames);return visual.map(v=>{
   const a=cat.get(v[0]);return {frame:a.id,atlas,layer:v[4],anchorX:a.anchor[0],anchorY:a.anchor[1]};
  });
 }catch{return Promise.all(visual.map(v=>cat.sprite(v[0],{layer:v[4]})));}
}
spritesForScene().then(sprites=>{scene=sprites;r=new Kw2D.Renderer(canvas);loaded=true;launch();}).catch(error=>{out.textContent=error.message;console.error(error);});
})();
