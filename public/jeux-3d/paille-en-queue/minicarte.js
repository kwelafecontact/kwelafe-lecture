// Mini-carte de « Paille-en-queue » : montre la position et le cap de l'oiseau sur l'île.
// Un toucher ouvre la grande carte : on la déplace en glissant, on zoome avec la molette, le pincement, les boutons + et −
// ou un double toucher ; ⌖ recentre sur l'oiseau. La carte est dessinée une seule fois depuis la même image satellite et le même relief que le jeu.
const CSS=`
#vmini{position:fixed;z-index:11;left:calc(24px + env(safe-area-inset-left));top:calc(100px + env(safe-area-inset-top));width:132px;height:106px;padding:3px;box-sizing:border-box;background:#0e2a36e6;border:1px solid #ffffff38;border-radius:14px;box-shadow:0 6px 18px #0005;cursor:pointer;touch-action:manipulation}
#vmini canvas{display:block;width:100%;height:100%;border-radius:11px}
#vmini small{position:absolute;right:7px;bottom:5px;font:700 10px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000a;pointer-events:none}
#vmax{position:fixed;inset:0;z-index:40;background:#000b;display:none;align-items:center;justify-content:center}
#vmax .cad{position:relative;width:min(94vw,calc(80vh * 1.25));aspect-ratio:5/4;background:#0e2a36;border:2px solid #ffffff44;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px #000a}
#vmax canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
#vmax .bt{position:absolute;right:10px;display:flex;flex-direction:column;gap:8px}
#vmax .bt button{width:44px;height:44px;border-radius:50%;border:1px solid #ffffff44;background:#143a49f0;color:#eef6ef;font:700 22px system-ui,sans-serif;line-height:1;touch-action:manipulation;cursor:pointer}
#vmax .bt{top:10px}
#vmax .info{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 80px);padding:7px 11px;border-radius:12px;background:#0e2a36e6;color:#eef6ef;font:600 13px/1.35 system-ui,sans-serif;pointer-events:none}
`;
export function creerMiniCarte({E,W,H,KM,couleurSol,solKm,SITES,onOuvre,onFerme}){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const BW=640,BH=512;
  const base=document.createElement('canvas');base.width=BW;base.height=BH;
  const bx=base.getContext('2d');const img=bx.createImageData(BW,BH);
  let pret=false,ligne=0;
  function construire(){
    const fin=Math.min(BH,ligne+24),d=img.data;
    for(let j=ligne;j<fin;j++)for(let i=0;i<BW;i++){
      const px=(i+.5)*W/BW,py=(j+.5)*H/BH,g=solKm((px-W/2)*KM,(py-H/2)*KM),k=4*(j*BW+i);
      if(g<=.0008){const p=Math.max(0,Math.min(1,-g*1.2));d[k]=74-45*p;d[k+1]=163-68*p;d[k+2]=199-60*p;}
      else{const c=couleurSol(px,py);d[k]=Math.min(255,c[0]*1.12+8);d[k+1]=Math.min(255,c[1]*1.12+8);d[k+2]=Math.min(255,c[2]*1.1+8);}
      d[k+3]=255;}
    ligne=fin;
    if(ligne<BH)setTimeout(construire,0);else{bx.putImageData(img,0,0);pret=true;dessinerMini(true);}
  }
  setTimeout(construire,60);

  // ----- mini carte -----
  const mini=document.createElement('div');mini.id='vmini';mini.className='zone-interactive';mini.setAttribute('role','button');mini.setAttribute('aria-label','Ouvrir la carte');
  const mc=document.createElement('canvas');mc.width=264;mc.height=212;mini.appendChild(mc);
  const lib=document.createElement('small');lib.textContent='🗺️ Carte';mini.appendChild(lib);
  document.body.appendChild(mini);
  const mx=mc.getContext('2d');
  const toMap=(x,z)=>[x/KM+W/2,z/KM+H/2];
  function fleche(c,u,v,cap,r,col){c.save();c.translate(u,v);c.rotate(cap);c.beginPath();c.moveTo(0,-r*1.25);c.lineTo(r*.8,r*.9);c.lineTo(0,r*.45);c.lineTo(-r*.8,r*.9);c.closePath();c.fillStyle=col;c.fill();c.lineWidth=Math.max(1.5,r*.28);c.strokeStyle='#fff';c.stroke();c.restore();}
  let tMini=0;
  function dessinerMini(force){
    const t=performance.now();if(!force&&t-tMini<110)return;tMini=t;
    mx.clearRect(0,0,mc.width,mc.height);
    if(pret)mx.drawImage(base,0,0,mc.width,mc.height);else{mx.fillStyle='#2b6d93';mx.fillRect(0,0,mc.width,mc.height);}
    const [px,py]=toMap(E.x,E.z),u=px/W*mc.width,v=py/H*mc.height;
    fleche(mx,u,v,E.cap,7,'#f2b01e');
  }

  // ----- grande carte -----
  const mxm=document.createElement('div');mxm.id='vmax';mxm.className='zone-interactive';
  mxm.innerHTML='<div class="cad"><canvas></canvas><div class="bt"><button data-a="x" aria-label="Fermer">✕</button><button data-a="+" aria-label="Zoomer">+</button><button data-a="-" aria-label="Dézoomer">−</button><button data-a="c" aria-label="Me retrouver">⌖</button></div><div class="info" style="display:none"></div></div>';
  document.body.appendChild(mxm);
  const cad=mxm.querySelector('.cad'),cv=mxm.querySelector('canvas'),cx=cv.getContext('2d'),info=mxm.querySelector('.info');
  let ouvert=false,zoom=1,vx=W/2,vy=H/2,echelle=1,infoT=0;
  const ZMIN=1,ZMAX=10;
  function taille(){const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);cv.width=Math.max(10,Math.round(r.width*d));cv.height=Math.max(10,Math.round(r.height*d));echelle=cv.width/W*zoom;}
  function borne(){zoom=Math.max(ZMIN,Math.min(ZMAX,zoom));echelle=cv.width/W*zoom;const dw=cv.width/echelle/2,dh=cv.height/echelle/2;vx=dw*2>=W?W/2:Math.max(dw,Math.min(W-dw,vx));vy=dh*2>=H?H/2:Math.max(dh,Math.min(H-dh,vy));}
  const versEcran=(px,py)=>[(px-vx)*echelle+cv.width/2,(py-vy)*echelle+cv.height/2];
  const versCarte=(sx,sy)=>[(sx-cv.width/2)/echelle+vx,(sy-cv.height/2)/echelle+vy];
  function dessiner(){
    if(!ouvert)return;borne();
    cx.fillStyle='#2b6d93';cx.fillRect(0,0,cv.width,cv.height);
    cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
    if(pret){const [a,b]=versEcran(0,0);cx.drawImage(base,a,b,W*echelle,H*echelle);}
    const dec=E.decouvertes||[];
    const r=Math.max(7,Math.min(15,echelle*7));
    cx.font='700 '+Math.round(r*1.5)+'px system-ui,sans-serif';cx.textAlign='center';cx.textBaseline='middle';
    SITES.forEach(q=>{const [sx,sy]=versEcran(q.px,q.py);if(sx<-30||sy<-30||sx>cv.width+30||sy>cv.height+30)return;
      const vu=dec.includes(q.id);cx.beginPath();cx.arc(sx,sy,r*1.05,0,6.283);cx.fillStyle=vu?'#fff':'#ffffffaa';cx.fill();cx.lineWidth=2;cx.strokeStyle=vu?'#f2b01e':'#0e2a36aa';cx.stroke();
      cx.fillStyle='#1b2a2f';cx.fillText(vu?q.icone:'?',sx,sy+1);
      if(zoom>=2.5){cx.font='700 '+Math.round(r*1.25)+'px system-ui,sans-serif';cx.lineWidth=4;cx.strokeStyle='#0e2a36e0';cx.fillStyle='#fff';const t=vu?q.nom:'À découvrir';cx.strokeText(t,sx,sy+r*2);cx.fillText(t,sx,sy+r*2);cx.font='700 '+Math.round(r*1.5)+'px system-ui,sans-serif';}});
    const [px,py]=toMap(E.x,E.z),[sx,sy]=versEcran(px,py);
    cx.beginPath();cx.arc(sx,sy,r*1.9,0,6.283);cx.fillStyle='#f2b01e33';cx.fill();
    fleche(cx,sx,sy,E.cap,Math.max(9,r*1.15),'#f2b01e');
    if(infoT&&performance.now()>infoT){info.style.display='none';infoT=0;}
  }
  function montrer(t){info.textContent=t;info.style.display='block';infoT=performance.now()+3500;}
  function ouvrir(){if(ouvert)return;ouvert=true;mxm.style.display='flex';zoom=1;taille();const [px,py]=toMap(E.x,E.z);vx=px;vy=py;zoom=2;borne();onOuvre&&onOuvre();dessiner();}
  function fermer(){if(!ouvert)return;ouvert=false;mxm.style.display='none';info.style.display='none';onFerme&&onFerme();}
  function zoomer(f,sx,sy){const av=versCarte(sx,sy);zoom*=f;borne();const ap=versCarte(sx,sy);vx+=av[0]-ap[0];vy+=av[1]-ap[1];dessiner();}
  mini.addEventListener('click',ouvrir);
  mxm.addEventListener('pointerdown',e=>{if(e.target===mxm)fermer();});
  mxm.querySelector('.bt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,c=[cv.width/2,cv.height/2];
    if(a==='x')fermer();else if(a==='+')zoomer(1.6,c[0],c[1]);else if(a==='-')zoomer(1/1.6,c[0],c[1]);else if(a==='c'){const [px,py]=toMap(E.x,E.z);vx=px;vy=py;dessiner();}});
  addEventListener('keydown',e=>{if(!ouvert)return;if(e.key==='Escape')fermer();else if(e.key==='+'||e.key==='=')zoomer(1.6,cv.width/2,cv.height/2);else if(e.key==='-')zoomer(1/1.6,cv.width/2,cv.height/2);});
  addEventListener('resize',()=>{if(ouvert){taille();dessiner();}});
  cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),k=cv.width/r.width;zoomer(e.deltaY<0?1.25:.8,(e.clientX-r.left)*k,(e.clientY-r.top)*k);},{passive:false});
  // glisser (un doigt), pincer (deux doigts), toucher un repère
  const ptr=new Map();let dep=null,dist0=0,zoom0=1,bouge=false,dernierTap=0;
  const pos=e=>{const r=cv.getBoundingClientRect(),k=cv.width/r.width;return [(e.clientX-r.left)*k,(e.clientY-r.top)*k];};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,pos(e));bouge=false;cv.style.cursor='grabbing';
    if(ptr.size===1)dep={s:pos(e),vx,vy};else if(ptr.size===2){const [a,b]=[...ptr.values()];dist0=Math.hypot(a[0]-b[0],a[1]-b[1])||1;zoom0=zoom;}});
  cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,pos(e));
    if(ptr.size===1&&dep){const p=pos(e);if(Math.hypot(p[0]-dep.s[0],p[1]-dep.s[1])>6)bouge=true;vx=dep.vx-(p[0]-dep.s[0])/echelle;vy=dep.vy-(p[1]-dep.s[1])/echelle;dessiner();}
    else if(ptr.size===2){bouge=true;const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],av=versCarte(m[0],m[1]);zoom=zoom0*d/dist0;borne();const ap=versCarte(m[0],m[1]);vx+=av[0]-ap[0];vy+=av[1]-ap[1];dessiner();}});
  const lever=e=>{if(!ptr.has(e.pointerId))return;const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);cv.style.cursor='grab';
    if(ptr.size===1){const [id,q]=[...ptr.entries()][0];dep={s:q,vx,vy};}else if(!ptr.size){dep=null;
      if(!bouge&&e.type==='pointerup'){const t=performance.now();
        if(t-dernierTap<320){zoomer(2,p[0],p[1]);dernierTap=0;return;}dernierTap=t;
        const dec=E.decouvertes||[];let best=null,bd=1e9;SITES.forEach(q=>{const [sx,sy]=versEcran(q.px,q.py),d=Math.hypot(sx-p[0],sy-p[1]);if(d<bd){bd=d;best=q;}});
        if(best&&bd<Math.max(26,echelle*14))montrer(dec.includes(best.id)?best.icone+' '+best.nom:'❓ Un lieu à découvrir en volant jusqu’à lui');}}};
  cv.addEventListener('pointerup',lever);cv.addEventListener('pointercancel',lever);
  return {maj(){if(ouvert)dessiner();else dessinerMini();},ouvrir,fermer,estOuvert:()=>ouvert,etat:()=>({pret,zoom,vx,vy})};
}
