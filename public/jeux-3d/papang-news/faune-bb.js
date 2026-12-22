// Faune de La Réunion dans « Paille-en-queue » : 21 animaux en billboards (oiseaux, reptiles, mammifères, insectes, mer), placés selon leur habitat.
// Un seul maillage dynamique : 4 sommets par animal, le sens du regard et la pose (battement d'ailes, nageoires) sont calculés ici, la face à la caméra dans le shader.
import {T,W,H,KM,EX,small,land,scene as s,camera as cam} from './monde.js';
import {FAUNE,ATLAS} from './faune-data.js';
import {KM_CM} from './especes.js';

let seed=20261207;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const TOTAL=small?420:900;
const TAU=Math.PI*2;
// Taille vraie : 1 cm réel = KM_CM km dans le jeu, agrandi 2 fois comme le paille-en-queue du joueur (vol.js) et les autres oiseaux en 3D (faune.js), donc toutes les espèces gardent leurs proportions réelles.
const ECH=2,BOOST=KM_CM*ECH;
const gy=(x,z)=>Math.max(0,land(x/KM+W/2,z/KM+H/2))*EX/1000; // altitude du sol en unités de jeu

// ---------- Placement ----------
const sumW=FAUNE.reduce((a,f)=>a+f[9],0);
const A=[];
function coteMer(px,py){ // vrai si (px,py) est en mer, pas trop loin de la côte
  if(land(px,py)>0.5)return false;
  for(const d of [10,22,40]){for(let k=0;k<8;k++){const a=k*TAU/8;if(land(px+Math.cos(a)*d,py+Math.sin(a)*d)>8)return true;}}
  return false;
}
FAUNE.forEach((f,idx)=>{
  const n=Math.max(2,Math.round(TOTAL*f[9]/sumW)),mode=f[4];let got=0;
  for(let t=0;t<n*400&&got<n;t++){
    const px=R()*W,py=R()*H,alt=land(px,py);
    if(mode==='sea'){if(!coteMer(px,py))continue;}
    else{
      if(alt<2||alt<f[6]||alt>f[7])continue;
      const wet=smooth(380,760,px)*.85+smooth(500,1700,alt)*.15,sd=f[8]===1?.15+.85*wet:f[8]===2?.15+.85*(1-wet):1;
      if(R()>sd)continue;
    }
    const x=(px-W/2)*KM,z=(py-H/2)*KM,ph=R()*TAU;
    const o={k:idx,x,z,cx:x,cz:z,ph,y:0,hx:Math.cos(ph),hz:Math.sin(ph),r:0,w:0,hh:0,dir:R()<.5?1:-1};
    if(mode==='ground'){o.y=gy(x,z)-.001;}
    else if(mode==='fly'){o.r=.12+R()*.5;o.w=(.05+R()*.05)/o.r;o.hh=.12+R()*.3;}
    else if(mode==='hover'){o.r=.02+R()*.05;o.w=.6+R()*.8;o.hh=.02+R()*.05;}
    else{o.r=.3+R()*1.1;o.w=(.03+R()*.03)/o.r;}
    A.push(o);got++;
  }
});
const N=A.length;

// ---------- Maillage dynamique ----------
const pos=new Float32Array(N*12),cor=new Float32Array(N*8),inf=new Float32Array(N*16),ext=new Float32Array(N*16),idx=new Uint32Array(N*6);
const CORN=[[-.5,0],[.5,0],[.5,1],[-.5,1]];
A.forEach((a,i)=>{
  const f=FAUNE[a.k],anchor=f[4]==='ground'?0:.5;
  for(let q=0;q<4;q++){cor[i*8+q*2]=CORN[q][0];cor[i*8+q*2+1]=CORN[q][1];
    inf[i*16+q*4]=f[5]*BOOST*(.85+.3*((a.ph*7)%1));ext[i*16+q*4]=anchor;}
  idx.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);
});
const g=new T.BufferGeometry();
const aPos=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),aInf=new T.BufferAttribute(inf,4).setUsage(T.DynamicDrawUsage),aExt=new T.BufferAttribute(ext,4).setUsage(T.DynamicDrawUsage);
g.setAttribute('position',aPos);g.setAttribute('aCorner',new T.BufferAttribute(cor,2));g.setAttribute('aInfo',aInf);g.setAttribute('aExt',aExt);g.setIndex(new T.BufferAttribute(idx,1));
const atlas=await new T.TextureLoader().loadAsync('faune-atlas.webp');
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=small?2:4;atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
const mat=new T.ShaderMaterial({
  uniforms:{uMap:{value:atlas},uCam:{value:new T.Vector3()},uCols:{value:ATLAS.cols},uRows:{value:ATLAS.rows},uFogC:{value:new T.Color(0xa9d4ea)},uFogN:{value:3.5},uFogF:{value:13.5}},
  vertexShader:`attribute vec2 aCorner;attribute vec4 aInfo;attribute vec4 aExt;uniform vec3 uCam;uniform float uCols,uRows;varying vec2 vUv;varying float vD;
  void main(){vec3 d=uCam-position;vec2 f=normalize(d.xz+vec2(1e-5));vec3 right=vec3(f.y,0.,-f.x);
   float sg=dot(aExt.yz,right.xz)>=0.?1.:-1.;float cx=aCorner.x*sg;
   vec3 p=position+right*aCorner.x*aInfo.x+vec3(0.,(aCorner.y-aExt.x)*aInfo.x,0.);
   vUv=vec2((aInfo.y+cx+.5)/uCols,1.-(aInfo.z+1.-aCorner.y)/uRows);vD=length(d);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D uMap;uniform vec3 uFogC;uniform float uFogN,uFogF;varying vec2 vUv;varying float vD;
  void main(){vec4 c=texture2D(uMap,vUv);if(c.a<.5)discard;
   vec3 col=mix(c.rgb,uFogC,smoothstep(uFogN,uFogF,vD));gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>}`,
  side:T.DoubleSide});
