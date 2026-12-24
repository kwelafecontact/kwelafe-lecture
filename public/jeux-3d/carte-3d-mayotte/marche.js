// Se promener à pied n'importe où à Mayotte : on glisse le doigt n'importe où pour avancer et tourner, la caméra suit.
// Le personnage est celui de Papang (copie identique de jeux/papang-aujourdhui/lib/humain.js).
import {creerHumain} from './lib/humain.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function creerMarche({T,sc,cam,dom,sol:solNu,ville,bandeau,manche}){
  const E={x:0,z:0,y:0,cap:0,tangage:0,roulis:0,vit:0,distance:0},ent={x:0,y:0},touches=new Set();let on=false,ptr=null,ox=0,oy=0,ok=false,tb=0;
  const sol=ville.solPied||solNu;
  const mur=(x,z)=>ville.toitEn(x,z)>sol(x,z)+.0018||!!(ville.MO&&ville.MO.bute(x,z))||!!(ville.bute&&ville.bute(x,z));
  const HM=creerHumain({T,scene:sc,solKm:sol,limites:{x:29.8,z:34.8},obstacle:mur,marche:.00022});
  const RAY=62,cP=new T.Vector3(),cT=new T.Vector3(),cR=new T.Vector3();
  dom.addEventListener('pointerdown',e=>{if(!on||ptr!==null)return;ptr=e.pointerId;ox=e.clientX;oy=e.clientY;try{dom.setPointerCapture(ptr)}catch(x){}manche.hidden=false;manche.style.left=ox+'px';manche.style.top=oy+'px';manche.firstChild.style.transform=''});
  dom.addEventListener('pointermove',e=>{if(!on||e.pointerId!==ptr)return;let dx=e.clientX-ox,dy=e.clientY-oy;const l=Math.hypot(dx,dy),k=Math.min(1,l/RAY);if(l>1){dx=dx/l*k;dy=dy/l*k}else dx=dy=0;ent.x=dx;ent.y=dy;manche.firstChild.style.transform=`translate(${dx*40}px,${dy*40}px)`});
  const lache=e=>{if(e.pointerId!==ptr)return;ptr=null;ent.x=ent.y=0;manche.hidden=true};for(const n of['pointerup','pointercancel'])dom.addEventListener(n,lache);
  addEventListener('keydown',e=>{if(on&&/^(Arrow|[zqsd]$)/.test(e.key)){touches.add(e.key);e.preventDefault()}});addEventListener('keyup',e=>touches.delete(e.key));addEventListener('blur',()=>touches.clear());
  function commencer(p){E.x=p.x;E.z=p.z;E.cap=p.cap||0;E.y=sol(E.x,E.z);on=true;ok=false;HM.activer(E);HM.cap=E.cap;HM.ex=E.x;HM.ez=E.z;HM.mesh.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  function finir(){on=false;HM.desactiver(E);ptr=null;ent.x=ent.y=0;manche.hidden=true;bandeau.hidden=true;if(ville.mangrove)ville.mangrove.voir()}
  function pas(dt){let ix=ent.x,iy=ent.y;if(touches.has('ArrowLeft')||touches.has('q'))ix=-1;if(touches.has('ArrowRight')||touches.has('d'))ix=1;if(touches.has('ArrowUp')||touches.has('z'))iy=-1;if(touches.has('ArrowDown')||touches.has('s'))iy=1;
    HM.avancer(E,{vire:-ix*.9,monte:-iy},dt);HM.ex=E.x;HM.ez=E.z;HM.maj();
    const s=Math.sin(E.cap),c=Math.cos(E.cap);cT.set(E.x+s*.006,E.y+.0016,E.z+c*.006);cP.set(E.x-s*.0062,E.y+.0028,E.z-c*.0062);
    const ab=!!(ville.MO&&ville.MO.halle(E.x,E.z)),N=ab?16:6;   // à l'abri du marché, les murs sont proches : on cherche plus finement et on vise plus près
    for(let i=1;i<=N;i++){const f=i/N,x=E.x+(cP.x-E.x)*f,z=E.z+(cP.z-E.z)*f,y=E.y+.0016+(cP.y-E.y-.0016)*f;if(ville.toitEn(x,z)>y-.0004){const g=ab?Math.max(.15,(i-1.6)/N):Math.max(.3,(i-1.2)/6);cP.set(E.x+(cP.x-E.x)*g,cP.y+(1-g)*(ab?-.0006:.0010),E.z+(cP.z-E.z)*g);if(ab)cT.set(E.x+s*.006*g,E.y+.0014,E.z+c*.006*g);break}}
    cP.y=Math.max(cP.y,sol(cP.x,cP.z)+.0012);if(!ok){cam.position.copy(cP);cR.copy(cT);ok=true}else{const k=1-Math.exp(-dt*9);cam.position.lerp(cP,k);cR.lerp(cT,k)}cam.up.set(0,1,0);cam.lookAt(cR);
    if(ville.mangrove)ville.mangrove.voir(E.x,E.y+.0012,E.z);
    if((tb-=dt)<0){tb=.4;const n=ville.MO&&ville.MO.nom(E.x,E.z)||ville.rue(E.x,E.z);bandeau.hidden=false;const t=n||'Rue sans nom';if(bandeau.textContent!==t)bandeau.textContent=t}}
  // un sol qui avance (la barge) emporte le marcheur et la caméra
  function porter(x,z,d){const dx=x-E.x,dz=z-E.z;E.x=HM.ex=x;E.z=HM.ez=z;E.cap+=d;HM.cap=E.cap;cR.x+=dx;cR.z+=dz;cam.position.x+=dx;cam.position.z+=dz}
  return{E,HM,commencer,finir,pas,porter,actif:()=>on};
}
