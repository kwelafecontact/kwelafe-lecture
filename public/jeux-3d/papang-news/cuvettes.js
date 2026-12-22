// Cuvettes des bassins (10 déc. 2026) : le terrain du jeu a des mailles de 214 m, bien plus grandes qu'un bassin (80 à 110 m) ; on ne peut donc pas le creuser sommet par sommet.
// Pour chaque bassin qui n'est pas dans le lit d'une rivière déjà creusée : (1) un trou est découpé dans le terrain avec le masque de KwFX_RIVIERE, (2) une pièce de terrain à maille fine le remplace :
// au centre une vasque, autour des berges de basalte qui montent du niveau de l'eau jusqu'au sol réel, puis un raccord exact avec le terrain. ?cuvettes=0 pour couper.
import * as T from './lib/kwworld-marcheur/three-kw.js';
const h2=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
const lisse=t=>t*t*(3-2*t);
export function creerCuvettes({scene,host,solKm,lieux,W,H,KM,small,eauMat}){
  const tr=host&&host.terrain;if(!tr||!tr.mat||!tr.rivCv||/[?&]cuvettes=0\b/.test(location.search))return {n:0,liste:[]};
  const mat=tr.mat.clone();
  const BAS=`
varying vec3 bsWP;
float bsH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 bsH2(vec2 p){return vec2(bsH(p),bsH(p+vec2(19.3,7.7)));}
// colonnes de basalte vues du dessus : cellules de Voronoï, joints sombres, teintes variables
vec3 bsBasalte(vec2 q){vec2 i=floor(q),f=fract(q);float d1=9.,d2=9.;vec2 id=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=bsH2(i+g);vec2 r=g+o*.85+.075-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=i+g;}else if(d<d2)d2=d;}
  float joint=smoothstep(0.,.12,sqrt(d2)-sqrt(d1));float t=bsH(id);
  vec3 c=mix(vec3(.105,.11,.125),vec3(.2,.2,.215),t*t);c+=vec3(.03,.025,.01)*bsH(id+3.1);
  float fin=bsH(floor(q*5.))*.06;return c*(.55+.45*joint)*(1.-fin);}
`;
  mat.onBeforeCompile=sh=>{tr.mat.onBeforeCompile(sh);sh.fragmentShader=sh.fragmentShader.replace('texture2D(kwRiv,rvq).r>.5','false');   // la pièce n'est pas percée par le masque de rivière
    // basalte sur les berges : plus la couleur de sommet est sombre (près de l'eau), plus la roche remplace la terre
    sh.vertexShader='varying vec3 bsWP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbsWP=transformed;');
    sh.fragmentShader=BAS+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float roche=1.-smoothstep(.5,.98,vColor.r);vec3 bz=bsBasalte(bsWP.xz*260.)*(.55+.55*smoothstep(.28,.7,vColor.r));bz=mix(bz,bz*vec3(.8,.9,.95),1.-smoothstep(.28,.45,vColor.r));diffuseColor.rgb=mix(diffuseColor.rgb,bz,roche);}');};
  mat.customProgramCacheKey=()=>'cuvette-bassin';
  const cv=tr.rivCv,cx=cv.getContext('2d'),Sx=cv.width/W,Sy=cv.height/H;cx.fillStyle='#f00';
  const liste=[];
  lieux.filter(b=>b.cuvette).forEach((b,bi)=>{
    const riv=b.cuvette==='riviere',r=b.r,Rb=r*(riv?1.5:2),Rh=Rb+.07,Rp=Rh+.1;
    // niveau de l'eau : un peu au-dessous du quart le plus bas du sol autour, pour que l'eau reste dans une vraie cuvette
    const an=[];for(let k=0;k<8;k++){const a=k/8*Math.PI*2;an.push(solKm(b.x+Math.cos(a)*r*1.3,b.z+Math.sin(a)*r*1.3));}an.sort((p,q)=>p-q);
    let wl=Math.max(.0006,an[2]-.0003);
    if(riv){const c=[];for(let k=0;k<12;k++){const a=k/12*Math.PI*2;c.push(solKm(b.x+Math.cos(a)*r*.6,b.z+Math.sin(a)*r*.6));}c.push(solKm(b.x,b.z));c.sort((p,q)=>p-q);wl=Math.max(.0006,c[1]-.0004);}   // rivière : l'eau suit le fond du chenal déjà creusé
    // Eau jamais perchée (12 déc. 2026) : le niveau d'une cuvette ne dépasse plus le point le plus bas du terrain à la jonction du raccord (Grand Étang : +8 m au bord bas). ?eau=ancien pour l'ancien calcul.
    if(!/[?&]eau=ancien\b/.test(location.search)){let lo=1e9;for(let k=0;k<24;k++){const a=k/24*Math.PI*2;lo=Math.min(lo,solKm(b.x+Math.cos(a)*Rb,b.z+Math.sin(a)*Rb));}wl=Math.max(.0006,Math.min(wl,lo-.0004));}
    const prof=r*.22;
    const dSeg=(px,pz,a,c)=>{const vx=c.x-a.x,vz=c.z-a.z,l=vx*vx+vz*vz||1e-9,t=Math.max(0,Math.min(1,((px-a.x)*vx+(pz-a.z)*vz)/l));return Math.hypot(px-a.x-vx*t,pz-a.z-vz*t);};
    const dCanal=(x,z)=>{let m=9;(b.canaux||[]).forEach(P=>{for(let i=0;i<P.length-1;i++){const d=dSeg(x,z,P[i],P[i+1]);if(d<m)m=d;}});return m;};
    const haut=(x,z)=>{const h=base(x,z);if(!b.canaux)return h;const dm=dCanal(x,z);if(dm>=.05)return h;const g=solKm(x,z),k=1-lisse(Math.max(0,Math.min(1,(dm-.015)/.035))),fond=Math.max(wl-.0004,g-.005);return h*(1-k)+Math.min(h,fond)*k;};
    const base=(x,z)=>{const d=Math.hypot(x-b.x,z-b.z),g=solKm(x,z);
      if(d<=r*.92){const q=d/(r*.92);return wl-prof*(1-q*q);}
      if(d<=Rb){const s=lisse(Math.min(1,(d-r*.92)/(Rb-r*.92))),a=Math.atan2(z-b.z,x-b.x),rug=(h2(Math.round(a*7),bi)-.5)*.0009*(1-s)*Math.min(1,(d-r*.92)/(r*.3));return wl+(g-wl)*s+rug;}
      return g-.0004;};

    b.y=wl+.0007;b.surf=(x,z)=>Math.max(haut(x,z),wl-.0002);
    // trou dans le terrain
    cx.beginPath();cx.arc((b.x/KM+W/2)*Sx,(b.z/KM+H/2)*Sy,Rh/KM*Sx,0,Math.PI*2);cx.fill();
    // pièce à maille fine : anneaux plus serrés près de l'eau
    const N=b.canaux&&b.canaux.length?(small?64:96):(small?28:44);
    const rad=[0,.4*r,.75*r,.92*r,r,1.08*r,1.2*r,1.35*r,1.55*r,1.78*r,Rb,Rb+(Rh-Rb)*.5,Rh,Rh+(Rp-Rh)*.5,Rp];
    const pos=[],uv=[],col=[],idx=[];
    rad.forEach((rr,ri)=>{const n=ri===0?1:N;for(let k=0;k<n;k++){const a=k/N*Math.PI*2,x=b.x+Math.cos(a)*rr,z=b.z+Math.sin(a)*rr,y=haut(x,z);pos.push(x,y,z);
      uv.push((x/KM+W/2)/(W-1),1-(z/KM+H/2)/(H-1));
      const t=Math.min(1,Math.max(0,(rr-r*.92)/(Rb-r*.92))),sh=rr<=r?.3:(.4+.6*Math.pow(t,.8))*(.92+.16*h2(k+ri*13,bi+3));col.push(sh,sh,sh);}});
    const dep=ri=>ri===0?0:1+(ri-1)*N;
    for(let k=0;k<N;k++){idx.push(0,dep(1)+(k+1)%N,dep(1)+k);}
    for(let ri=1;ri<rad.length-1;ri++)for(let k=0;k<N;k++){const a=dep(ri)+k,b2=dep(ri)+(k+1)%N,c=dep(ri+1)+k,d=dep(ri+1)+(k+1)%N;idx.push(a,b2,c,b2,d,c);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    (b.canaux||[]).forEach((P,ci)=>{const pos2=[],idx2=[];const pts=[];for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/.025));for(let k=0;k<n;k++)pts.push({x:a.x+(c.x-a.x)*k/n,z:a.z+(c.z-a.z)*k/n});}pts.push(P[P.length-1]);
      const uv2=[],vit2=[],ecu2=[];let Lc=0;
      pts.forEach((q,i)=>{const nx=pts[Math.min(pts.length-1,i+1)],pv=pts[Math.max(0,i-1)];let dx=nx.x-pv.x,dz=nx.z-pv.z;const nn=Math.hypot(dx,dz)||1;dx/=nn;dz/=nn;if(i)Lc+=Math.hypot(q.x-pts[i-1].x,q.z-pts[i-1].z);const w=.017,y=Math.max(haut(q.x,q.z),wl-.0003)+.0013;pos2.push(q.x-dz*w,y,q.z+dx*w,q.x+dz*w,y,q.z-dx*w);uv2.push(0,Lc,1,Lc);vit2.push(1,1);ecu2.push(.2,.2);if(i){const a2=(i-1)*2;idx2.push(a2,a2+1,a2+2,a2+1,a2+3,a2+2);}});
      const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(pos2,3));g2.setIndex(idx2);g2.computeVertexNormals();g2.computeBoundingSphere();
      if(eauMat){g2.setAttribute('uv',new T.Float32BufferAttribute(uv2,2));g2.setAttribute('aVit',new T.Float32BufferAttribute(vit2,1));g2.setAttribute('aEcume',new T.Float32BufferAttribute(ecu2,1));}   // même eau animée que les rivières (courant, écume)
      const m2=new T.Mesh(g2,eauMat||new T.MeshBasicMaterial({color:0x2fb0c0,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m2.name='canal-'+b.id+'-'+ci;m2.renderOrder=3;m2.frustumCulled=false;scene.add(m2);});
    const m=new T.Mesh(g,mat);m.name='cuvette-'+b.id;m.frustumCulled=true;scene.add(m);liste.push({id:b.id,wl,rayon:r});
  });
  if(liste.length)tr.rivTex.needsUpdate=true;
  return {n:liste.length,liste};
}