const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=2;s.add(mesh);
if(s.fog){mat.uniforms.uFogC.value.copy(s.fog.color);mat.uniforms.uFogN.value=s.fog.near;mat.uniforms.uFogF.value=s.fog.far;}

// ---------- Fiche de l'animal le plus proche (éducatif) + carnet des espèces repérées ----------
const tip=document.createElement('div');
tip.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:max(172px,22%);max-width:70vw;padding:7px 14px;border-radius:14px;background:rgba(51,38,15,.74);color:#fbf3e2;font:600 14px system-ui,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .3s;z-index:5';
document.body.appendChild(tip);
const vus=new Set();let timeT=0,acc=0,vu=-1;
function tick(E,dt){
  timeT+=dt;const t=timeT;
  mat.uniforms.uCam.value.copy(cam.position);
  if(s.fog){mat.uniforms.uFogC.value.copy(s.fog.color);mat.uniforms.uFogN.value=s.fog.near;mat.uniforms.uFogF.value=s.fog.far;}
  const far=(s.fog?s.fog.far:13.5)+1,cx=cam.position.x,cz=cam.position.z;
  for(let i=0;i<N;i++){
    const a=A[i],f=FAUNE[a.k],mode=f[4];
    let x=a.x,y=a.y,z=a.z,hx=a.hx,hz=a.hz;
    const near=Math.abs(a.cx-cx)<far+a.r&&Math.abs(a.cz-cz)<far+a.r;
    if(near){
      if(mode==='fly'){const th=a.ph+a.dir*a.w*t;x=a.cx+Math.cos(th)*a.r;z=a.cz+Math.sin(th)*a.r;hx=-Math.sin(th)*a.dir;hz=Math.cos(th)*a.dir;y=gy(x,z)+a.hh+Math.sin(t*1.3+a.ph)*.01;}
      else if(mode==='hover'){const u=t*a.w+a.ph;x=a.cx+Math.cos(u)*a.r;z=a.cz+Math.sin(u*1.3)*a.r;hx=-Math.sin(u);hz=Math.cos(u*1.3)*1.3;y=gy(a.cx,a.cz)+a.hh+Math.sin(u*2)*.01;}
      else if(mode==='sea'){const th=a.ph+a.dir*a.w*t;x=a.cx+Math.cos(th)*a.r;z=a.cz+Math.sin(th)*a.r;hx=-Math.sin(th)*a.dir;hz=Math.cos(th)*a.dir;y=f[5]*BOOST*.18+Math.sin(t*.9+a.ph)*.006;}
      a.x=x;a.z=z;a.y=y;a.hx=hx;a.hz=hz;
    }
    const seq=f[10],fr=seq.length>1?seq[Math.floor(t*f[11]+a.ph*3)%seq.length]:seq[0],cell=f[12]+fr,col=cell%ATLAS.cols,row=Math.floor(cell/ATLAS.cols);
    for(let q=0;q<4;q++){const p=i*12+q*3;pos[p]=x;pos[p+1]=y;pos[p+2]=z;const m=i*16+q*4;inf[m+1]=col;inf[m+2]=row;ext[m+1]=hx;ext[m+2]=hz;}
  }
  aPos.needsUpdate=aInf.needsUpdate=aExt.needsUpdate=true;
  acc+=dt;if(acc<.25)return;acc=0;
  let best=-1,bd=1e9;
  for(let i=0;i<N;i++){const a=A[i],dx=a.x-E.x,dz=a.z-E.z,dy=E.y-a.y;if(Math.abs(dx)>.35||Math.abs(dz)>.35)continue;const d=Math.hypot(dx,dz,dy*.6);if(dy<.4&&d<.16+FAUNE[a.k][5]*BOOST*.5&&d<bd){bd=d;best=i;}}
  if(best<0){tip.style.opacity=0;vu=-1;return;}
  const k=A[best].k,f=FAUNE[k];
  if(!vus.has(k)){vus.add(k);}
  if(vu!==k){tip.innerHTML='🐾 '+f[1]+' <span style="font-weight:400;font-style:italic;opacity:.85">'+f[2]+'</span><br><span style="font-weight:400;font-size:13px">'+f[3]+'</span><br><span style="font-weight:400;font-size:12px;opacity:.8">Espèces repérées : '+vus.size+' / '+FAUNE.length+'</span>';vu=k;}
  tip.style.opacity=1;
}
export const faune={animaux:A,FAUNE,mesh,mat,tick,vus,nombre:N,especes:FAUNE.length};
window.KwFaune=faune;
