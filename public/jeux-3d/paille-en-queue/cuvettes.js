// Cuvettes des bassins (10 déc. 2026) : le terrain du jeu a des mailles de 214 m, bien plus grandes qu'un bassin (80 à 110 m) ; on ne peut donc pas le creuser sommet par sommet.
// Pour chaque bassin qui n'est pas dans le lit d'une rivière déjà creusée : (1) un trou est découpé dans le terrain avec le masque de KwFX_RIVIERE, (2) une pièce de terrain à maille fine le remplace :
// au centre une vasque, autour des berges de basalte qui montent du niveau de l'eau jusqu'au sol réel, puis un raccord exact avec le terrain. ?cuvettes=0 pour couper.
import * as T from './lib/kwworld-marcheur/three-kw.js';
const h2=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
const lisse=t=>t*t*(3-2*t);
export function creerCuvettes({scene,host,solKm,lieux,W,H,KM,small}){
  const tr=host&&host.terrain;if(!tr||!tr.mat||!tr.rivCv||/[?&]cuvettes=0\b/.test(location.search))return {n:0,liste:[]};
  const mat=tr.mat.clone();
  mat.onBeforeCompile=sh=>{tr.mat.onBeforeCompile(sh);sh.fragmentShader=sh.fragmentShader.replace('texture2D(kwRiv,rvq).r>.5','false');};   // la pièce n'est pas percée par le masque de rivière
  mat.customProgramCacheKey=()=>'cuvette-bassin';
  const cv=tr.rivCv,cx=cv.getContext('2d'),Sx=cv.width/W,Sy=cv.height/H;cx.fillStyle='#f00';
  const N=small?28:44,liste=[];
  lieux.filter(b=>b.cuvette).forEach((b,bi)=>{
    const r=b.r,Rb=r*2,Rh=Rb+.07,Rp=Rh+.1;
    // niveau de l'eau : un peu au-dessous du quart le plus bas du sol autour, pour que l'eau reste dans une vraie cuvette
    const an=[];for(let k=0;k<8;k++){const a=k/8*Math.PI*2;an.push(solKm(b.x+Math.cos(a)*r*1.3,b.z+Math.sin(a)*r*1.3));}an.sort((p,q)=>p-q);
    const wl=Math.max(.0006,an[2]-.0003),prof=r*.22;
    const haut=(x,z)=>{const d=Math.hypot(x-b.x,z-b.z),g=solKm(x,z);
      if(d<=r*.92){const q=d/(r*.92);return wl-prof*(1-q*q);}
      if(d<=Rb){const s=lisse(Math.min(1,(d-r*.92)/(Rb-r*.92))),a=Math.atan2(z-b.z,x-b.x),rug=(h2(Math.round(a*7),bi)-.5)*.0009*(1-s)*Math.min(1,(d-r*.92)/(r*.3));return wl+(g-wl)*s+rug;}
      return g-.0004;};
    b.y=wl+.0007;b.surf=(x,z)=>Math.max(haut(x,z),wl-.0002);
    // trou dans le terrain
    cx.beginPath();cx.arc((b.x/KM+W/2)*Sx,(b.z/KM+H/2)*Sy,Rh/KM*Sx,0,Math.PI*2);cx.fill();
    // pièce à maille fine : anneaux plus serrés près de l'eau
    const rad=[0,.4*r,.75*r,.92*r,r,1.08*r,1.2*r,1.35*r,1.55*r,1.78*r,Rb,Rb+(Rh-Rb)*.5,Rh,Rh+(Rp-Rh)*.5,Rp];
    const pos=[],uv=[],col=[],idx=[];
    rad.forEach((rr,ri)=>{const n=ri===0?1:N;for(let k=0;k<n;k++){const a=k/N*Math.PI*2,x=b.x+Math.cos(a)*rr,z=b.z+Math.sin(a)*rr,y=haut(x,z);pos.push(x,y,z);
      uv.push((x/KM+W/2)/(W-1),1-(z/KM+H/2)/(H-1));
      const t=Math.min(1,Math.max(0,(rr-r*.92)/(Rb-r*.92))),sh=rr<=r?.3:(.4+.6*Math.pow(t,.8))*(.92+.16*h2(k+ri*13,bi+3));col.push(sh,sh,sh);}});
    const dep=ri=>ri===0?0:1+(ri-1)*N;
    for(let k=0;k<N;k++){idx.push(0,dep(1)+(k+1)%N,dep(1)+k);}
    for(let ri=1;ri<rad.length-1;ri++)for(let k=0;k<N;k++){const a=dep(ri)+k,b2=dep(ri)+(k+1)%N,c=dep(ri+1)+k,d=dep(ri+1)+(k+1)%N;idx.push(a,b2,c,b2,d,c);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,mat);m.name='cuvette-'+b.id;m.frustumCulled=true;scene.add(m);liste.push({id:b.id,wl,rayon:r});
  });
  if(liste.length)tr.rivTex.needsUpdate=true;
  return {n:liste.length,liste};
}
