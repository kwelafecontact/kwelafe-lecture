// Me balader n'importe où sur la carte de La Réunion : on glisse le doigt pour avancer et tourner, la caméra suit.
// Le personnage est celui de Papang et de Maurice (copie identique dans lib/humain.js). Les arbres près de soi viennent de la réserve ;
// leur place est imaginée, choisie d'après l'altitude. La carte compte en kilomètres.
import {creerHumain} from './lib/humain.js';
const ETAGES=[[60,['filao','filao','cocotier'],9],[650,['canne-a-sucre','canne-a-sucre','canne-a-sucre','flamboyant','cocotier'],13],[1300,['tan-rouge','petit-mahot','fanjan','tamarin-des-hauts'],14],[2000,['tamarin-des-hauts','fanjan','tamarin-des-hauts','branle-vert'],14],[2600,['branle-vert'],8]];
export function creerMarche({T,sc,cam,dom,sol,reserve,pres=null,heure=()=>12,voies=()=>[],bandeau,manche,lieux,limites}){
  const E={x:0,z:0,y:0,cap:0,tangage:0,roulis:0,vit:0},ent={x:0,y:0},touches=new Set();let on=false,ptr=null,ox=0,oy=0,neuf=true,tb=0,foret=null,demande=false,centre=null,troncs=[];
  const mer=(x,z)=>sol(x,z)<.0006;
  const vrai=()=>!!pres&&pres.pret(E.x,E.z); // le carré des vraies données est là
  // ni la mer, ni une paroi (on juge la pente sur 4 m), ni à travers un tronc
  const raide=(x,z)=>Math.hypot(sol(x+.004,z)-sol(x-.004,z),sol(x,z+.004)-sol(x,z-.004))/.008>1.2;
  const gene=(x,z)=>mer(x,z)||(!raide(E.x,E.z)&&raide(x,z))||(vrai()&&pres.gene(x,z))||troncs.some(t=>Math.hypot(x-t[0],z-t[1])<.0007);
  const HM=creerHumain({T,scene:sc,solKm:sol,limites,obstacle:gene});
  const lumieres=new T.Group(),soleil=new T.DirectionalLight(0xfff2dc,2.2);soleil.position.set(1,2,1);lumieres.add(soleil,new T.HemisphereLight(0xcfe4ff,0x6a5a42,1.3));lumieres.visible=false;sc.add(lumieres);
  const RAY=62,cP=new T.Vector3(),cT=new T.Vector3(),cR=new T.Vector3();
  dom.addEventListener('pointerdown',e=>{if(!on||ptr!==null)return;ptr=e.pointerId;ox=e.clientX;oy=e.clientY;try{dom.setPointerCapture(ptr)}catch(x){}manche.hidden=false;manche.style.left=ox+'px';manche.style.top=oy+'px';manche.firstChild.style.transform=''});
  dom.addEventListener('pointermove',e=>{if(!on||e.pointerId!==ptr)return;let dx=e.clientX-ox,dy=e.clientY-oy;const l=Math.hypot(dx,dy),k=Math.min(1,l/RAY);if(l>1){dx=dx/l*k;dy=dy/l*k}else dx=dy=0;ent.x=dx;ent.y=dy;manche.firstChild.style.transform=`translate(${dx*RAY*.7}px,${dy*RAY*.7}px)`});
  const lache=e=>{if(e.pointerId!==ptr)return;ptr=null;ent.x=ent.y=0;manche.hidden=true};for(const n of['pointerup','pointercancel'])dom.addEventListener(n,lache);
  addEventListener('keydown',e=>{if(on&&/^(Arrow|[zqsd]$)/.test(e.key)){touches.add(e.key);e.preventDefault()}});addEventListener('keyup',e=>touches.delete(e.key));addEventListener('blur',()=>touches.clear());
  const surVoie=(L,x,z)=>L.some(([ax,az,bx,bz,l])=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-dx*t,z-az-dz*t)<l});
  // l'herbe sous les pieds : des touffes à brins courbes dans un rayon de 22 m, toujours les mêmes au même endroit (mètres comptés en kilomètres)
  const touffe=(()=>{const P=[],C=[],alea=k=>{const v=Math.sin(k*91.7+3.1)*43758.5453;return v-Math.floor(v)};
    for(let b=0;b<11;b++){const a=alea(b)*6.28,r=alea(b+20)*.16,h=.16+.24*alea(b+40),l=.014,bx=Math.cos(a)*r,bz=Math.sin(a)*r,px=Math.cos(a+1.57)*l,pz=Math.sin(a+1.57)*l,cx=Math.cos(a)*h*.35,cz=Math.sin(a)*h*.35;
      P.push(bx-px,0,bz-pz,bx+px,0,bz+pz,bx+cx*.35+px*.7,h*.6,bz+cz*.35+pz*.7,bx-px,0,bz-pz,bx+cx*.35+px*.7,h*.6,bz+cz*.35+pz*.7,bx+cx*.35-px*.7,h*.6,bz+cz*.35-pz*.7,bx+cx*.35-px*.7,h*.6,bz+cz*.35-pz*.7,bx+cx*.35+px*.7,h*.6,bz+cz*.35+pz*.7,bx+cx,h,bz+cz);
      for(const v of[.45,.45,.85,.45,.85,.85,.85,.85,1.15])C.push(v,v,v)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));const n=[];for(let i=0;i<P.length/3;i++)n.push(0,1,0);g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g})();
  const PAS=.55,N=40,herbe=new T.InstancedMesh(touffe,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),(2*N+1)**2);herbe.frustumCulled=false;herbe.visible=false;herbe.count=0;sc.add(herbe);
  const m4=new T.Matrix4(),q4=new T.Quaternion(),ey=new T.Vector3(0,1,0),v3=new T.Vector3(),e3=new T.Vector3(),coul=new T.Color();let ici=null;
  function semer(){ici=[E.x,E.z];let n=0;const V=voies(E.x,E.z);const pm=PAS/1000,i0=Math.round(E.x/pm),j0=Math.round(E.z/pm);
    for(let i=i0-N;i<=i0+N;i++)for(let j=j0-N;j<=j0+N;j++){const x=(i+hasard(i,j,11)-.5)*pm,z=(j+hasard(i,j,12)-.5)*pm,h=sol(x,z),d=Math.hypot(i-i0,j-j0)/N;if(h<.0025||d>1||hasard(i,j,13)<d*.55||surVoie(V,x,z))continue;let ph=null;if(vrai()){const c=pres.classe(x,z);if(c!==1&&c!==2&&!((c===3||c===0)&&hasard(i,j,17)<.3))continue;if(pres.maison(x,z))continue;ph=pres.couleur(x,z);if(!ph||ph[1]<ph[0]*.96)continue}
      const k=(.55+.75*hasard(i,j,14))*(1-.55*d*d)*.001,alt=h*1000;q4.setFromAxisAngle(ey,hasard(i,j,15)*6.28);m4.compose(v3.set(x,h,z),q4,e3.set(k,k,k));herbe.setMatrixAt(n,m4);
      const t=hasard(i,j,16);herbe.setColorAt(n,ph?coul.setRGB(Math.min(.5,ph[0]*(.85+.3*t)),Math.min(.62,ph[1]*(1+.3*t)+.04),Math.min(.3,ph[2]*.75),T.SRGBColorSpace):alt>2000?coul.setRGB(.30+.08*t,.27+.06*t,.14,T.SRGBColorSpace):coul.setRGB(.30+.20*t,.46+.14*t,.16+.05*t,T.SRGBColorSpace));n++}
    herbe.count=n;herbe.instanceMatrix.needsUpdate=true;if(herbe.instanceColor)herbe.instanceColor.needsUpdate=true}
  // un arbre au plus par case de 9 m, toujours le même au même endroit
  const hasard=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)};
  function planter(){if(!foret)return;if(vrai()){foret.objet.visible=false;troncs=[];centre=[E.x,E.z];return}centre=[E.x,E.z];troncs=[];const V=new Map(),L=[],P=.009,n=16,i0=Math.round(E.x/P),j0=Math.round(E.z/P);
    for(let i=i0-n;i<=i0+n;i++)for(let j=j0-n;j<=j0+n;j++){const x=(i+hasard(i,j,1)*.8)*P,z=(j+hasard(i,j,2)*.8)*P,h=sol(x,z),alt=h*1000,e=ETAGES.find(q=>alt<q[0]);if(!e||alt<2||hasard(i,j,3)>.55||raide(x,z)||Math.hypot(x-E.x,z-E.z)<.004)continue;const k=Math.floor(x/.2)+','+Math.floor(z/.2);if(!V.has(k))V.set(k,voies(x,z));if(surVoie(V.get(k),x,z))continue;
      const nom=e[1][hasard(i,j,4)*e[1].length|0];L.push([x,h,z,nom,.6+.5*hasard(i,j,5),hasard(i,j,6)*6.28]);if(nom!=='branle-vert'&&nom!=='canne-a-sucre')troncs.push([x,z])}
    foret.poser(L,.001)}
  function commencer(p){let{x,z}=p;for(let i=0;i<4000&&(mer(x,z)||raide(x,z));i++){const r=.03*Math.sqrt(i),a=i*2.39996;x=p.x+r*Math.cos(a);z=p.z+r*Math.sin(a)}
    E.x=x;E.z=z;E.cap=p.cap||0;E.y=sol(x,z);on=true;neuf=true;tb=0;troncs=[];HM.activer(E);HM.cap=E.cap;HM.ex=x;HM.ez=z;HM.maj();lumieres.visible=true;herbe.visible=true;semer();
    if(foret){foret.objet.visible=true;planter()}else if(reserve&&!demande){demande=true;reserve.foret(2000).then(f=>{foret=f;sc.add(f.objet);f.objet.visible=on;if(on)planter()}).catch(()=>{demande=false})}}
  function finir(){pres&&pres.finir();on=false;HM.desactiver(E);ptr=null;ent.x=ent.y=0;manche.hidden=true;bandeau.hidden=true;lumieres.visible=false;herbe.visible=false;if(foret)foret.objet.visible=false}
  function pas(dt){let ix=ent.x,iy=ent.y;if(touches.has('ArrowLeft')||touches.has('q'))ix=-1;if(touches.has('ArrowRight')||touches.has('d'))ix=1;if(touches.has('ArrowUp')||touches.has('z'))iy=-1;if(touches.has('ArrowDown')||touches.has('s'))iy=1;
    HM.avancer(E,{vire:-ix*.9,monte:-iy},Math.min(dt,.1));HM.ex=E.x;HM.ez=E.z;HM.maj();
    if(pres){const h=heure(),jour=.2+.8*Math.max(0,Math.min(1,(h-5.5)/2))*Math.max(0,Math.min(1,(19.2-h)/2));soleil.intensity=2.2*jour;const avantVrai=etaitVrai;etaitVrai=vrai();
      if(pres.maj(E.x,E.z,jour)||etaitVrai!==avantVrai){if(etaitVrai){if(foret)foret.objet.visible=false;troncs=[];degager();semer()}}}
    if(Math.hypot(E.x-ici[0],E.z-ici[1])>.004)semer();
    if(centre&&Math.hypot(E.x-centre[0],E.z-centre[1])>.04)planter();
    const s=Math.sin(E.cap),c=Math.cos(E.cap);cT.set(E.x+s*.006,E.y+.0008,E.z+c*.006);cP.set(E.x-s*.0075,E.y+.0034,E.z-c*.0075);
    if(vrai()&&pres.classe(E.x,E.z)===4)cP.y+=.0032; // dans les cannes, on regarde de plus haut
    if(vrai())for(let k=2;k<=8;k++){const f=k/8;if(pres.maison(E.x+(cP.x-E.x)*f,E.z+(cP.z-E.z)*f,.0003)){const g=Math.max(.12,(k-1.3)/8);cP.set(E.x+(cP.x-E.x)*g,cP.y+(1-g)*.0022,E.z+(cP.z-E.z)*g);break}} // un mur derrière : on se rapproche
    cP.y=Math.max(cP.y,sol(cP.x,cP.z)+.0016);
    if(neuf){cam.position.copy(cP);cR.copy(cT);neuf=false}else{const k=1-Math.exp(-dt*9);cam.position.lerp(cP,k);cR.lerp(cT,k);cam.position.y=Math.max(cam.position.y,sol(cam.position.x,cam.position.z)+.0012)}cam.up.set(0,1,0);cam.lookAt(cR);
    if((tb-=dt)<=0){tb=.5;let nom='',d=2;for(const l of lieux){const k=Math.hypot(l[1]-E.x,l[2]-E.z);if(k<d){d=k;nom=l[0]}}bandeau.hidden=false;const t=(nom?nom+' · ':'')+Math.round(E.y*1000)+' m';if(bandeau.textContent!==t)bandeau.textContent=t}}
  let etaitVrai=false;
  // arrivé dans un mur quand les maisons apparaissent : on sort au plus près
  function degager(){if(!pres.gene(E.x,E.z))return;const x0=E.x,z0=E.z;for(let i=1;i<3000;i++){const r=.001*Math.sqrt(i),a=i*2.39996,x=x0+r*Math.cos(a),z=z0+r*Math.sin(a);if(!pres.gene(x,z)&&!mer(x,z)){E.x=x;E.z=z;HM.ex=x;HM.ez=z;return}}}
  return{E,HM,commencer,finir,pas,actif:()=>on,arbres:()=>vrai()?pres.etat().arbres:troncs.length,herbes:()=>herbe.count};
}
