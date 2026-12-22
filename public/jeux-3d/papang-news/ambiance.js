import * as T from './lib/kwworld-marcheur/three-kw.js';
import {creerBrume} from './brume.js';
// Ambiance du soir de « Papangue de l'île » (10 déc. 2026) : quatre choses qui font sentir la fin d'un beau jour dans les Hauts et les vallées.
//  1. brume de fond de vallée : nappes basses qui s'installent dans les creux (même moteur que la brume des Hauts, autre réglage), plus présentes et plus dorées à l'aube et au crépuscule ;
//  2. rayons de soleil dans les arbres : rubans de lumière obliques, dans l'axe du soleil, posés en des lieux fixes de la forêt (même principe que la brume : ils ne suivent pas l'oiseau), qui s'allument et s'éteignent en fondu ;
//  3. lumière dorée du soir : soleil et ciel plus chauds quand le soleil est bas, et jusqu'à la tombée de la nuit (on ajoute seulement une teinte, le cœur de KwFX n'est pas modifié) ;
//  4. nuages : plus nombreux le soir (réglage dans vol.js), dérive un peu plus vive (ciel.js).
// Aucun moteur modifié. `?ambiance=0` coupe tout, `?vallee=0` coupe seulement la brume de vallée, `?rayons=0` seulement les rayons.
// Mesuré dans Chromium (rendu logiciel) seulement, pas sur iPhone/iPad.
const k01=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
const hash=(i,j,g)=>{let h=Math.imul(i+211,374761393)^Math.imul(j+97,668265263)^Math.imul(g+5,2246822519);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};

