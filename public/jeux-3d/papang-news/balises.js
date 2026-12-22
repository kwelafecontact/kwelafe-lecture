// Balises de lieux (8 déc. 2026) : le nom des endroits flotte au-dessus d'eux, pour savoir où l'on vole.
// Étiquettes HTML placées par projection de la caméra ; fondu avec la distance ; jamais l'une sur l'autre ni sur les boutons de l'écran.
// Un lieu déjà découvert (carte d'explication lue) a sa balise dorée. ?balises=0 pour les couper.
export function creerBalises({T,cam,solKm,E,lieux,max=9,portee=[3,16]}){
  if(/[?&]balises=0\b/.test(location.search))return {tick(){},actif:false};
  const st=document.createElement('style');
  st.textContent='#vbal{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden}'
   +'#vbal .kb{position:absolute;left:0;top:0;white-space:nowrap;font:700 12px/1 system-ui,sans-serif;color:#f4fbf6;background:#0e2a36b8;border:1px solid #ffffff40;border-radius:11px;padding:4px 9px 4px 7px;will-change:transform,opacity;display:none;text-shadow:0 1px 2px #0008}'
   +'#vbal .kb i{font-style:normal;margin-right:4px}#vbal .kb small{font:600 10px system-ui,sans-serif;opacity:.75;margin-left:5px}'
   +'#vbal .kb.ok{border-color:#ffd978;color:#fff4cf}'
   +'#vbal .kb:after{content:"";position:absolute;left:50%;top:100%;width:2px;height:9px;margin-left:-1px;background:#ffffff80}';
  document.head.appendChild(st);
  const cont=document.createElement('div');cont.id='vbal';document.body.appendChild(cont);
  const L=lieux.map(l=>{const el=document.createElement('div');el.className='kb';el.innerHTML='<i>'+l.icone+'</i>'+l.nom+'<small></small>';cont.appendChild(el);
    return {l,el,sm:el.querySelector('small'),w:l.nom.length*6.8+78,y:Math.max(0,solKm(l.x,l.z))+(l.r>1.6?.28:.16),ok:false,shown:false};});
  const v=new T.Vector3();let hud=[],tH=0;
  const rectsHud=()=>{hud=[];document.querySelectorAll('.vb,.vbtn,#vpan .vp').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&getComputedStyle(e).display!=='none')hud.push(r);});};
  const inter=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
  function tick(dt,visible){
    cont.style.display=visible?'block':'none';if(!visible)return;
    tH-=dt;if(tH<=0){tH=.5;rectsHud();}
    const W=innerWidth,H=innerHeight,cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
    const cand=[];
    for(const o of L){
      const d=Math.hypot(o.l.x-cx,o.l.z-cz,Math.max(0,cy-o.y)*.5);
      v.set(o.l.x,o.y,o.l.z).project(cam);
      if(v.z>=1||v.z<-1||Math.abs(v.x)>1.02||v.y>1||v.y<-1||d>portee[1]){o.go=false;continue;}
      o.d=d;o.sx=(v.x*.5+.5)*W;o.sy=(1-(v.y*.5+.5))*H;o.go=true;cand.push(o);
    }
    cand.sort((a,b)=>a.d-b.d);
    const pris=[];let n=0;
    for(const o of cand){
      if(n>=max)break;
      const h=22,r={l:o.sx-o.w/2,r:o.sx+o.w/2,t:o.sy-h-9,b:o.sy};
      if(r.l<4||r.r>W-4||r.t<4)continue;
      let bad=false;for(const q of pris)if(inter(r,q)){bad=true;break;}
      if(!bad)for(const q of hud)if(inter(r,q)){bad=true;break;}
      if(bad)continue;
      pris.push(r);n++;o.r=r;o.sel=true;
    }
    for(const o of L){
      if(!(o.go&&o.sel)){if(o.shown){o.el.style.display='none';o.shown=false;}o.sel=false;continue;}
      o.sel=false;
      if(!o.shown){o.el.style.display='block';o.shown=true;}
      const ok=E.decouvertes&&E.decouvertes.indexOf(o.l.id)>=0;if(ok!==o.ok){o.ok=ok;o.el.classList.toggle('ok',ok);}
      const f=Math.max(0,Math.min(1,(portee[1]-o.d)/(portee[1]-portee[0])));
      const km=o.d<10?o.d.toFixed(1).replace('.',','):Math.round(o.d);const txt=km+' km';if(o.txt!==txt){o.txt=txt;o.sm.textContent=txt;}
      o.el.style.opacity=(.35+.65*f).toFixed(2);
      o.el.style.transform='translate('+(o.r.l|0)+'px,'+(o.r.t|0)+'px)';
    }
  }
  return {tick,actif:true,n:()=>L.filter(o=>o.shown).length};
}