function texFut(){
  const cv=document.createElement('canvas');cv.width=64;cv.height=256;const g=cv.getContext('2d'),im=g.createImageData(64,256);
  for(let y=0;y<256;y++)for(let x=0;x<64;x++){
    const u=(x-31.5)/32,v=y/255,a=Math.exp(-u*u*2.2)*Math.sin(Math.PI*Math.pow(v,.75))*(.55+.45*Math.sin(v*11+u*4));
    const i=(y*64+x)*4;im.data[i]=255;im.data[i+1]=232;im.data[i+2]=170;im.data[i+3]=Math.max(0,Math.min(255,a*255));}
  g.putImageData(im,0,0);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export function creerAmbiance({scene,host,cam,solKm,W,H,KM,land,kwGeoGround,small,meteo,nuit}){
  const off=/[?&]ambiance=0\b/.test(location.search);
  const sansRayons=off||/[?&]rayons=0\b/.test(location.search);
  // le soir reste doré jusqu'à ce que la nuit tombe franchement (le « dore » du cœur retombe dès que le soleil approche de l'horizon)
  const orSoir=c=>{const nu=nuit?nuit.N:0;return Math.max(Math.max(0,Math.min(1,c.dore||0)),k01(nu,.02,.15)*(1-k01(nu,.5,.9)));};
  // ---------- 1. brume de fond de vallée ----------
  let VAL={tick(){},nombre:()=>0,actif:false,RG:{c:new T.Color(),k:0,mul:1}};
  if(!off){try{VAL=creerBrume({T,scene,W,H,KM,land,kwGeoGround,small,opts:{nom:'vallee',aMin:12,aMax:760,mA:[12,90],dA:[480,760],vMax:80,vent:.12,base:.1,val:.8,dy:.024,ray:small?3.4:4.8}});}
  catch(err){console.warn('Brume de vallée indisponible',err);}}
  // ---------- 2. rayons de soleil dans les arbres ----------
  const N=sansRayons?0:(small?7:12),C=.8,R=small?2.3:3,tex=texFut(),futs=[],groupe=new T.Group();groupe.visible=false;scene.add(groupe);
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),qq=new T.Quaternion(),fw=new T.Vector3(),zl=new T.Vector3(),nv=new T.Vector3(),cr=new T.Vector3(),qr=new T.Quaternion();
  for(let i=0;i<N;i++){
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide,opacity:0,color:0xffe9b0});
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1),mat);mesh.renderOrder=3;mesh.frustumCulled=false;mesh.visible=false;groupe.add(mesh);
    futs.push({mesh,mat,key:null,x:0,z:0,w:.4,h:.7,ph:0,a:0});
  }
  const cache=new Map();
  function cellule(i,j){
    const k=i+','+j;let L=cache.get(k);if(L!==undefined)return L;L=null;
    const x=(i+.15+.7*hash(i,j,2))*C,z=(j+.15+.7*hash(i,j,3))*C,px=x/KM+W/2,py=z/KM+H/2;
    if(px>6&&py>6&&px<W-7&&py<H-7){const alt=land(px,py);
      // les trouées se font dans la forêt des bas et des mi-pentes, entre 120 et 1 750 m
      if(alt>120&&alt<1750&&hash(i,j,1)<.5)L={x,z,w:.3+.3*hash(i,j,4),h:.5+.4*hash(i,j,5),ph:hash(i,j,6)*6.28};}
    cache.set(k,L);if(cache.size>4000)cache.delete(cache.keys().next().value);return L;
  }
  let lx=1e9,lz=1e9;
  function affecter(){
    cam.getWorldDirection(fw);const fh=Math.hypot(fw.x,fw.z)||1,cx=cam.position.x,cz=cam.position.z,ci=Math.floor(cx/C),cj=Math.floor(cz/C),nc=Math.ceil(R/C);
    const lst=[];
    for(let a=-nc;a<=nc;a++)for(let b=-nc;b<=nc;b++){const L=cellule(ci+a,cj+b);if(!L)continue;
      const dx=L.x-cx,dz=L.z-cz,d=Math.hypot(dx,dz);if(d>R)continue;
      const derriere=d>.5&&(dx*fw.x+dz*fw.z)/fh/d<-.2;lst.push({k:(ci+a)+','+(cj+b),L,s:d+(derriere?2.5:0)});}
    lst.sort((u,v)=>u.s-v.s);const gardes=new Set(),vus=new Set(),tete=lst.slice(0,N);
    tete.forEach(e=>gardes.add(e.k));
    futs.forEach(f=>{if(f.key&&!gardes.has(f.key))f.key=null;else if(f.key)vus.add(f.key);});
    for(const e of tete){if(vus.has(e.k))continue;
      // une place libre, de préférence déjà éteinte : le rayon naît en fondu
      let best=null;futs.forEach(f=>{if(!f.key&&(!best||f.a<best.a))best=f;});if(!best)break;
      best.key=e.k;best.x=e.L.x;best.z=e.L.z;best.w=e.L.w;best.h=e.L.h;best.ph=e.L.ph;best.a=0;vus.add(e.k);}
  }
  // ---------- 2 bis. éblouissement : halo et voile chaud quand on regarde vers le soleil (calque HTML, `?eblouis=0` pour couper) ----------
  const EBL=(()=>{if(off||/[?&]eblouis=0\b/.test(location.search))return {maj(){}};
    const cv=host.r&&host.r.domElement;if(!cv||!cv.parentNode)return {maj(){}};
    const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;mix-blend-mode:screen;opacity:0;transition:none;';
    cv.parentNode.insertBefore(d,cv.nextSibling);
    const dir=new T.Vector3(),sp=new T.Vector3(),pr=new T.Vector3();let dernier=-1;
    return {maj(c,cov,jour){
      cam.getWorldDirection(dir);sp.set(c.pos[0],c.pos[1],c.pos[2]).normalize();
      const f=dir.dot(sp),devant=Math.max(0,f);
      // le soleil doit être au-dessus de l'horizon (sinon rien à éblouir) et peu masqué par les nuages
      const haut=k01(sp.y,-.02,.12),k=Math.pow(devant,5)*haut*jour*(1-.6*cov);
      if(k<.012){if(dernier!==0){d.style.opacity='0';dernier=0;}return;}
      pr.copy(cam.position).addScaledVector(sp,50).project(cam);
      const px=(pr.x*.5+.5)*100,py=(-pr.y*.5+.5)*100,w=Math.pow(devant,24);
      const col=tmp.setHex(c.soleil);const r=Math.round(255*Math.min(1,col.r*1.1)),g=Math.round(255*Math.min(1,col.g*1.05)),b=Math.round(255*Math.min(1,col.b));
      d.style.background=`radial-gradient(circle at ${px.toFixed(1)}% ${py.toFixed(1)}%,rgba(255,252,240,${(.85*w).toFixed(3)}) 0%,rgba(${r},${g},${b},${(.5*w+.12*k).toFixed(3)}) 7%,rgba(${r},${g},${b},${(.22*k).toFixed(3)}) 24%,rgba(${r},${g},${b},${(.1*k).toFixed(3)}) 55%,rgba(${r},${g},${b},0) 85%)`;
      d.style.opacity=String(Math.min(1,.5+k));dernier=1;}};})();
  // ---------- 3. lumière dorée ----------
  const or=new T.Color(0xffb468),orCiel=new T.Color(0xffd7a0),orSol=new T.Color(0x7a5a3a),tmp=new T.Color();
  // La lumière du ciel repart de sa couleur de base à chaque image (22 déc. 2026) : avant, chaque image la réchauffait un peu plus et toute l'île virait à l'orange en quelques secondes.
  const hemi0=host.hemi?{h:host.hemi.color.clone(),s:host.hemi.groundColor&&host.hemi.groundColor.clone()}:null;
  function chaud(c){
    if(off)return;
    if(hemi0){host.hemi.color.copy(hemi0.h);if(hemi0.s)host.hemi.groundColor.copy(hemi0.s);}
    // ombres de nuages sur le sol : couverture du ciel (même formule que le dôme) et lumière du jour
    if(host.terrainU){const nu=nuit?nuit.N:0,cov=Math.min(1,((.3+.6*(meteo?meteo.ST.cur.nuages:.2))*(1-.55*nu)+.16*Math.max(0,c.dore||0))*1.1),jour=Math.max(0,Math.min(1,(c.intensiteSoleil||0)/1.6))*(1-Math.min(1,nu*1.4));
      host.terrainU.kwCloud.value.set(performance.now()/1000,cov,jour,0);}
    EBL.maj(c,Math.min(1,((.3+.6*(meteo?meteo.ST.cur.nuages:.2)))),Math.max(0,Math.min(1,(c.intensiteSoleil||0)/1.6))*(1-Math.min(1,(nuit?nuit.N:0)*1.4)));
    // mer : soleil réel pour le chemin de lumière (avant, l'océan gardait un soleil fixe), plus chaud et plus étalé quand il est bas
    const ou=host.oceanUniforms;if(ou&&ou.uSunCol){const n2=Math.hypot(c.pos[0],c.pos[1],c.pos[2])||1,ey=c.pos[1]/n2,nu2=nuit?nuit.N:0;
      ou.uSunDir.value.set(c.pos[0]/n2,c.pos[1]/n2,c.pos[2]/n2);tmp.setHex(c.soleil);ou.uSunCol.value.set(tmp.r,tmp.g,tmp.b);ou.uLow.value=(1-k01(ey,.08,.62))*(1-Math.min(1,nu2*1.3));}
    const d=orSoir(c);if(d<.002)return;
    host.sun.color.lerp(or,.38*d);host.sun.intensity*=1+.2*d;
    if(host.hemi){host.hemi.color.lerp(orCiel,.3*d);if(host.hemi.groundColor)host.hemi.groundColor.lerp(orSol,.35*d);}
  }
  // ---------- boucle ----------
  function maj(t,dt,c){
    if(off)return;
    const sombre=meteo?meteo.ST.cur.sombre:0,pluie=meteo?meteo.ST.cur.pluie:0,nu=nuit?nuit.N:0;
    const d=orSoir(c),clair=(1-Math.min(1,sombre*1.4))*(1-Math.min(1,pluie*.8))*(1-Math.min(1,nu*1.5));
    // brume de vallée : plus épaisse et plus dorée quand le soleil est bas, plus fine en plein jour
    VAL.RG.mul=(.8+1.25*d)*(1-.45*nu)*(1+.4*Math.min(1,pluie));VAL.RG.k=.5*d;VAL.RG.c.setHex(0xffc890);
    VAL.tick(cam,dt);
    if(!N)return;
    // rayons : dans l'axe du soleil, un peu plus obliques que lui pour se lire à travers les arbres
    const n=Math.hypot(c.pos[0],c.pos[1],c.pos[2])||1;dir.set(c.pos[0]/n,c.pos[1]/n,c.pos[2]/n);const eh=dir.y;
    dir.y=eh*.55+.06;dir.normalize();
    const elev=k01(eh,.03,.16)*(1-.55*k01(eh,.6,.95)),base=elev*clair*(.75+.55*d);
    if(Math.hypot(cam.position.x-lx,cam.position.z-lz)>.18){lx=cam.position.x;lz=cam.position.z;affecter();}
    let vis=false;const k=Math.min(1,Math.max(0,dt)*1.6);
    qq.setFromUnitVectors(up,dir);
    futs.forEach(f=>{
      let cible=0;
      if(f.key&&base>.004){const dc=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);
        cible=Math.min(.9,base*k01(dc,.1,.45)*(1-k01(dc,R*.65,R))*(.75+.25*Math.sin(t*.45+f.ph)));}
      f.a+=(cible-f.a)*k;
      f.mesh.visible=f.a>.004;if(!f.mesh.visible)return;vis=true;
      const g=Math.max(0,solKm(f.x,f.z)),L=f.h;
      f.mesh.scale.set(f.w,L,1);f.mesh.position.set(f.x+dir.x*L*.5,g+dir.y*L*.5,f.z+dir.z*L*.5);
      // ruban qui pivote autour de l'axe du soleil pour toujours montrer sa face (jamais une barre fine vue de la tranche)
      f.mesh.quaternion.copy(qq);zl.set(0,0,1).applyQuaternion(qq);
      nv.copy(cam.position).sub(f.mesh.position);nv.addScaledVector(dir,-nv.dot(dir));
      if(nv.lengthSq()>1e-8){nv.normalize();cr.crossVectors(zl,nv);qr.setFromAxisAngle(dir,Math.atan2(cr.dot(dir),zl.dot(nv)));f.mesh.quaternion.premultiply(qr);}
      f.mat.opacity=f.a;tmp.setHex(0xffe9b0).lerp(or,.6*d);f.mat.color.copy(tmp);
    });
    groupe.visible=vis;
  }
  return {futs,groupe,maj,chaud,nombreVallee:()=>VAL.nombre(),rayons:()=>futs.filter(f=>f.a>.02).length,off};
}
